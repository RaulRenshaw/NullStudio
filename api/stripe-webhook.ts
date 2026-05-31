import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2025-01-27.acacia" as any,
});

async function readRawBody(req: any): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function sendViaResend(to: string, subject: string, html: string): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY || "";
  if (!apiKey) return;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL || "VOID Store <noreply@voidstore.com>",
      to,
      subject,
      html,
    }),
  });
}

export const config = {
  api: { bodyParser: false },
};

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return res.status(405).send("Metodo nao permitido.");

  try {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";
    if (!webhookSecret) return res.status(500).send("Servico temporariamente indisponivel.");

    const rawBody = await readRawBody(req);
    const signature = req.headers["stripe-signature"] as string;
    const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.user_id;
      if (!userId || !session.id) return res.status(200).json({ ok: true });

      const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
      const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "";
      if (!supabaseUrl || !serviceRole) return res.status(500).send("Servico temporariamente indisponivel.");

      const supabase = createClient(supabaseUrl, serviceRole);
      const existsByStripe = await supabase
        .from("orders")
        .select("id")
        .eq("stripe_session_id", session.id)
        .maybeSingle();
      if (!existsByStripe.error && existsByStripe.data?.id) return res.status(200).json({ ok: true, dedup: true });

      let cart: Array<{ productId: string; quantity: number }> = [];
      try {
        cart = JSON.parse(session.metadata?.cart_json || "[]");
      } catch {}

      const ids = [...new Set(cart.map((it) => String(it.productId)).filter(Boolean))];
      const { data: dbProducts } = ids.length
        ? await supabase.from("products").select("id, name, image, price").in("id", ids)
        : { data: [] as any[] };
      const map = new Map((dbProducts || []).map((p: any) => [String(p.id), p]));

      const items = cart
        .map((it) => {
          const p = map.get(it.productId);
          if (!p) return null;
          return {
            id: String(p.id),
            name: String(p.name),
            quantity: Math.max(1, Number(it.quantity) || 1),
            price: Number(p.price) || 0,
            image: p.image || "",
          };
        })
        .filter(Boolean) as any[];

      const subtotal = items.reduce((acc, it) => acc + it.price * it.quantity, 0);
      const userEmail = session.customer_details?.email || null;

      const payload = {
        user_id: userId,
        user_email: userEmail,
        items,
        subtotal,
        grand_total: subtotal,
        status: "PAID",
        payment_status: "paid",
        stripe_session_id: session.id,
        payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
      };

      let created: any = null;
      const primaryInsert = await supabase
        .from("orders")
        .insert(payload)
        .select("id, display_id, user_email, grand_total")
        .single();
      if (!primaryInsert.error) {
        created = primaryInsert.data;
      } else {
        const legacyPayload = {
          user_id: userId,
          user_email: userEmail,
          items,
          subtotal,
          grand_total: subtotal,
          status: "PAID",
          date: new Date().toISOString().slice(0, 10),
        };
        const legacyInsert = await supabase
          .from("orders")
          .insert(legacyPayload)
          .select("id, display_id, user_email, grand_total")
          .single();
        if (legacyInsert.error) throw legacyInsert.error;
        created = legacyInsert.data;
      }

      if (created?.user_email) {
        await sendViaResend(
          created.user_email,
          `Pedido ${created.display_id || created.id} confirmado`,
          `<p>Pagamento confirmado.</p><p>Pedido: <strong>${created.display_id || created.id}</strong></p><p>Total: R$ ${Number(created.grand_total || 0).toFixed(2)}</p>`
        );
      }
    }

    return res.status(200).json({ received: true });
  } catch (err: any) {
    console.error("stripe-webhook error:", err.message);
    return res.status(400).send("Falha ao processar notificacao de pagamento.");
  }
}
