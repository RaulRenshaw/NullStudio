import React, { useState, useCallback } from "react";
import { useApp } from "../context";
import { 
  X, 
  Mail, 
  Truck, 
  CreditCard, 
  MapPin, 
  Phone, 
  Calendar, 
  ShieldCheck, 
  Inbox, 
  User, 
  CheckCircle2, 
  ArrowRight,
  Package,
  Loader,
  AlertCircle,
  Send
} from "lucide-react";
import { Order } from "../types";

interface OrderConfirmationEmailModalProps {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
}

export const OrderConfirmationEmailModal: React.FC<OrderConfirmationEmailModalProps> = ({ 
  order, 
  isOpen, 
  onClose 
}) => {
  const { currentUser } = useApp();
  const [sending, setSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  const handleSendEmail = useCallback(async () => {
    if (!order || !currentUser?.email) return;
    setSending(true);
    setEmailError(null);
    try {
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "order", order, user: currentUser }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Falha ao enviar email.");
      }
      setEmailSent(true);
    } catch (err: any) {
      setEmailError(err.message || "Erro ao enviar.");
    } finally {
      setSending(false);
    }
  }, [order, currentUser]);

  if (!isOpen || !order) return null;

  // Calculate dynamic delivery date (+3 days from order date if valid, otherwise +3 days from now)
  const getDeliveryDateString = () => {
    try {
      const baseDate = order.date ? new Date(order.date) : new Date();
      // Add 3 working days
      baseDate.setDate(baseDate.getDate() + 3);
      return baseDate.toLocaleDateString("pt-BR", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch {
      return "em até 3 dias úteis";
    }
  };

  const formattedDeliveryDate = getDeliveryDateString();

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 select-none">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-black/95 backdrop-blur-md transition-opacity"
      />

      {/* Email Client Wrapper Container */}
      <div className="relative bg-[#1a1a1a] border border-outline-variant rounded-2xl max-w-2xl w-full flex flex-col z-10 shadow-3xl overflow-hidden max-h-[92vh] animate-fade-in">
        
        {/* Email App Header */}
        <div className="bg-[#111111] border-b border-outline-variant/60 px-4 sm:px-6 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
              <Mail className="w-4 h-4" />
            </div>
            <div className="text-left">
              <span className="font-mono text-[9px] font-bold text-outline uppercase tracking-widest block">CLIENTE DE E-MAIL</span>
              <h4 className="text-xs font-bold text-white uppercase font-sans tracking-tight">E-mail de Confirmação do Cliente</h4>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-surface-container rounded-full text-outline hover:text-white transition-colors cursor-pointer"
            title="Fechar Visualização"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Email Client Metadata Headers */}
        <div className="bg-[#151515] px-4 sm:px-6 py-3 border-b border-outline-variant text-[11px] sm:text-xs text-left space-y-2 shrink-0 font-sans">
          <div className="grid grid-cols-[50px_1fr] border-b border-outline-variant/30 pb-2">
            <span className="text-outline font-semibold">De:</span>
            <span className="text-white font-medium flex items-center gap-1.5">
              <span className="font-bold">VOID Technology Store</span> 
              <span className="text-outline text-[10px] font-mono">&lt;orders@voidstore.com&gt;</span>
            </span>
          </div>
          <div className="grid grid-cols-[50px_1fr] border-b border-outline-variant/30 pb-1.5">
            <span className="text-outline font-semibold">Para:</span>
            <span className="text-primary font-mono font-bold flex items-center gap-1">
              {order.userEmail || currentUser?.email || "cliente@voidstore.com"}
            </span>
          </div>
          <div className="grid grid-cols-[50px_1fr] pb-0.5">
            <span className="text-outline font-semibold">Assunto:</span>
            <span className="text-white font-bold tracking-tight">
              🛒 Confirmação do Pedido {order.id} – Obrigado por comprar na VOID!
            </span>
          </div>
        </div>

        {/* Simulated Email Body Container (Scrollable) */}
        <div className="overflow-y-auto p-4 sm:p-8 bg-slate-50 text-slate-900 flex-1">
          
          {/* Email Document Interior */}
          <div className="max-w-xl mx-auto bg-white border border-slate-200 shadow-sm rounded-xl overflow-hidden text-left my-2 font-sans">
            
            {/* Beautiful Email Header */}
            <div className="bg-[#0b0c10] text-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-b-4 border-primary">
              
              {/* Logo VOID inside Email */}
              <div className="flex items-center gap-2 text-left uppercase">
                <svg className="w-8 h-8 shrink-0" viewBox="0 0 160 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M10,25 L85,45 L45,75 Z" fill="#202020" stroke="#111" strokeWidth="1" />
                  <path d="M45,30 L110,35 L75,65 Z" fill="#00d2ff" opacity="0.95" />
                  <path d="M150,27 L85,73 L90,105 Z" fill="#00f0ff" />
                  <path d="M30,48 L55,75 L45,110 Z" fill="#00a3ff" />
                </svg>
                <div className="flex flex-col text-left leading-none">
                  <span className="text-base font-black tracking-tight text-white">VOID</span>
                  <span className="text-[7px] font-bold tracking-[0.16em] text-cyan-400">TECHNOLOGY STORE</span>
                </div>
              </div>

              <div className="text-right flex items-center gap-1.5 text-xs text-cyan-400 font-mono font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> Pedido Confirmado
              </div>
            </div>

            {/* Content Greeting */}
            <div className="p-6 sm:p-8 space-y-6">
              
              <div className="space-y-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">Obrigado pela sua compra!</h1>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">
                  Olá, <span className="font-bold text-slate-800">{currentUser?.name || "Cliente Estimado"}</span>. Gostaríamos de confirmar que recebemos as especificações do seu pedido e já estamos em processo de separação de mercadoria. Abaixo você encontra os detalhes do seu pedido e entrega.
                </p>
              </div>

              {/* Status block banner inside email */}
              <div className="p-4 bg-slate-100 rounded-lg border border-slate-200 flex items-start gap-3 text-xs leading-relaxed">
                <Truck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 uppercase tracking-wide text-[10px] font-mono">Previsão estimada de Entrega</h4>
                  <p className="text-slate-800 font-bold capitalize">{formattedDeliveryDate}</p>
                  <p className="text-slate-500 text-[11px]">Enviaremos um novo e-mail com o código de rastreamento assim que o pacote for recolhido pela transportadora parceira.</p>
                </div>
              </div>

              {/* Details sections Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-b border-slate-200 py-6 text-xs text-slate-600">
                
                {/* Delivery */}
                <div className="space-y-2">
                  <h4 className="font-bold tracking-wider text-[10px] uppercase font-mono text-slate-400">Endereço de Entrega</h4>
                  <div className="space-y-1 text-slate-700">
                    <p className="font-bold flex items-center gap-1.5 text-slate-800">
                      <User className="w-3.5 h-3.5 text-slate-500 shrink-0" /> {currentUser?.name || "Destinatário"}
                    </p>
                    <p className="flex items-start gap-1.5 leading-snug">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" /> 
                      <span className="font-medium">{currentUser?.address || "Rua dos Parceiros Digitais, 742 - São Paulo, SP"}</span>
                    </p>
                    {currentUser?.phone ? (
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" /> 
                        <span className="font-mono">{currentUser.phone}</span>
                      </p>
                    ) : (
                      <p className="flex items-center gap-1.5 text-slate-400 italic">
                        <Phone className="w-3.5 h-3.5 text-slate-300 shrink-0" /> Telefone não informado
                      </p>
                    )}
                  </div>
                </div>

                {/* Billing Summary */}
                <div className="space-y-2">
                  <h4 className="font-bold tracking-wider text-[10px] uppercase font-mono text-slate-400">Método de Pagamento</h4>
                  <div className="space-y-1 text-slate-700">
                    <p className="font-semibold flex items-center gap-1.5 text-slate-800">
                      <CreditCard className="w-3.5 h-3.5 text-slate-500 shrink-0" /> Transação do Cartão
                    </p>
                    <p className="text-[11px] text-slate-500">Operado de forma segura e criptografado pela Stripe Services.</p>
                    <p className="font-mono text-[11px] font-bold text-slate-800 mt-2">ID: {order.id}</p>
                    <p className="font-mono text-[11px] text-slate-500">Data: {order.date}</p>
                  </div>
                </div>

              </div>

              {/* Order Items Table layout matching professional receipts */}
              <div className="space-y-3">
                <h4 className="font-bold tracking-wider text-[10px] uppercase font-mono text-slate-400 flex items-center gap-1 pb-1">
                  <Package className="w-3.5 h-3.5" /> Detalhamento do Pedido
                </h4>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="p-3.5 flex items-center justify-between gap-4 bg-slate-50/50 text-xs">
                      <div className="flex items-center gap-2.5">
                        {it.image && (
                          <img 
                            src={it.image} 
                            alt={it.name} 
                            className="w-10 h-10 object-contain bg-white rounded border border-slate-200 p-1 shrink-0"
                          />
                        )}
                        <div>
                          <p className="font-bold text-slate-900 leading-tight">{it.name}</p>
                          <p className="text-slate-500 font-mono text-[11px] mt-0.5">Qtd: {it.quantity} • R${it.price.toFixed(2)} cada</p>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-slate-800 shrink-0">
                        ${(it.price * it.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals table inside clean layout */}
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200/80 space-y-2.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal da Compra</span>
                  <span className="font-mono font-bold text-slate-800">R${order.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Frete</span>
                  <span className="text-green-600 font-bold uppercase font-mono">GRÁTIS</span>
                </div>
                <div className="border-t border-slate-200 pt-2.5 flex justify-between text-slate-900 font-extrabold text-sm">
                  <span>TOTAL PAGO</span>
                  <span className="font-mono text-lg text-primary font-black">R${order.grandTotal.toFixed(2)}</span>
                </div>
              </div>

            </div>

            {/* Email Footer and terms */}
            <div className="bg-slate-100 text-slate-500 p-6 text-center text-[11px] border-t border-slate-200 space-y-3 leading-relaxed">
              <p className="font-mono text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                VOID Technology Store – Precision and Integrity
              </p>
              <p>
                Este é um e-mail de confirmação de transação oficial simulada. Em caso de dúvidas, de dificuldades com o hardware adquirido, ou suporte adicional de configuração, visite a nossa central online ou contate nossa equipe especializada em <span className="underline font-bold text-slate-600">suporte@voidstore.com</span>.
              </p>
              <div className="flex items-center justify-center gap-1.5 pt-2 text-slate-400 font-mono text-[9px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                <span>TECNOLOGIA COMPROVADA COM SEGURANÇA SSL</span>
              </div>
            </div>

          </div>

          {/* Quick info tip client bar */}
          <div className="mt-4 text-center text-slate-500 text-[11px] font-mono">
            E-mail enviado de forma segura para faturamento de conta cliente.
          </div>

        </div>

        {/* Modal Client Footer buttons */}
        <div className="bg-[#111111] p-4 border-t border-outline-variant/60 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex flex-col gap-1">
            <span className="text-outline text-[11px] font-mono flex items-center gap-1">
              <Inbox className="w-3.5 h-3.5 text-primary" /> Pré-visualização do email de confirmação.
            </span>
            {emailSent && <span className="text-[11px] font-mono text-green-400 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Email enviado!</span>}
            {emailError && <span className="text-[11px] font-mono text-red-400 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {emailError}</span>}
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            {!emailSent && currentUser?.email && (
              <button
                onClick={handleSendEmail}
                disabled={sending}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white font-bold font-mono text-xs rounded-lg active:scale-95 transition-all cursor-pointer uppercase tracking-wider"
              >
                {sending ? <><Loader className="w-3.5 h-3.5 animate-spin" /> Enviando...</> : <><Send className="w-3.5 h-3.5" /> Enviar Email</>}
              </button>
            )}
            <button 
              onClick={onClose}
              className="flex-1 sm:flex-none px-5 py-2 bg-primary text-on-primary font-bold font-mono text-xs rounded-lg hover:opacity-90 active:scale-97 transition-all cursor-pointer text-center uppercase tracking-wider"
            >
              Fechar
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
