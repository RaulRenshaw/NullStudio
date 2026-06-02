import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

let stripeClient: Stripe | null = null;
function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!stripeClient) {
    stripeClient = new Stripe(key, { apiVersion: "2025-01-27.acacia" as any });
  }
  return stripeClient;
}

function normalizeOrigin(value: string) {
  return String(value || "").trim().replace(/\/+$/, "");
}

function getAllowedOrigins() {
  const rawValues = [process.env.ALLOWED_ORIGIN, process.env.VITE_PUBLIC_SITE_URL]
    .filter(Boolean)
    .flatMap((value) => String(value).split(/[\n,]/g));

  return new Set(
    rawValues
      .map(normalizeOrigin)
      .filter(Boolean)
      .map((origin) => origin.replace(/^https?:\/\/www\./i, (match) => match.toLowerCase()))
  );
}

export default async function handler(req: any, res: any) {
  const requestOrigin = normalizeOrigin(req.headers.origin || "");
  const allowedOrigins = getAllowedOrigins();
  const isLocalhost = /^https?:\/\/localhost(:\d+)?$/i.test(requestOrigin);
  const isAllowed =
    allowedOrigins.size === 0 ||
    allowedOrigins.has(requestOrigin) ||
    allowedOrigins.has(requestOrigin.replace(/^https?:\/\/www\./i, (match) => match.toLowerCase())) ||
    isLocalhost;

  if (isAllowed) {
    res.setHeader("Access-Control-Allow-Origin", requestOrigin || "*");
  }
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Metodo nao permitido." });
  if (!isAllowed) return res.status(403).json({ error: "Origem nao autorizada." });

  try {
    const { items, successUrl, cancelUrl, accessToken } = req.body || {};
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Carrinho vazio ou invalido." });
    }
    if (!accessToken) return res.status(401).json({ error: "Sessao de autenticacao ausente." });

    const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
    const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "";
    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
      return res.status(500).json({ error: "Servico temporariamente indisponivel." });
    }

    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);

    const { data: userData, error: userError } = await supabaseAuth.auth.getUser(accessToken);
    if (userError || !userData?.user?.id) {
      return res.status(401).json({ error: "Sessao invalida. Faca login novamente." });
    }

    const sanitized = items
      .map((item: any) => ({
        productId: String(item.productId || item.product?.id || "").trim(),
        quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
      }))
      .filter((it: any) => !!it.productId);

    if (!sanitized.length) return res.status(400).json({ error: "Nenhum item valido para checkout." });

    const ids = [...new Set(sanitized.map((it: any) => it.productId))];
    let dbProducts: any[] | null = null;
    let prodErr: any = null;
    const withStock = await supabaseAdmin
      .from("products")
      .select("id, name, description, image, price, stock")
      .in("id", ids);
    if (!withStock.error) {
      dbProducts = withStock.data;
    } else {
      const noStock = await supabaseAdmin
        .from("products")
        .select("id, name, description, image, price")
        .in("id", ids);
      dbProducts = (noStock.data || []).map((p: any) => ({ ...p, stock: Number.MAX_SAFE_INTEGER }));
      prodErr = noStock.error;
    }
    if (prodErr) return res.status(500).json({ error: "Falha ao consultar produtos no banco." });

    const map = new Map((dbProducts || []).map((p: any) => [String(p.id), p]));
    const lineItems = sanitized.map((item: any) => {
      const dbProduct = map.get(item.productId);
      if (!dbProduct) throw new Error(`Produto nao encontrado: ${item.productId}`);
      const stock = Math.max(0, Number(dbProduct.stock) || 0);
      if (item.quantity > stock) throw new Error(`Estoque insuficiente para produto: ${dbProduct.id}. Disponivel: ${stock}`);

      const price = Number(dbProduct.price);
      if (!isFinite(price) || price <= 0) throw new Error(`Preco invalido para produto: ${dbProduct.id}`);
      const safeName = String(dbProduct.name || `Produto ${dbProduct.id || item.productId}`).trim();
      if (!safeName) throw new Error(`Nome invalido para produto: ${dbProduct.id || item.productId}`);

      return {
        price_data: {
          currency: "brl",
          product_data: {
            name: safeName.slice(0, 250),
            images: dbProduct.image ? [dbProduct.image] : [],
            description: dbProduct.description ? String(dbProduct.description).slice(0, 500) : "",
          },
          unit_amount: Math.round(price * 100),
        },
        quantity: item.quantity,
      };
    });

    const stripe = getStripe();
    if (!stripe) return res.status(500).json({ error: "Servico temporariamente indisponivel." });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: lineItems,
      mode: "payment",
      metadata: {
        user_id: userData.user.id,
        cart_json: JSON.stringify(sanitized).slice(0, 500),
      },
      success_url: successUrl || `${req.headers.origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl || `${req.headers.origin}/?payment=cancel`,
    });

    return res.status(200).json({ id: session.id, url: session.url });
  } catch (err: any) {
    console.error("Vercel Serverless Stripe Error:", err.message);
    return res.status(500).json({ error: "Nao foi possivel iniciar o pagamento com cartao." });
  }
}
