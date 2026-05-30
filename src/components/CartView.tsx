import React, { useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2, Minus, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { useApp, parseAddress } from "../context";
import { supabase } from "../lib/supabase";

type PaymentMethod = "pix" | "stripe";

export const CartView: React.FC = () => {
  const { cart, removeFromCart, updateQuantity, setView, setCategoryFilter, currentUser, setIsProfileOpen } = useApp();
  const [checkingOut, setCheckingOut] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("stripe");
  const [pixData, setPixData] = useState<{ orderId: string; brCode: string; brCodeBase64: string; expiresAt?: string } | null>(null);
  const [pixSecondsLeft, setPixSecondsLeft] = useState(0);
  const [isPixModalOpen, setIsPixModalOpen] = useState(false);
  const pixStorageKey = currentUser?.id ? `pending_pix_${currentUser.id}` : "pending_pix_guest";

  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const estimatedShipping = subtotal > 500 ? 0 : 25;
  const finalTotal = subtotal + estimatedShipping;
  const isOrderLocked = Boolean(pixData?.orderId);

  useEffect(() => {
    if (!currentUser?.id) return;
    try {
      const raw = localStorage.getItem(pixStorageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as { orderId: string; brCode: string; brCodeBase64: string; expiresAt?: string };
      if (saved?.expiresAt && new Date(saved.expiresAt).getTime() <= Date.now()) {
        localStorage.removeItem(pixStorageKey);
        return;
      }
      if (saved?.orderId && saved?.brCode && saved?.brCodeBase64) {
        setPixData(saved);
        setPaymentMethod("pix");
      }
    } catch {
      localStorage.removeItem(pixStorageKey);
    }
  }, [currentUser?.id, pixStorageKey]);

  useEffect(() => {
    if (!pixData?.expiresAt) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((new Date(pixData.expiresAt!).getTime() - Date.now()) / 1000));
      setPixSecondsLeft(diff);
      if (diff <= 0) {
        setPixData(null);
        setIsPixModalOpen(false);
        localStorage.removeItem(pixStorageKey);
      }
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [pixData?.expiresAt, pixStorageKey]);

  useEffect(() => {
    if (!pixData?.orderId) return;
    const interval = setInterval(async () => {
      try {
        const { data: sessionData } = supabase
          ? await supabase.auth.getSession()
          : { data: { session: null as any } };
        const accessToken = sessionData?.session?.access_token;
        if (!accessToken) return;

        const res = await fetch(
          `/api/check-pix-charge?orderId=${encodeURIComponent(pixData.orderId)}&accessToken=${encodeURIComponent(accessToken)}`
        );
        if (!res.ok) return;
        const result = await res.json();
        const status = String(result?.status || "").toUpperCase();
        const paymentStatus = String(result?.payment_status || "").toLowerCase();

        if (status === "PAID" || paymentStatus === "paid") {
          clearInterval(interval);
          setIsPixModalOpen(false);
          localStorage.removeItem(pixStorageKey);
          setView("orders-history");
        } else if (status === "CANCELLED" || paymentStatus === "expired") {
          clearInterval(interval);
          setApiError("O QR Code Pix expirou. Gere um novo para continuar.");
          setPixData(null);
          setIsPixModalOpen(false);
          localStorage.removeItem(pixStorageKey);
        }
      } catch {
        // silencia erros de rede e tenta novamente no prÃ³ximo tick
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [pixData?.orderId, pixStorageKey, setView]);

  const validateCheckout = async () => {
    setValidationError(null);
    if (!currentUser) {
      setValidationError("Vocï¿½ precisa estar logado para fazer a compra.");
      return false;
    }
    const parsed = parseAddress(currentUser.address);
    if (!currentUser.phone || !parsed.cep || !parsed.rua || !parsed.numero) {
      setValidationError("Seus dados de entrega estï¿½o incompletos. Complete no perfil.");
      setIsProfileOpen(true);
      return false;
    }
    return true;
  };

  const handleStripeCheckout = async () => {
    const ok = await validateCheckout();
    if (!ok) return;
    setCheckingOut(true);
    setApiError(null);
    try {
      const { data: sessionData } = supabase ? await supabase.auth.getSession() : { data: { session: null as any } };
      const accessToken = sessionData?.session?.access_token;
      if (!accessToken) throw new Error("Sessï¿½o invï¿½lida. Faï¿½a login novamente.");
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken,
          items: cart.map((item) => ({ productId: item.product.id, quantity: item.quantity })),
          successUrl: `${window.location.origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${window.location.origin}/?payment=cancel`,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "Falha ao iniciar Stripe.");
      window.location.href = data.url;
    } catch (err: any) {
      setApiError(err?.message || "Erro no checkout Stripe.");
      setCheckingOut(false);
    }
  };

  const handlePixCheckout = async () => {
    const ok = await validateCheckout();
    if (!ok) return;
    if (pixData?.orderId) {
      setApiError("Você já tem um Pix pendente. Finalize o pagamento ou aguarde a expiração.");
      setIsPixModalOpen(true);
      return;
    }
    setCheckingOut(true);
    setApiError(null);
    try {
      const { data: sessionData } = supabase ? await supabase.auth.getSession() : { data: { session: null as any } };
      const accessToken = sessionData?.session?.access_token;
      if (!accessToken) throw new Error("Sessï¿½o invï¿½lida. Faï¿½a login novamente.");
      const response = await fetch("/api/create-pix-charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken, items: cart.map((item) => ({ productId: item.product.id, quantity: item.quantity })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Falha ao gerar cobranï¿½a Pix.");
      const nextPixData = { orderId: data.orderId, brCode: data.brCode, brCodeBase64: data.brCodeBase64, expiresAt: data.expiresAt };
      setPixData(nextPixData);
      setIsPixModalOpen(true);
      localStorage.setItem(pixStorageKey, JSON.stringify(nextPixData));
    } catch (err: any) {
      setApiError(err?.message || "Erro ao gerar Pix.");
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl bg-background px-4 py-10 text-on-surface md:px-8">
      <button onClick={() => setView("home")} className="mb-8 inline-flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1 text-xs font-mono text-on-surface-variant hover:border-primary hover:text-primary">
        <ArrowLeft className="h-3.5 w-3.5" /> VOLTAR AO ECOSSISTEMA
      </button>

      <h1 className="mb-8 text-3xl font-extrabold tracking-tight">RESUMO DO PEDIDO</h1>

      {cart.length === 0 ? (
        <div className="rounded-lg border border-outline-variant bg-surface-container p-16 text-center">
          <Trash2 className="mx-auto h-12 w-12 text-outline" />
          <h2 className="mt-3 text-xl font-bold">Seu carrinho estï¿½ vazio</h2>
          <button onClick={() => { setCategoryFilter(null); setView("catalog"); }} className="mt-5 rounded-lg bg-primary px-6 py-3 text-xs font-bold uppercase tracking-wider text-on-primary">VER CATï¿½LOGO</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {cart.map((item) => (
              <div key={item.product.id} className="flex flex-col gap-5 rounded-lg border border-outline-variant bg-surface-container p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container p-1"><img alt={item.product.name} className="max-h-full max-w-full object-contain" src={item.product.image} /></div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">{item.product.category}</p>
                    <h3 className="text-sm font-bold">{item.product.name}</h3>
                    <p className="text-xs text-on-surface-variant">R${item.product.price.toFixed(2).replace(".", ",")} por unidade</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button disabled={isOrderLocked} onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="rounded border border-outline-variant bg-surface-container-high p-1.5 disabled:cursor-not-allowed disabled:opacity-50"><Minus className="h-3.5 w-3.5" /></button>
                  <span className="w-6 text-center font-mono text-sm font-bold">{item.quantity}</span>
                  <button disabled={isOrderLocked} onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="rounded border border-outline-variant bg-surface-container-high p-1.5 disabled:cursor-not-allowed disabled:opacity-50"><Plus className="h-3.5 w-3.5" /></button>
                  <span className="ml-2 font-mono text-sm font-bold text-primary">R${(item.product.price * item.quantity).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  <button disabled={isOrderLocked} onClick={() => removeFromCart(item.product.id)} className="rounded-lg p-2 text-on-surface-variant hover:text-error disabled:cursor-not-allowed disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            <div className="rounded-lg border border-outline-variant bg-surface-container-low p-6">
              <h3 className="mb-4 border-b border-outline-variant/40 pb-2 text-xs font-mono uppercase text-on-surface-variant">Termos de pagamento</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between"><span className="text-on-surface-variant">Subtotal</span><span className="font-mono">R${subtotal.toFixed(2).replace(".", ",")}</span></div>
                <div className="flex items-center justify-between"><span className="text-on-surface-variant">Envio</span><span className="font-mono">{estimatedShipping === 0 ? <span className="font-bold text-primary">GRï¿½TIS</span> : `R$${estimatedShipping.toFixed(2).replace(".", ",")}`}</span></div>
                <div className="my-3 border-t border-outline-variant/60" />
                <div className="flex items-center justify-between"><span className="text-sm font-bold uppercase">Despesa final</span><span className="font-mono text-lg font-extrabold text-primary">R${finalTotal.toFixed(2).replace(".", ",")}</span></div>
              </div>

              <div className="mt-5 space-y-2">
                <p className="text-xs font-mono font-bold uppercase text-on-surface-variant">Mï¿½todo de pagamento</p>
                <button disabled={isOrderLocked} onClick={() => setPaymentMethod("pix")} className={`w-full rounded-lg border px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50 ${paymentMethod === "pix" ? "border-primary bg-primary/10 text-primary" : "border-outline-variant bg-surface text-on-surface"}`}>Pagar com Pix</button>
                <button disabled={isOrderLocked} onClick={() => setPaymentMethod("stripe")} className={`w-full rounded-lg border px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50 ${paymentMethod === "stripe" ? "border-primary bg-primary/10 text-primary" : "border-outline-variant bg-surface text-on-surface"}`}>Pagar com Cartï¿½o (Stripe)</button>
              </div>

              {paymentMethod === "pix" && !pixData ? <p className="mt-3 rounded-lg border border-outline-variant bg-surface p-3 text-xs text-on-surface-variant">QR Code serï¿½ gerado ao confirmar o pagamento Pix.</p> : null}
              {paymentMethod === "pix" && pixData ? (
                <div className="mt-3 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-primary">
                  Aguardando pagamento Pix do pedido {pixData.orderId.slice(0, 8)}...
                </div>
              ) : null}
              {isOrderLocked ? (
                <div className="mt-3 rounded-lg border border-outline-variant bg-surface px-3 py-2 text-xs text-on-surface-variant">
                  Pedido bloqueado até confirmação ou cancelamento do pagamento.
                </div>
              ) : null}

              {paymentMethod === "pix" && pixData && !isPixModalOpen ? (
                <button
                  type="button"
                  onClick={() => setIsPixModalOpen(true)}
                  className="mt-3 w-full rounded-lg border border-primary bg-primary/10 px-3 py-2 text-xs font-bold text-primary"
                >
                  Voltar para QR Code Pix
                </button>
              ) : null}

              {validationError ? <div className="mt-4 flex items-start gap-2 rounded-lg border border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning)]/10 p-3 text-xs text-[color:var(--color-warning)]"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{validationError}</div> : null}
              {apiError ? <div className="mt-4 rounded-lg border border-[color:var(--color-danger)]/30 bg-[color:var(--color-danger)]/10 p-3 text-xs text-[color:var(--color-danger)]">{apiError}</div> : null}

              <button onClick={paymentMethod === "pix" ? handlePixCheckout : handleStripeCheckout} disabled={checkingOut || isOrderLocked} className="mt-5 w-full rounded-lg bg-primary py-3.5 text-center text-xs font-bold uppercase tracking-wider text-on-primary disabled:opacity-70">
                {checkingOut ? <><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Processando...</> : paymentMethod === "pix" ? "Pagar com Pix" : "Finalizar compra no Stripe"}
              </button>

              <button type="button" onClick={() => setView("catalog")} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container py-2.5 text-xs font-mono font-bold uppercase text-on-surface hover:border-primary">Continuar comprando</button>

              <div className="mt-4 flex items-center gap-2 rounded-lg border border-outline-variant bg-surface p-3 text-[11px] text-on-surface-variant"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><span>Protocolo de checkout encriptado com chaves SSL.</span></div>
            </div>

            {paymentMethod === "pix" && pixData && isPixModalOpen ? (
              <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
                <button
                  type="button"
                  aria-label="Fechar Pix"
                  className="absolute inset-0 bg-black/70 backdrop-blur-[1px]"
                  onClick={() => setIsPixModalOpen(false)}
                />
                <div className="relative w-full max-w-md rounded-2xl border border-outline-variant bg-surface p-5 shadow-2xl">
                  <h4 className="mb-3 text-center text-sm font-bold">Pagamento Pix</h4>
                  <img src={pixData.brCodeBase64} alt="QR Code Pix" className="mx-auto mb-3 h-56 w-56 rounded border border-outline-variant bg-white p-2" />
                  <textarea readOnly value={pixData.brCode} className="h-24 w-full rounded border border-outline-variant bg-surface-container px-3 py-2 text-xs" />
                  <button onClick={() => navigator.clipboard.writeText(pixData.brCode)} className="mt-2 w-full rounded-lg border border-primary px-3 py-2 text-xs font-bold text-primary">Copiar código</button>
                  {pixSecondsLeft > 0 ? <p className="mt-2 text-center text-xs text-on-surface-variant">Expira em {Math.floor(pixSecondsLeft / 60)}:{String(pixSecondsLeft % 60).padStart(2, "0")}</p> : null}
                  <button onClick={() => setIsPixModalOpen(false)} className="mt-3 w-full rounded-lg bg-primary px-3 py-2 text-xs font-bold text-on-primary">Fechar</button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};

