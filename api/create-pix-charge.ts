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
    const { accessToken, items } = req.body || {};

    if (!accessToken) return res.status(401).json({ error: "Token de autenticação ausente." });
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Carrinho vazio ou inválido." });
    }

    const supabaseUrl = asText(process.env.VITE_SUPABASE_URL);
    const supabaseAnonKey = asText(process.env.VITE_SUPABASE_ANON_KEY);
    const serviceRole = asText(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY);
    const mpAccessToken = asText(process.env.MP_ACCESS_TOKEN);

    if (!supabaseUrl || !supabaseAnonKey || !serviceRole) {
      return res.status(500).json({ error: "Configuração Supabase incompleta no servidor." });
    }
    if (!mpAccessToken) {
      return res.status(500).json({ error: "Chave MP_ACCESS_TOKEN não configurada no servidor." });
    }

    // Validate user token
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
    const { data: userData, error: userError } = await supabaseAuth.auth.getUser(accessToken);
    if (userError || !userData?.user?.id) {
      return res.status(401).json({ error: "Token de autenticação inválido." });
    }
    const userId = userData.user.id;
    const userEmail = userData.user.email || "";

    // Resolve product prices from DB (never trust client-side prices)
    const supabaseAdmin = createClient(supabaseUrl, serviceRole);
    const sanitized = items
      .map((it: any) => ({
        productId: String(it.productId || "").trim(),
        quantity: Math.max(1, Math.floor(Number(it.quantity) || 1)),
      }))
      .filter((it: any) => !!it.productId);

    if (!sanitized.length) return res.status(400).json({ error: "Nenhum item válido no carrinho." });

    const ids = [...new Set(sanitized.map((it: any) => it.productId))];
    const { data: dbProducts, error: prodErr } = await supabaseAdmin
      .from("products")
      .select("id, name, price, image, stock")
      .in("id", ids);

    if (prodErr || !dbProducts?.length) {
      return res.status(500).json({ error: "Falha ao consultar produtos no banco." });
    }

    const productMap = new Map(dbProducts.map((p: any) => [String(p.id), p]));

    let grandTotal = 0;
    const orderItems: any[] = [];

    for (const it of sanitized) {
      const p = productMap.get(it.productId);
      if (!p) throw new Error(`Produto não encontrado: ${it.productId}`);
      const price = Number(p.price);
      if (!isFinite(price) || price <= 0) throw new Error(`Preço inválido para: ${p.id}`);
      const stock = Math.max(0, Number(p.stock) || 0);
      if (it.quantity > stock) throw new Error(`Estoque insuficiente para: ${p.name}. Disponível: ${stock}`);
      grandTotal += price * it.quantity;
      orderItems.push({
        id: String(p.id),
        name: String(p.name),
        image: p.image || "",
        price,
        quantity: it.quantity,
      });
    }

    const grandTotalCents = Math.round(grandTotal * 100);
    if (grandTotalCents < 100) {
      return res.status(400).json({ error: "Valor mínimo para PIX é R$1,00." });
    }

    // Create MercadoPago PIX payment
    const mpClient = new MercadoPagoConfig({ accessToken: mpAccessToken });
    const paymentClient = new Payment(mpClient);

    const idempotencyKey = `pix-${userId}-${Date.now()}`;
    const expirationDate = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 min

    const payment: any = await paymentClient.create({
      body: {
        transaction_amount: grandTotal,
        payment_method_id: "pix",
        description: `Pedido VoidShop (${orderItems.length} item${orderItems.length !== 1 ? "s" : ""})`,
        payer: {
          email: userEmail || `user+${userId.slice(0, 8)}@voidshop.com`,
        },
        date_of_expiration: expirationDate,
        metadata: { user_id: userId },
      },
      requestOptions: { idempotencyKey },
    });

    const pixData = payment?.point_of_interaction?.transaction_data;
    if (!pixData?.qr_code || !pixData?.qr_code_base64) {
      return res.status(500).json({ error: "MercadoPago não retornou QR Code PIX válido." });
    }

    // Persist order in PENDING state
    const today = new Date().toISOString().slice(0, 10);
    const { data: inserted, error: insertErr } = await supabaseAdmin
      .from("orders")
      .insert({
        user_id: userId,
        user_email: userEmail || null,
        items: orderItems,
        subtotal: grandTotal,
        grand_total: grandTotal,
        status: "AWAITING_PAYMENT",
        payment_status: "awaiting_payment",
        payment_intent_id: String(payment.id),
        date: today,
      })
      .select("id, display_id")
      .single();

    if (insertErr || !inserted) {
      console.error("Error inserting PIX order:", insertErr);
      return res.status(500).json({ error: "Falha ao registrar pedido no banco." });
    }

    return res.status(200).json({
      orderId: inserted.id,
      displayId: inserted.display_id || inserted.id,
      brCode: pixData.qr_code,
      brCodeBase64: `data:image/png;base64,${pixData.qr_code_base64}`,
      expiresAt: expirationDate,
      paymentId: String(payment.id),
    });
  } catch (err: any) {
    console.error("create-pix-charge error:", err?.message || err);
    return res.status(500).json({ error: err?.message || "Erro interno ao gerar cobrança PIX." });
  }
}
