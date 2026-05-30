import { handleMercadoPagoWebhook } from "./mercadopago-webhook-core";

export const config = {
  api: { bodyParser: false },
};

async function readRawBody(req: any): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export default async function handler(req: any, res: any) {
  try {
    const rawBody = await readRawBody(req);
    const result = await handleMercadoPagoWebhook({
      method: String(req.method || ""),
      rawBody,
      query: req.query || {},
      headers: req.headers || {},
    });
    return res.status(result.status).json(result.body);
  } catch (err: any) {
    console.error("mercadopago-webhook error:", err?.message || err);
    return res.status(500).json({ error: "Erro interno no webhook do Mercado Pago." });
  }
}
