import React, { useState } from "react";
import { useApp } from "../context";
import { ArrowLeft, Headphones, Send, CheckCircle2, AlertCircle, Loader } from "lucide-react";

const TOPICS = [
  "Problema com pedido",
  "Produto com defeito",
  "Dúvida sobre entrega",
  "Cancelamento ou devolução",
  "Problema de pagamento",
  "Acesso à conta",
  "Cupom ou promoção",
  "Sugestão de melhoria",
  "Outro"
];

export const SupportView: React.FC = () => {
  const { setView, currentUser } = useApp();
  const [topic, setTopic] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic || !message.trim()) return;

    setSending(true);
    setError(null);

    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "support",
          to: "__ADMIN__", // backend vai buscar o email admin configurado
          subject: `[Suporte VOID] ${topic}`,
          senderName: currentUser?.name || "Usuário",
          senderEmail: currentUser?.email || "não informado",
          topic,
          message: message.trim(),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Falha ao enviar mensagem.");
      }

      setSent(true);
    } catch (_err: any) {
      setError("Nao foi possivel enviar sua mensagem. Tente novamente.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-background text-on-surface pb-24 min-h-screen">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-10 space-y-6">
        <div className="space-y-2">
          <button
            onClick={() => { setView("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            className="group inline-flex items-center gap-1.5 text-[11px] font-mono text-outline hover:text-primary transition-colors uppercase tracking-wider cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" /> Voltar
          </button>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Headphones className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-black uppercase text-white tracking-tight">Suporte Técnico</h1>
              <p className="text-[11px] font-mono text-outline">Tempo de resposta: até 24 horas úteis</p>
            </div>
          </div>
        </div>

        {sent ? (
          <div className="border border-green-500/30 bg-green-500/5 rounded-2xl p-10 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7 text-green-400" />
            </div>
            <div className="space-y-1">
              <h3 className="font-bold text-white text-lg">Mensagem enviada!</h3>
              <p className="text-sm text-outline">Nossa equipe receberá seu contato e responderá em até 24 horas úteis no e-mail <strong className="text-white">{currentUser?.email || "informado"}</strong>.</p>
            </div>
            <button
              onClick={() => { setSent(false); setTopic(""); setMessage(""); }}
              className="px-5 py-2.5 bg-surface-container-high border border-outline-variant rounded-xl text-xs font-mono font-bold text-white hover:border-primary transition-colors cursor-pointer uppercase"
            >
              Enviar nova mensagem
            </button>
          </div>
        ) : (
          <div className="border border-outline-variant/50 bg-surface-container rounded-2xl overflow-hidden">
            <div className="px-5 py-4 bg-surface-container-high border-b border-outline-variant/40">
              <h2 className="font-bold text-sm text-white">Enviar mensagem para o suporte</h2>
              <p className="text-[11px] text-outline mt-0.5">Preencha os campos abaixo. Responderemos pelo e-mail da sua conta.</p>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-5">
              {currentUser && (
                <div className="p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary text-sm font-bold">
                    {currentUser.name?.[0]?.toUpperCase() || "?"}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">{currentUser.name}</p>
                    <p className="text-[11px] font-mono text-outline">{currentUser.email}</p>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[11px] font-mono text-outline uppercase tracking-wider font-bold block">
                  Tema do contato *
                </label>
                <select
                  required
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant/70 rounded-xl p-3 text-sm text-white font-sans focus:outline-none focus:border-primary cursor-pointer transition-colors"
                >
                  <option value="">— Selecione o tema —</option>
                  {TOPICS.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-mono text-outline uppercase tracking-wider font-bold block">
                  Descrição do problema *
                </label>
                <textarea
                  required
                  rows={6}
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  placeholder="Descreva detalhadamente o que ocorreu. Inclua número do pedido se aplicável..."
                  className="w-full bg-surface-container-low border border-outline-variant/70 rounded-xl p-3 text-sm text-white font-sans resize-none focus:outline-none focus:border-primary transition-colors placeholder:text-outline/40"
                />
                <p className="text-[11px] font-mono text-outline text-right">{message.length}/2000</p>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <p className="text-xs text-red-400">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={sending || !topic || !message.trim()}
                className="w-full py-3 bg-primary text-on-primary font-mono font-bold text-xs rounded-xl hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 uppercase tracking-wider cursor-pointer"
              >
                {sending ? (
                  <><Loader className="w-4 h-4 animate-spin" /> Enviando...</>
                ) : (
                  <><Send className="w-4 h-4" /> Enviar para o Suporte</>
                )}
              </button>
            </form>
          </div>
        )}

        <div className="border border-outline-variant/30 rounded-xl p-4 space-y-2">
          <h3 className="text-xs font-mono font-bold text-outline uppercase tracking-wider">Outras formas de contato</h3>
          <p className="text-xs text-on-surface-variant">E-mail direto: <strong className="text-white">suporte@voidstore.com</strong></p>
          <p className="text-xs text-on-surface-variant">Horário de atendimento: seg–sex, 09h às 18h (horário de Brasília)</p>
        </div>
      </div>
    </div>
  );
};
