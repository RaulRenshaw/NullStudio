const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "";

export default async function handler(req: any, res: any) {
  const requestOrigin = req.headers.origin || "";
  const isAllowed =
    !ALLOWED_ORIGIN ||
    requestOrigin === ALLOWED_ORIGIN ||
    /^https?:\/\/localhost(:\d+)?$/.test(requestOrigin);

  if (isAllowed) res.setHeader("Access-Control-Allow-Origin", requestOrigin || "*");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Only POST method is permitted at this endpoint." });
  if (!isAllowed) return res.status(403).json({ error: "Origem nao autorizada." });

  try {
    const pixId = String(req.body?.pixId || req.query?.pixId || "").trim();
    if (!pixId) return res.status(400).json({ error: "pixId obrigatorio." });

    const apiKey = process.env.ABACATEPAY_API_KEY_V1 || process.env.ABACATEPAY_API_KEY || "";
    if (!apiKey) return res.status(500).json({ error: "Chave ABACATEPAY_API_KEY_V1 nao configurada." });

    const upstream = await fetch(`https://api.abacatepay.com/v1/pixQrCode/simulate-payment?id=${encodeURIComponent(pixId)}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ metadata: req.body?.metadata || {} }),
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status).json({
        error: data?.error || "Falha ao simular pagamento PIX na AbacatePay.",
        details: data,
      });
    }

    return res.status(200).json(data);
  } catch (err: any) {
    console.error("abacatepay-simulate-payment error:", err?.message || err);
    return res.status(500).json({ error: "Erro interno ao simular pagamento PIX." });
  }
}
