import { createClient } from "@supabase/supabase-js";
import { MercadoPagoConfig, Payment } from "mercadopago";

function asText(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const authHeader = asText(req.headers?.authorization);
    const accessToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : asText(req.body?.accessToken);
    const orderId = asText(req.body?.orderId);

    if (!accessToken) return res.status(401).json({ error: "Token de autenticação ausente." });
    if (!orderId) return res.status(400).json({ error: "orderId ausente." });

    const supabaseUrl = asText(process.env.VITE_SUPABASE_URL);
    const supabaseAnonKey = asText(process.env.VITE_SUPABASE_ANON_KEY);
    const serviceRole = asText(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY);
    const mpAccessToken = asText(process.env.MP_ACCESS_TOKEN);

    if (!supabaseUrl || !supabaseAnonKey || !serviceRole || !mpAccessToken) {
      return res.status(500).json({ error: "Configuração de servidor incompleta." });
    }

    // Validate user
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
    const { data: userData, error: userError } = await supabaseAuth.auth.getUser(accessToken);
    if (userError || !userData?.user?.id) {
      return res.status(401).json({ error: "Token de autenticação inválido." });
    }

    // Fetch order from DB to get payment_intent_id
    const supabaseAdmin = createClient(supabaseUrl, serviceRole);
    const { data: order, error: orderErr } = await supabaseAdmin
      .from("orders")
      .select("id, status, payment_status, payment_intent_id, user_id")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr || !order) {
      return res.status(404).json({ error: "Pedido não encontrado." });
    }

    // Already resolved — return current status without hitting MP API again
    const alreadyDone = ["PAID", "CANCELLED", "REFUNDED"].includes(String(order.status).toUpperCase());
    if (alreadyDone) {
      return res.status(200).json({ status: order.status, orderId: order.id });
    }

    const paymentId = asText(order.payment_intent_id);
    if (!paymentId) {
      return res.status(200).json({ status: order.status || "AWAITING_PAYMENT", orderId: order.id });
    }

    // Poll MercadoPago for live status
    const mpClient = new MercadoPagoConfig({ accessToken: mpAccessToken });
    const paymentClient = new Payment(mpClient);
    const payment: any = await paymentClient.get({ id: paymentId });
    const mpStatus = asText(payment?.status).toLowerCase();

    let newStatus: string | null = null;
    let newPaymentStatus: string | null = null;

    if (mpStatus === "approved") {
      newStatus = "PAID";
      newPaymentStatus = "paid";
    } else if (["cancelled", "rejected", "expired"].includes(mpStatus)) {
      newStatus = "CANCELLED";
      newPaymentStatus = "expired";
    }

    if (newStatus) {
      await supabaseAdmin
        .from("orders")
        .update({ status: newStatus, payment_status: newPaymentStatus })
        .eq("id", orderId);
      return res.status(200).json({ status: newStatus, orderId: order.id, mpStatus });
    }

    return res.status(200).json({ status: order.status || "AWAITING_PAYMENT", orderId: order.id, mpStatus });
  } catch (err: any) {
    console.error("check-pix-charge error:", err?.message || err);
    return res.status(500).json({ error: err?.message || "Erro ao verificar status do PIX." });
  }
}
