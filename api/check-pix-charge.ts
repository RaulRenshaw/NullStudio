import { createClient } from "@supabase/supabase-js";
import { MercadoPagoConfig, Payment } from "mercadopago";

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "";

function isAllowedOrigin(origin: string) {
  return !ALLOWED_ORIGIN || origin === ALLOWED_ORIGIN || /^https?:\/\/localhost(:\d+)?$/.test(origin);
}

function getBearerToken(req: any) {
  const header = String(req.headers.authorization || "");
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
}

export default async function handler(req: any, res: any) {
  const requestOrigin = req.headers.origin || "";
  if (isAllowedOrigin(requestOrigin)) res.setHeader("Access-Control-Allow-Origin", requestOrigin || "*");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!isAllowedOrigin(requestOrigin)) return res.status(403).json({ error: "Origem nao autorizada." });

  try {
    const orderId = String(req.body?.orderId || "").trim();
    const accessToken = getBearerToken(req) || String(req.body?.accessToken || "").trim();
    if (!orderId) return res.status(400).json({ error: "orderId obrigatorio." });
    if (!accessToken) return res.status(401).json({ error: "Sessao ausente." });

    const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
    const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
    const serviceRole = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "";
    const mpAccessToken = process.env.MP_ACCESS_TOKEN || "";
    if (!supabaseUrl || !supabaseAnonKey || !serviceRole || !mpAccessToken) {
      return res.status(500).json({ error: "Configuracao de servidor incompleta." });
    }

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
    const { data: userData, error: userError } = await supabaseAuth.auth.getUser(accessToken);
    if (userError || !userData?.user?.id) return res.status(401).json({ error: "Token invalido." });

    const supabaseAdmin = createClient(supabaseUrl, serviceRole);
    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select("id, status, payment_status, payment_intent_id")
      .eq("id", orderId)
      .eq("user_id", userData.user.id)
      .maybeSingle();

    if (orderError || !order) return res.status(404).json({ error: "Pedido nao encontrado." });
    if (["PAID", "CANCELLED", "REFUNDED"].includes(String(order.status))) {
      return res.status(200).json({ status: order.status, payment_status: order.payment_status });
    }

    if (order.payment_intent_id) {
      const mpPayment = new Payment(new MercadoPagoConfig({ accessToken: mpAccessToken }));
      const paymentInfo: any = await mpPayment.get({ id: String(order.payment_intent_id) });
      const remoteStatus = String(paymentInfo?.status || "").toLowerCase();
      if (remoteStatus === "approved") {
        await supabaseAdmin.from("orders").update({ status: "PAID", payment_status: "paid" }).eq("id", orderId);
        return res.status(200).json({ status: "PAID", payment_status: "paid" });
      }
      if (["cancelled", "rejected", "refunded"].includes(remoteStatus)) {
        await supabaseAdmin.from("orders").update({ status: "CANCELLED", payment_status: "expired" }).eq("id", orderId);
        return res.status(200).json({ status: "CANCELLED", payment_status: "expired" });
      }
    }

    return res.status(200).json({ status: order.status, payment_status: order.payment_status });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || "Erro interno ao verificar Pix." });
  }
}
