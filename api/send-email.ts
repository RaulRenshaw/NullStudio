/**
 * POST /api/send-email
 * Envia emails via Resend (https://resend.com) — configure RESEND_API_KEY no .env
 *
 * Tipos suportados:
 *   type: "order"            — confirmação de pedido para o cliente
 *   type: "support"          — mensagem de suporte para o email admin
 *   type: "set-support-email"— admin troca o email de destino do suporte
 *   type: "get-support-email"— consulta o email atual de suporte
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "";
const FROM_EMAIL = process.env.FROM_EMAIL || "VOID Store <noreply@voidstore.com>";
let supportEmail = process.env.SUPPORT_EMAIL || "admin@voidstore.com";

async function sendViaResend(to: string, subject: string, html: string): Promise<void> {
  if (!RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY nao configurada. Adicione a variavel de ambiente no painel da Vercel.");
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { "Authorization": `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM_EMAIL, to, subject, html }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.message || `Resend error: ${res.status}`);
  }
}

function orderEmailHtml(order: any, user: any): string {
  const items = (order.items || []).map((it: any) => `
    <tr>
      <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;">
        ${it.image ? `<img src="${it.image}" width="40" height="40" style="border-radius:6px;vertical-align:middle;margin-right:10px;" />` : ""}
        <strong style="color:#1e293b">${it.name}</strong>
        <span style="color:#64748b;font-size:12px;display:block">Qtd: ${it.quantity} &middot; R$${Number(it.price).toFixed(2)} cada</span>
      </td>
      <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:bold;color:#1e293b">
        R$${(it.price * it.quantity).toFixed(2)}
      </td>
    </tr>`).join("");

  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:system-ui,sans-serif">
<div style="max-width:600px;margin:32px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)">
  <div style="background:#0b0c10;padding:32px 40px;border-bottom:4px solid #00d2ff">
    <span style="color:#fff;font-size:22px;font-weight:900;letter-spacing:-0.5px">VOID</span>
    <span style="color:#00d2ff;font-size:10px;letter-spacing:2px;display:block;font-weight:700">TECHNOLOGY STORE</span>
    <span style="color:#4ade80;font-size:12px;font-weight:700;float:right;margin-top:-28px">Pedido Confirmado</span>
  </div>
  <div style="padding:32px 40px">
    <h1 style="margin:0 0 8px;font-size:22px;color:#0f172a">Obrigado pela sua compra!</h1>
    <p style="color:#64748b;font-size:14px;margin:0 0 24px">Ola, <strong style="color:#1e293b">${user?.name || "Cliente"}</strong>. Recebemos seu pedido e ja iniciamos a separacao.</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px;margin-bottom:24px">
      <p style="margin:0;font-size:11px;color:#94a3b8;font-weight:700;text-transform:uppercase;letter-spacing:1px">Previsao de entrega</p>
      <p style="margin:4px 0 0;font-size:14px;font-weight:700;color:#1e293b">Em ate 3 dias uteis</p>
    </div>
    <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:24px">
      <thead><tr style="background:#f8fafc">
        <th style="padding:10px 12px;text-align:left;font-size:11px;color:#94a3b8;text-transform:uppercase">Produto</th>
        <th style="padding:10px 12px;text-align:right;font-size:11px;color:#94a3b8;text-transform:uppercase">Total</th>
      </tr></thead>
      <tbody>${items}</tbody>
      <tfoot><tr style="background:#f8fafc">
        <td style="padding:14px 12px;font-weight:900;font-size:15px;color:#0f172a">TOTAL PAGO</td>
        <td style="padding:14px 12px;font-weight:900;font-size:18px;color:#00d2ff;text-align:right">R$${Number(order.grandTotal || order.grand_total || 0).toFixed(2)}</td>
      </tr></tfoot>
    </table>
    <div style="font-size:13px;color:#64748b;margin-bottom:24px">
      <p style="margin:0 0 4px;font-size:11px;font-weight:700;text-transform:uppercase;color:#94a3b8;letter-spacing:1px">Endereco de entrega</p>
      <p style="margin:0;color:#1e293b;font-weight:600">${user?.name || ""}</p>
      <p style="margin:0">${user?.address || "Nao informado"}</p>
      <p style="margin:0">${user?.phone || ""}</p>
      <p style="margin:8px 0 0;font-size:11px;font-weight:700;text-transform:uppercase;color:#94a3b8;letter-spacing:1px">Pedido #${order.id} &bull; ${order.date}</p>
    </div>
  </div>
  <div style="background:#f8fafc;padding:20px 40px;border-top:1px solid #e2e8f0;text-align:center">
    <p style="margin:0;font-size:12px;color:#94a3b8">Duvidas? <a href="mailto:suporte@voidstore.com" style="color:#00d2ff">suporte@voidstore.com</a></p>
    <p style="margin:6px 0 0;font-size:11px;color:#cbd5e1">2026 VOID Technology Store. Todos os direitos reservados.</p>
  </div>
</div></body></html>`;
}

function supportEmailHtml(data: any): string {
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:system-ui,sans-serif">
<div style="max-width:560px;margin:32px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08)">
  <div style="background:#0b0c10;padding:24px 32px;border-bottom:4px solid #f59e0b">
    <span style="color:#fff;font-size:18px;font-weight:900">VOID</span>
    <span style="color:#f59e0b;font-size:10px;letter-spacing:2px;display:block;font-weight:700">SUPORTE TECNICO &mdash; NOVA MENSAGEM</span>
  </div>
  <div style="padding:32px">
    <table width="100%" style="font-size:13px;color:#475569;margin-bottom:24px">
      <tr><td style="padding:6px 0;width:110px;font-weight:700;color:#94a3b8;font-size:11px;text-transform:uppercase">Remetente</td><td style="color:#1e293b;font-weight:600">${data.senderName} &lt;${data.senderEmail}&gt;</td></tr>
      <tr><td style="padding:6px 0;font-weight:700;color:#94a3b8;font-size:11px;text-transform:uppercase">Tema</td><td style="color:#1e293b;font-weight:600">${data.topic}</td></tr>
    </table>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:20px">
      <p style="margin:0 0 8px;font-size:11px;font-weight:700;text-transform:uppercase;color:#94a3b8">Mensagem</p>
      <p style="margin:0;font-size:14px;color:#1e293b;line-height:1.7;white-space:pre-wrap">${data.message}</p>
    </div>
  </div>
  <div style="background:#f8fafc;padding:16px 32px;border-top:1px solid #e2e8f0;text-align:center">
    <p style="margin:0;font-size:11px;color:#94a3b8">Responda para: <strong>${data.senderEmail}</strong></p>
  </div>
</div></body></html>`;
}

async function getProfileWithFallback(sbAdmin: any, userId: string) {
  const p1 = await sbAdmin.from("profiles").select("name, email, address, phone, role").eq("id", userId).maybeSingle();
  if (!p1.error && p1.data) return p1.data;
  const p2 = await sbAdmin.from("users").select("name, email, role").eq("id", userId).maybeSingle();
  if (!p2.error && p2.data) {
    return {
      ...p2.data,
      address: "",
      phone: "",
    };
  }
  return null;
}

export default async function handler(req: any, res: any) {
  res.setHeader("Access-Control-Allow-Origin", req.headers.origin || "*");
  res.setHeader("Access-Control-Allow-Methods", "POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") { res.status(200).end(); return; }
  if (req.method !== "POST") return res.status(405).json({ error: "Metodo nao permitido." });

  const body = req.body;
  const accessToken = body?.accessToken;

  if (body?.type === "set-support-email") {
    if (!accessToken) return res.status(401).json({ error: "Sessao invalida. Faca login novamente." });
    const { createClient } = await import("@supabase/supabase-js");
    const sbAuth = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const sbAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: authData, error: authError } = await sbAuth.auth.getUser(accessToken);
    if (authError || !authData?.user?.id) return res.status(401).json({ error: "Sessao invalida. Faca login novamente." });
    const profile = await getProfileWithFallback(sbAdmin, authData.user.id);
    if (!profile || profile.role !== "Administrador") return res.status(403).json({ error: "Acesso negado." });
    const email = (body.email || "").trim();
    if (!email || !email.includes("@")) return res.status(400).json({ error: "Email invalido." });
    supportEmail = email;
    return res.status(200).json({ success: true, supportEmail });
  }

  if (body?.type === "get-support-email") {
    return res.status(200).json({ supportEmail });
  }

  try {
    if (body?.type === "order") {
      if (!accessToken) return res.status(401).json({ error: "Sessao invalida. Faca login novamente." });
      const { createClient } = await import("@supabase/supabase-js");
      const sbAuth = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      const sbAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const { data: authData, error: authError } = await sbAuth.auth.getUser(accessToken);
      if (authError || !authData?.user?.id) return res.status(401).json({ error: "Sessao invalida. Faca login novamente." });

      const orderId = String(body?.order?.id || "").trim();
      if (!orderId) return res.status(400).json({ error: "Pedido invalido." });

      const primaryOrder = await sbAdmin
        .from("orders")
        .select("id, display_id, payment_status, status, user_id, user_email, grand_total, items")
        .eq("id", orderId)
        .maybeSingle();
      const legacyOrder = primaryOrder.error
        ? await sbAdmin
            .from("orders")
            .select("id, display_id, status, user_id, user_email, grand_total, items")
            .eq("id", orderId)
            .maybeSingle()
        : null;
      const dbOrder = (primaryOrder.error ? legacyOrder?.data : primaryOrder.data) as any;
      if (!dbOrder) return res.status(404).json({ error: "Pedido nao encontrado." });
      if (dbOrder.user_id !== authData.user.id) return res.status(403).json({ error: "Pedido nao disponivel para esta conta." });
      if (dbOrder.payment_status && dbOrder.payment_status !== "paid" && dbOrder.status !== "PAID") {
        return res.status(422).json({ error: "Pedido ainda nao foi pago." });
      }

      const profile = await getProfileWithFallback(sbAdmin, authData.user.id);
      const user = {
        name: profile?.name || authData.user.user_metadata?.full_name || "Cliente",
        email: profile?.email || dbOrder.user_email || authData.user.email,
        address: profile?.address || "",
        phone: profile?.phone || "",
      };
      const order = {
        id: dbOrder.display_id || dbOrder.id,
        items: dbOrder.items || [],
        grandTotal: Number(dbOrder.grand_total || 0),
        date: new Date().toISOString().split("T")[0],
      };
      if (!user.email) return res.status(400).json({ error: "Email do usuario nao encontrado." });
      await sendViaResend(user.email, `Pedido ${order.id} confirmado - VOID Technology Store`, orderEmailHtml(order, user));
      return res.status(200).json({ success: true });
    }
    if (body?.type === "support") {
      const { subject, senderName, senderEmail, topic, message } = body;
      if (!topic || !message) return res.status(400).json({ error: "Tema e mensagem sao obrigatorios." });
      await sendViaResend(supportEmail, subject || `[Suporte VOID] ${topic}`, supportEmailHtml({ senderName, senderEmail, topic, message }));
      return res.status(200).json({ success: true });
    }
    return res.status(400).json({ error: "Solicitacao invalida." });
  } catch (err: any) {
    console.error("send-email error:", err.message);
    return res.status(500).json({ error: "Nao foi possivel enviar o email." });
  }
}
