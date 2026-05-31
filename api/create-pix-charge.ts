import { createClient } from "@supabase/supabase-js";
import { MercadoPagoConfig, Payment } from "mercadopago";

function asText(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

async function createPixPaymentViaHttp(params: {
  accessToken: string;
  idempotencyKey: string;
  body: Record<string, any>;
}) {
  const response = await fetch("https://api.mercadopago.com/v1/payments", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": params.idempotencyKey,
    },
    body: JSON.stringify(params.body),
  });

  const payload = await response.json().catch(() => ({} as any));
  if (!response.ok) {
    const causeList = Array.isArray(payload?.cause)
      ? payload.cause
          .map((c: any) => String(c?.description || c?.code || "").trim())
          .filter(Boolean)
          .join(" | ")
      : "";
    const msgBase = String(payload?.message || payload?.error || `HTTP ${response.status}`);
    const message = causeList ? `${msgBase} (${causeList})` : msgBase;
    const err: any = new Error(message);
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { accessToken, items } = req.body || {};

    if (!accessToken) return res.status(401).json({ error: "Token de autenticaÃƒÂ§ÃƒÂ£o ausente." });
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Carrinho vazio ou invÃƒÂ¡lido." });
    }

    const supabaseUrl = asText(process.env.VITE_SUPABASE_URL);
    const supabaseAnonKey = asText(process.env.VITE_SUPABASE_ANON_KEY);
    const serviceRole = asText(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY);
    const mpAccessToken = asText(process.env.MP_ACCESS_TOKEN);

    if (!supabaseUrl || !supabaseAnonKey || !serviceRole) {
      return res.status(500).json({ error: "ConfiguraÃƒÂ§ÃƒÂ£o Supabase incompleta no servidor." });
    }
    if (!mpAccessToken) {
      return res.status(500).json({ error: "Chave MP_ACCESS_TOKEN nÃƒÂ£o configurada no servidor." });
    }

    // Validate user token
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
    const { data: userData, error: userError } = await supabaseAuth.auth.getUser(accessToken);
    if (userError || !userData?.user?.id) {
      return res.status(401).json({ error: "Token de autenticaÃƒÂ§ÃƒÂ£o invÃƒÂ¡lido." });
    }
    const userId = userData.user.id;
    const userEmail = userData.user.email || "";

    const supabaseAdmin = createClient(supabaseUrl, serviceRole);

    const mpClient = new MercadoPagoConfig({ accessToken: mpAccessToken });
    const paymentClient = new Payment(mpClient);

    // Ã¢â€â‚¬Ã¢â€â‚¬ Tentar recuperar PIX pendente existente Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
    // Sempre tenta reaproveitar antes de criar novo para evitar duplicatas.
    const { data: existingPending, error: existingPendingError } = await supabaseAdmin
      .from("orders")
      .select("id, display_id, status, payment_status, payment_intent_id, grand_total, created_at")
      .eq("user_id", userId)
      .in("status", ["PENDING_PIX", "AWAITING_PAYMENT"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!existingPendingError && existingPending?.id) {
      const existingPaymentId = existingPending.payment_intent_id
        ? String(existingPending.payment_intent_id)
        : "";

      if (existingPaymentId) {
        try {
          const existingPayment: any = await paymentClient.get({ id: existingPaymentId });
          const mpStatus = String(existingPayment?.status || "").toLowerCase();

          if (["approved"].includes(mpStatus)) {
            // PIX jÃƒÂ¡ foi pago Ã¢â‚¬â€ atualiza o pedido e informa o frontend
            await supabaseAdmin
              .from("orders")
              .update({ status: "PAID", payment_status: "paid" })
              .eq("id", existingPending.id);

            return res.status(200).json({
              success: true,
              existing: true,
              alreadyPaid: true,
              orderId: existingPending.id,
              displayId: existingPending.display_id || existingPending.id,
              status: "PAID",
            });
          }

          if (["cancelled", "canceled", "rejected", "expired"].includes(mpStatus)) {
            // PIX expirado Ã¢â‚¬â€ cancela o pedido e prossegue para criar um novo
            await supabaseAdmin
              .from("orders")
              .update({ status: "CANCELLED", payment_status: mpStatus || "expired" })
              .eq("id", existingPending.id);
            // Cai no fluxo de criaÃƒÂ§ÃƒÂ£o de novo PIX abaixo
          } else {
            // PIX ainda vÃƒÂ¡lido Ã¢â‚¬â€ retorna os dados para o frontend reabrir o modal
            const txData = existingPayment?.point_of_interaction?.transaction_data;
            const brCode = txData?.qr_code;
            const qrCodeBase64 = txData?.qr_code_base64;
            const expiresAt =
              existingPayment?.date_of_expiration ||
              existingPending.created_at ||
              new Date(Date.now() + 30 * 60 * 1000).toISOString();

            if (brCode && qrCodeBase64) {
              return res.status(200).json({
                success: true,
                existing: true,
                existingOrderId: existingPending.id,
                orderId: existingPending.id,
                displayId: existingPending.display_id || existingPending.id,
                brCode,
                brCodeBase64: String(qrCodeBase64).startsWith("data:")
                  ? String(qrCodeBase64)
                  : `data:image/png;base64,${qrCodeBase64}`,
                expiresAt,
                paymentId: existingPaymentId,
              });
            }

            // QR Code nÃƒÂ£o disponÃƒÂ­vel na resposta do MP Ã¢â‚¬â€ retorna o que temos do DB
            // para que o frontend possa exibir o modal com dados parciais
            return res.status(200).json({
              success: true,
              existing: true,
                existingOrderId: existingPending.id,
                orderId: existingPending.id,
              displayId: existingPending.display_id || existingPending.id,
              paymentId: existingPaymentId,
              expiresAt: existingPending.created_at
                ? new Date(new Date(existingPending.created_at).getTime() + 30 * 60 * 1000).toISOString()
                : new Date(Date.now() + 30 * 60 * 1000).toISOString(),
            });
          }
        } catch (recoverErr) {
          console.error("Erro ao recuperar PIX pendente do MP:", recoverErr);
          // Falha ao consultar MP Ã¢â‚¬â€ retorna o pedido existente sem QR (frontend avisa o usuÃƒÂ¡rio)
          return res.status(200).json({
            success: true,
            existing: true,
                existingOrderId: existingPending.id,
                orderId: existingPending.id,
            displayId: existingPending.display_id || existingPending.id,
            paymentId: existingPaymentId,
            expiresAt: existingPending.created_at
              ? new Date(new Date(existingPending.created_at).getTime() + 30 * 60 * 1000).toISOString()
              : new Date(Date.now() + 30 * 60 * 1000).toISOString(),
            mpError: true,
          });
        }
      } else {
        // Pedido pendente sem payment_intent_id Ã¢â‚¬â€ invÃƒÂ¡lido, cancela e recria
        await supabaseAdmin
          .from("orders")
          .update({ status: "CANCELLED", payment_status: "expired" })
          .eq("id", existingPending.id);
      }
    }

    // Ã¢â€â‚¬Ã¢â€â‚¬ Sem PIX pendente vÃƒÂ¡lido: criar novo Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬

    // Resolve product prices from DB (never trust client-side prices)
    const sanitized = items
      .map((it: any) => ({
        productId: String(it.productId || "").trim(),
        quantity: Math.max(1, Math.floor(Number(it.quantity) || 1)),
      }))
      .filter((it: any) => !!it.productId);

    if (!sanitized.length) return res.status(400).json({ error: "Nenhum item vÃƒÂ¡lido no carrinho." });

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
      if (!p) throw new Error(`Produto nÃƒÂ£o encontrado: ${it.productId}`);
      const price = Number(p.price);
      if (!isFinite(price) || price <= 0) throw new Error(`PreÃƒÂ§o invÃƒÂ¡lido para: ${p.id}`);
      const stock = Math.max(0, Number(p.stock) || 0);
      if (it.quantity > stock) throw new Error(`Estoque insuficiente para: ${p.name}. DisponÃƒÂ­vel: ${stock}`);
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
      return res.status(400).json({ error: "Valor mÃƒÂ­nimo para PIX ÃƒÂ© R$1,00." });
    }

    // Create MercadoPago PIX payment
    const idempotencyKey = `pix-${userId}-${Date.now()}`;
    const expirationDate = new Date(Date.now() + 30 * 60 * 1000)
      .toISOString()
      .replace("Z", "-03:00");

    const basePaymentBody: any = {
      transaction_amount: Number(grandTotal.toFixed(2)),
      payment_method_id: "pix",
      description: `Pedido VoidShop`,
      payer: {
        email: userEmail,
      },
      date_of_expiration: expirationDate,
      metadata: {
        user_id: userId,
      },
    };

    let payment: any;
    try {
      payment = await createPixPaymentViaHttp({
        accessToken: mpAccessToken,
        idempotencyKey,
        body: basePaymentBody,
      });
    } catch (createErr: any) {
      const msg = String(createErr?.message || createErr || "");
      if (!msg.toLowerCase().includes("communication_error")) throw createErr;

      const fallbackBody = { ...basePaymentBody };
      delete fallbackBody.date_of_expiration;
      payment = await createPixPaymentViaHttp({
        accessToken: mpAccessToken,
        idempotencyKey: `${idempotencyKey}-retry`,
        body: fallbackBody,
      });
    }

    const pixData = payment?.point_of_interaction?.transaction_data;
    if (!pixData?.qr_code || !pixData?.qr_code_base64) {
      return res.status(500).json({ error: "MercadoPago nÃƒÂ£o retornou QR Code PIX vÃƒÂ¡lido." });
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
        status: "PENDING_PIX",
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
      success: true,
      existing: false,
      orderId: inserted.id,
      displayId: inserted.display_id || inserted.id,
      brCode: pixData.qr_code,
      brCodeBase64: `data:image/png;base64,${pixData.qr_code_base64}`,
      expiresAt: expirationDate,
      paymentId: String(payment.id),
    });
  } catch (err: any) {
    console.error("create-pix-charge error:", err);
    return res.status(502).json({
      error: `Falha ao criar cobrança PIX no Mercado Pago: ${err?.message || "erro desconhecido"}`,
      cause: err?.cause || null,
    });
  }
}



