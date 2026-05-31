import { createClient } from "@supabase/supabase-js";
import { MercadoPagoConfig, Payment } from "mercadopago";

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "";

function isAllowedOrigin(origin: string) {
  return !ALLOWED_ORIGIN || origin === ALLOWED_ORIGIN || /^https?:\/\/localhost(:\d+)?$/.test(origin);
}

export default async function handler(req: any, res: any) {
  const requestOrigin = req.headers.origin || "";
  if (isAllowedOrigin(requestOrigin)) res.setHeader("Access-Control-Allow-Origin", requestOrigin || "*");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { accessToken, items } = req.body || {};
    if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: "Carrinho vazio." });

    const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
    const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
    const supabaseServiceRoleKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "";
    const mpAccessToken = process.env.MP_ACCESS_TOKEN || "";

    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey || !mpAccessToken)
      return res.status(500).json({ error: "Configuracao de servidor incompleta." });

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);
    const mpClient = new MercadoPagoConfig({ accessToken: mpAccessToken });
    const mpPayment = new Payment(mpClient);

    const { data: userData, error: userError } = await supabaseAuth.auth.getUser(accessToken);
    if (userError || !userData?.user?.id) return res.status(401).json({ error: "Token invalido." });

    const sanitized = items
      .map((item: any) => ({
        productId: String(item.productId || "").trim(),
        quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
      }))
      .filter((it: any) => !!it.productId);

    if (!sanitized.length) return res.status(400).json({ error: "Itens invalidos." });

    const ids = [...new Set(sanitized.map((i: any) => i.productId))];
    const productsResult = await supabaseAdmin.from("products").select("id,name,price,image").in("id", ids);
    if (productsResult.error) return res.status(500).json({ error: "Falha ao consultar produtos." });

    const productMap = new Map((productsResult.data || []).map((p: any) => [String(p.id), p]));
    const orderItems = sanitized.map((item: any) => {
      const p = productMap.get(item.productId);
      if (!p) throw new Error(`Produto nao encontrado: ${item.productId}`);
      return { id: p.id, name: p.name, image: p.image, price: Number(p.price) || 0, quantity: item.quantity };
    });

    const subtotal = orderItems.reduce((acc: number, item: any) => acc + item.price * item.quantity, 0);
    const shipping = subtotal > 500 ? 0 : 25;
    const grandTotal = subtotal + shipping;
    const displayId = `PIX-${Date.now()}`;
    const maxPixExpiryIso = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const insertOrder = await supabaseAdmin.from("orders").insert({
      display_id: displayId,
      user_id: userData.user.id,
      user_email: userData.user.email || null,
      items: orderItems,
      subtotal,
      grand_total: grandTotal,
      status: "PENDING_PIX",
      payment_status: "pending_pix",
      date: new Date().toISOString().slice(0, 10),
    }).select("id").single();
    if (insertOrder.error || !insertOrder.data?.id) {
      return res.status(500).json({ error: `Falha ao registrar pedido: ${insertOrder.error?.message || "sem id retornado"}` });
    }
    const orderId = String(insertOrder.data.id);

    const paymentResult: any = await mpPayment.create({
      body: {
        transaction_amount: Number(grandTotal.toFixed(2)),
        description: `Pedido ${displayId}`,
        payment_method_id: "pix",
        payer: { email: userData.user.email || "cliente@example.com" },
        external_reference: orderId,
        date_of_expiration: maxPixExpiryIso,
      },
    });

    const transactionData = paymentResult?.point_of_interaction?.transaction_data;
    const brCode = transactionData?.qr_code;
    const qrCodeBase64 = transactionData?.qr_code_base64;
    const paymentId = paymentResult?.id ? String(paymentResult.id) : null;
    const providerExpiresAt = paymentResult?.date_of_expiration
      ? new Date(paymentResult.date_of_expiration).toISOString()
      : null;
    const expiresAt = providerExpiresAt
      ? (new Date(providerExpiresAt).getTime() > new Date(maxPixExpiryIso).getTime() ? maxPixExpiryIso : providerExpiresAt)
      : maxPixExpiryIso;

    if (!brCode || !qrCodeBase64 || !paymentId) {
      return res.status(502).json({ error: "Resposta Pix sem dados de QR Code/ID do pagamento." });
    }

    const updateOrder = await supabaseAdmin
      .from("orders")
      .update({ payment_intent_id: paymentId })
      .eq("id", orderId);
    if (updateOrder.error) {
      return res.status(500).json({ error: `Falha ao atualizar pedido com pagamento Pix: ${updateOrder.error.message}` });
    }

    return res.status(200).json({
      orderId,
      brCode,
      brCodeBase64: qrCodeBase64.startsWith("data:") ? qrCodeBase64 : `data:image/png;base64,${qrCodeBase64}`,
      expiresAt,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || "Erro interno ao criar cobranca Pix." });
  }
}
