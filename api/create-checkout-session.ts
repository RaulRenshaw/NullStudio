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

export default async function handler(req: any, res: any) {
  // CORS & Security headers to allow smooth sandbox/cross-site redirection
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,OPTIONS,PATCH,DELETE,POST,PUT");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version"
  );

  // Preflight check
  if (req.method === "OPTIONS") {
    res.status(200).end();
    return;
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Only POST method is permitted at this endpoint." });
  }

  try {
    const {
      items,
      successUrl,
      cancelUrl,
      userId,
      cartId,
      subtotal,
      discountAmt,
      estimatedTax,
      estimatedShipping,
      finalTotal,
      promoCode
    } = req.body;
    if (!items || !Array.isArray(items)) {
      return res.status(400).json({ error: "Carrinho de compras vazio ou inválido" });
    }

    const stripe = getStripe();
    if (!stripe) {
      return res.status(401).json({ 
        error: "Chave STRIPE_SECRET_KEY não encontrada no servidor. Certifique-se de preencher a variável de ambiente STRIPE_SECRET_KEY nas configurações da sua Vercel!" 
      });
    }

    const lineItems = items.map((item: any) => ({
      
      price_data: {
        currency: "brl",
        product_data: {
          name: item.product.name,
          images: item.product.image ? [item.product.image] : [],
          description: item.product.description || "",
        },
        unit_amount: Math.round(item.product.price * 100),
      },
      quantity: item.quantity,
    }));

    const session = await stripe.checkout.sessions.create({
  payment_method_types: ["card"],
  line_items: lineItems,
  mode: "payment",

  metadata: {
    userId: String(userId ?? ""),
    cartId: String(cartId ?? ""),
    promoCode: String(promoCode ?? ""),
    subtotal: String(subtotal ?? 0),
    shipping: String(estimatedShipping ?? 0),
  },
  success_url:
    successUrl ||
    `${req.headers.origin}/checkout-success?session_id={CHECKOUT_SESSION_ID}`,

  cancel_url:
    cancelUrl ||
    `${req.headers.origin}/?payment=cancel`,
});

    return res.status(200).json({ id: session.id, url: session.url });
  } catch (err: any) {
    console.error("Vercel Serverless Stripe Error:", err);
    return res.status(500).json({ error: err.message || "Erro interno ao processar stripe checkout" });
  }
}
