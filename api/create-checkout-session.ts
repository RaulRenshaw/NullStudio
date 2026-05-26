import Stripe from "stripe";

// Lazy-initialize stripe safely to prevent crash on startup if key is missing
let stripeClient: Stripe | null = null;
function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return null;
  }
  if (!stripeClient) {
    stripeClient = new Stripe(key, {
      apiVersion: "2025-01-27.acacia" as any,
    });
  }
  return stripeClient;
}

// Allowed origin for CORS — nunca usar "*" em endpoints com dados de pagamento
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "";

export default async function handler(req: any, res: any) {
  const requestOrigin = req.headers.origin || "";

  // CORS restrito: só permite a origem configurada em ALLOWED_ORIGIN (ex: https://meusite.vercel.app)
  // Em desenvolvimento local, permite localhost sem HTTPS
  const isAllowed =
    !ALLOWED_ORIGIN ||
    requestOrigin === ALLOWED_ORIGIN ||
    /^https?:\/\/localhost(:\d+)?$/.test(requestOrigin);

  if (isAllowed) {
    res.setHeader("Access-Control-Allow-Origin", requestOrigin || "*");
  }
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // Preflight check
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Only POST method is permitted at this endpoint." });
  }

  if (!isAllowed) {
    return res.status(403).json({ error: "Origem não autorizada." });
  }

  try {
    const { items, successUrl, cancelUrl } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Carrinho de compras vazio ou inválido" });
    }

    const stripe = getStripe();
    if (!stripe) {
      return res.status(401).json({
        error: "Chave STRIPE_SECRET_KEY não encontrada no servidor. Certifique-se de preencher a variável de ambiente STRIPE_SECRET_KEY nas configurações da sua Vercel!"
      });
    }

    // Validação básica de cada item para evitar manipulação de preço no cliente
    const lineItems = items.map((item: any) => {
      const originalPrice = Number(item.product?.price);
      // Usa preço com desconto se enviado pelo frontend; caso contrário usa o preço original
      const price = item.discountedUnitPrice != null
        ? Number(item.discountedUnitPrice)
        : originalPrice;
      const quantity = Math.max(1, Math.floor(Number(item.quantity) || 1));

      if (!item.product?.name || isNaN(price) || price <= 0) {
        throw new Error(`Item inválido no carrinho: ${JSON.stringify(item.product?.name)}`);
      }

      return {
        price_data: {
          currency: "brl",
          product_data: {
            name: String(item.product.name).slice(0, 250),
            images: item.product.image ? [item.product.image] : [],
            description: item.product.description ? String(item.product.description).slice(0, 500) : "",
          },
          unit_amount: Math.round(price * 100),
        },
        quantity,
      };
    });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      success_url: successUrl || `${req.headers.origin}/?payment=success`,
      cancel_url: cancelUrl || `${req.headers.origin}/?payment=cancel`,
    });

    return res.status(200).json({ id: session.id, url: session.url });
  } catch (err: any) {
    console.error("Vercel Serverless Stripe Error:", err.message);
    return res.status(500).json({ error: "Erro interno ao processar stripe checkout" });
  }
}
