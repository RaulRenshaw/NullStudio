import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

let stripeClient: Stripe | null = null;

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY || "";
  if (!key) return null;
  if (!stripeClient) stripeClient = new Stripe(key, { apiVersion: "2025-01-27.acacia" as any });
  return stripeClient;
}

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Metodo nao permitido." });

  try {
    const sessionId = String(req.body?.sessionId || "").trim();
    const accessToken = String(req.body?.accessToken || "").trim();
    if (!sessionId) return res.status(400).json({ error: "Dados de pagamento invalidos." });

    const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
    const anonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
    const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "";
    if (!supabaseUrl || !anonKey || !serviceRole) return res.status(500).json({ error: "Servico temporariamente indisponivel." });

    const supabaseAdmin = createClient(supabaseUrl, serviceRole);
    let userId: string | null = null;
    if (accessToken) {
      const supabaseAuth = createClient(supabaseUrl, anonKey);
      const { data: userData } = await supabaseAuth.auth.getUser(accessToken);
      userId = userData?.user?.id || null;
    }

    const existing = await supabaseAdmin
      .from("orders")
      .select("id, display_id, status, user_id, grand_total")
      .eq("stripe_session_id", sessionId)
      .maybeSingle();
    if (!existing.error && existing.data?.id) {
      if (userId && existing.data.user_id !== userId) return res.status(403).json({ error: "Pedido nao disponivel para esta conta." });
      return res.status(200).json({ ok: true, orderId: existing.data.id, displayId: existing.data.display_id, status: existing.data.status, created: false });
    }

    const stripe = getStripe();
    if (!stripe) return res.status(500).json({ error: "Servico temporariamente indisponivel." });
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== "paid") return res.status(409).json({ error: "Pagamento ainda nao confirmado." });

    const metadataUserId = session.metadata?.user_id || "";
    if (userId && metadataUserId && userId !== metadataUserId) return res.status(403).json({ error: "Pagamento nao disponivel para esta conta." });
    const effectiveUserId = userId || metadataUserId;
    if (!effectiveUserId) return res.status(400).json({ error: "Dados de pagamento invalidos." });

    let cart: Array<{ productId: string; quantity: number }> = [];
    try {
      cart = JSON.parse(session.metadata?.cart_json || "[]");
    } catch {}

    const ids = [...new Set(cart.map((it) => String(it.productId)).filter(Boolean))];
    const { data: products } = ids.length
      ? await supabaseAdmin.from("products").select("id, name, image, price").in("id", ids)
      : { data: [] as any[] };
    const productMap = new Map((products || []).map((p: any) => [String(p.id), p]));
    const items = cart
      .map((it) => {
        const product = productMap.get(String(it.productId));
        if (!product) return null;
        return {
          id: String(product.id),
          name: String(product.name),
          image: product.image || "",
          price: Number(product.price) || 0,
          quantity: Math.max(1, Number(it.quantity) || 1),
        };
      })
      .filter(Boolean) as any[];
    const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);

    const inserted = await supabaseAdmin
      .from("orders")
      .insert({
        user_id: effectiveUserId,
        user_email: session.customer_details?.email || null,
        items,
        subtotal,
        grand_total: subtotal,
        status: "PAID",
        payment_status: "paid",
        stripe_session_id: session.id,
        payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
        date: new Date().toISOString().slice(0, 10),
      })
      .select("id, display_id, status")
      .single();

    if (inserted.error) throw inserted.error;
    return res.status(200).json({ ok: true, orderId: inserted.data.id, displayId: inserted.data.display_id, status: inserted.data.status, created: true });
  } catch (err: any) {
    return res.status(500).json({ error: "Nao foi possivel confirmar o pagamento." });
  }
}
