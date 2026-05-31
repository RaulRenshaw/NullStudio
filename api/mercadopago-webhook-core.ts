import { createClient } from "@supabase/supabase-js";
import { MercadoPagoConfig, Payment } from "mercadopago";

type HandlerInput = {
  method: string;
  rawBody: Buffer | string;
  query?: Record<string, any>;
  headers?: Record<string, any>;
};

type HandlerResult = {
  status: number;
  body: any;
};

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function firstNonEmpty(...values: unknown[]): string {
  for (const value of values) {
    const text = asText(value);
    if (text) return text;
  }
  return "";
}

export async function handleMercadoPagoWebhook(input: HandlerInput): Promise<HandlerResult> {
  if (input.method !== "POST") return { status: 405, body: { error: "Method Not Allowed" } };

  let payload: any = {};
  try {
    const rawBodyString = Buffer.isBuffer(input.rawBody) ? input.rawBody.toString("utf8") : String(input.rawBody || "");
    payload = JSON.parse(rawBodyString || "{}");
  } catch {
    return { status: 400, body: { error: "Payload JSON invalido." } };
  }

  const action = asText(payload?.action).toLowerCase();
  const topic = asText(payload?.type || payload?.topic).toLowerCase();
  const paymentId = firstNonEmpty(
    payload?.data?.id,
    payload?.id,
    input?.query?.["data.id"],
    input?.query?.id
  );

  const looksLikePaymentEvent =
    topic === "payment" ||
    action === "payment.created" ||
    action === "payment.updated";

  if (!looksLikePaymentEvent || !paymentId) {
    return { status: 200, body: { ok: true, ignored: true } };
  }

  const accessToken = asText(process.env.MP_ACCESS_TOKEN);
  const supabaseUrl = asText(process.env.VITE_SUPABASE_URL);
  const serviceRole = asText(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY);
  if (!accessToken || !supabaseUrl || !serviceRole) {
    return { status: 500, body: { error: "Configuracao de servidor incompleta." } };
  }

  const mpClient = new MercadoPagoConfig({ accessToken });
  const paymentClient = new Payment(mpClient);
  const payment: any = await paymentClient.get({ id: paymentId });
  const paymentStatus = asText(payment?.status).toLowerCase();

  const orderStatus =
    paymentStatus === "approved"
      ? { status: "PAID", payment_status: "paid" }
      : ["cancelled", "rejected"].includes(paymentStatus)
        ? { status: "CANCELLED", payment_status: "expired" }
        : null;

  if (!orderStatus) return { status: 200, body: { ok: true, ignored: true, paymentStatus } };

  const supabase = createClient(supabaseUrl, serviceRole);
  const updated = await supabase
    .from("orders")
    .update(orderStatus)
    .eq("payment_intent_id", paymentId)
    .select("id, display_id, status, payment_status")
    .maybeSingle();

  if (updated.error) return { status: 500, body: { error: updated.error.message } };
  return { status: 200, body: { ok: true, paymentId, order: updated.data || null } };
}
