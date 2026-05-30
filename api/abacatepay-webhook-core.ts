import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";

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
  if (typeof value !== "string") return "";
  return value.trim();
}

function asObject(value: unknown): Record<string, any> {
  return value && typeof value === "object" ? (value as Record<string, any>) : {};
}

function getHeader(headers: Record<string, any>, name: string): string {
  const key = Object.keys(headers || {}).find((k) => k.toLowerCase() === name.toLowerCase());
  if (!key) return "";
  const raw = headers[key];
  return Array.isArray(raw) ? asText(raw[0]) : asText(raw);
}

/**
 * Verifica assinatura HMAC-SHA256.
 * A AbacatePay assina o body raw com a chave configurada e envia em x-webhook-secret ou x-webhook-signature.
 * Suporta formato hex e base64.
 */
function verifySignature(rawBody: string, signature: string, key: string): boolean {
  const normalized = signature.replace(/^sha256=/i, "").trim();
  const expectedHex = crypto.createHmac("sha256", key).update(Buffer.from(rawBody, "utf8")).digest("hex");
  const expectedBase64 = crypto.createHmac("sha256", key).update(Buffer.from(rawBody, "utf8")).digest("base64");
  const expected = normalized.length === expectedHex.length ? expectedHex : expectedBase64;

  const a = Buffer.from(expected);
  const b = Buffer.from(normalized);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function findOrder(
  supabase: any,
  externalId: string,
  billingId: string
): Promise<{ id: string; display_id: string | null; payment_intent_id: string | null; payment_status: string | null } | null> {
  const candidates: Array<{ column: string; value: string }> = [];

  if (externalId) {
    candidates.push({ column: "id", value: externalId });
    candidates.push({ column: "display_id", value: externalId });
    candidates.push({ column: "payment_intent_id", value: externalId });
  }
  if (billingId) {
    candidates.push({ column: "payment_intent_id", value: billingId });
  }

  const seen = new Set<string>();
  for (const candidate of candidates) {
    const cacheKey = `${candidate.column}:${candidate.value}`;
    if (seen.has(cacheKey)) continue;
    seen.add(cacheKey);
    const result: any = await supabase
      .from("orders")
      .select("id, display_id, payment_intent_id, payment_status")
      .eq(candidate.column, candidate.value)
      .maybeSingle();
    if (!result.error && result.data?.id) return result.data as any;
  }
  return null;
}

/**
 * Extrai billingId e externalId do payload da AbacatePay.
 *
 * pixQrCode events: { event, data: { id, metadata: { externalId }, amount, ... } }
 * checkout events:  { event, data: { billing: { id, externalId, ... } } }
 */
function resolveEventData(payload: any) {
  const rootData = asObject(payload?.data);

  // pixQrCode/create events têm dados diretamente em data
  const pixId = asText(rootData?.id);
  const pixExternalId = asText(rootData?.metadata?.externalId || rootData?.externalId);

  // billing events têm os dados em data.billing
  const billing = asObject(rootData?.billing);
  const billingId = asText(billing?.id) || pixId;
  const externalId = asText(billing?.externalId) || pixExternalId;

  const amountValue = rootData?.amount ?? billing?.amount ?? null;
  const amountCents = Number(amountValue);
  const amountBRL = Number.isFinite(amountCents) && amountCents > 0 ? amountCents / 100 : null;

  return { billingId, externalId, amountBRL };
}

export async function handleAbacatePayWebhook(input: HandlerInput): Promise<HandlerResult> {
  if (input.method !== "POST") {
    return { status: 405, body: { error: "Method Not Allowed" } };
  }

  const rawBodyString = Buffer.isBuffer(input.rawBody)
    ? input.rawBody.toString("utf8")
    : String(input.rawBody || "");

  const query = input.query || {};
  const headers = input.headers || {};

  const webhookSecret = asText(process.env.ABACATEPAY_WEBHOOK_SECRET);
  if (!webhookSecret) return { status: 500, body: { error: "ABACATEPAY_WEBHOOK_SECRET ausente." } };

  // A AbacatePay suporta duas formas de autenticação:
  //   1. Query string: ?webhookSecret=xxx  (mais simples, recomendado pela AbacatePay)
  //   2. Header HMAC: x-webhook-secret ou x-webhook-signature
  const querySecret = asText(query?.webhookSecret);
  const signature = getHeader(headers, "x-webhook-secret") || getHeader(headers, "x-webhook-signature");

  if (querySecret) {
    if (querySecret !== webhookSecret) {
      return { status: 401, body: { error: "Webhook secret da query inválido." } };
    }
  } else if (signature) {
    if (!verifySignature(rawBodyString, signature, webhookSecret)) {
      return { status: 401, body: { error: "Assinatura HMAC inválida." } };
    }
  } else {
    return { status: 401, body: { error: "Autenticação ausente (query secret ou assinatura HMAC)." } };
  }

  let payload: any = null;
  try {
    payload = JSON.parse(rawBodyString || "{}");
  } catch {
    return { status: 400, body: { error: "Payload JSON inválido." } };
  }

  const event = asText(payload?.event);
  if (!event) return { status: 400, body: { error: "Evento ausente no payload." } };

  // Eventos suportados pela AbacatePay:
  //   pixQrCode.*   → gerados pelo endpoint pixQrCode/create
  //   billing.*     → gerados por billing/create (checkout page)
  const EVENT_MAP: Record<string, { status: string; payment_status: string }> = {
    // pixQrCode events
    "pixQrCode.paid":      { status: "PAID",      payment_status: "paid" },
    "pixQrCode.expired":   { status: "CANCELLED", payment_status: "expired" },
    // billing/checkout events
    "billing.paid":        { status: "PAID",      payment_status: "paid" },
    "billing.expired":     { status: "CANCELLED", payment_status: "expired" },
    "billing.refunded":    { status: "REFUNDED",  payment_status: "refunded" },
    "transparent.completed": { status: "PAID",    payment_status: "paid" },
    "checkout.completed":    { status: "PAID",    payment_status: "paid" },
  };

  if (!EVENT_MAP[event]) {
    return { status: 200, body: { ok: true, ignored: true, event } };
  }

  const supabaseUrl = asText(process.env.VITE_SUPABASE_URL);
  const serviceRole = asText(process.env.VITE_SUPABASE_SERVICE_ROLE_KEY);
  if (!supabaseUrl || !serviceRole) {
    return { status: 500, body: { error: "Supabase server config missing" } };
  }

  const supabase = createClient(supabaseUrl, serviceRole);
  const { billingId, externalId, amountBRL } = resolveEventData(payload);

  const order = await findOrder(supabase, externalId, billingId);
  if (!order?.id) {
    return {
      status: 200,
      body: { ok: true, event, ignored: true, reason: "order_not_found", billingId, externalId },
    };
  }

  const mapping = EVENT_MAP[event];
  const updates: Record<string, any> = {
    status: mapping.status,
    payment_status: mapping.payment_status,
  };

  if (billingId && !order.payment_intent_id) updates.payment_intent_id = billingId;
  if (mapping.status === "PAID" && amountBRL !== null) updates.grand_total = amountBRL;

  const updated = await supabase
    .from("orders")
    .update(updates)
    .eq("id", order.id)
    .select("id, display_id, status, payment_status")
    .single();

  if (updated.error) {
    return { status: 500, body: { error: "Falha ao atualizar pedido.", details: updated.error.message } };
  }

  return {
    status: 200,
    body: {
      ok: true,
      event,
      orderId: updated.data?.id,
      displayId: updated.data?.display_id,
      status: updated.data?.status,
      paymentStatus: updated.data?.payment_status,
    },
  };
}
