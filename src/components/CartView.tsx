import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2, Minus, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { useApp, parseAddress } from "../context";
import { supabase } from "../lib/supabase";

type PaymentMethod = "pix" | "stripe";

export const CartView: React.FC = () => {
  const { cart, removeFromCart, updateQuantity, setView, setCategoryFilter, currentUser, updateProfile } = useApp();
  const [checkingOut, setCheckingOut] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("stripe");
  const [pixData, setPixData] = useState<{ orderId: string; brCode: string; brCodeBase64: string; expiresAt?: string } | null>(null);
  const [pixSecondsLeft, setPixSecondsLeft] = useState(0);
  const [isPixModalOpen, setIsPixModalOpen] = useState(false);

  const [isCheckoutInfoModalOpen, setIsCheckoutInfoModalOpen] = useState(false);
  const [checkoutProfileReady, setCheckoutProfileReady] = useState(false);
  const [checkoutSavedFeedback, setCheckoutSavedFeedback] = useState<string | null>(null);
  const [checkoutForm, setCheckoutForm] = useState({
    name: "",
    email: "",
    phone: "",
    cep: "",
    rua: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    uf: "",
  });
  const [loadingCep, setLoadingCep] = useState(false);

  const pixStorageKey = currentUser?.id ? `pending_pix_${currentUser.id}` : "pending_pix_guest";

  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const estimatedShipping = subtotal > 500 ? 0 : 25;
  const finalTotal = subtotal + estimatedShipping;
  const isOrderLocked = Boolean(pixData?.orderId);

  const hasCompleteProfile = useMemo(() => {
    if (!currentUser) return false;
    const parsed = parseAddress(currentUser.address);
    return Boolean(currentUser.name && currentUser.email && currentUser.phone && parsed.cep && parsed.rua && parsed.numero);
  }, [currentUser]);

  async function getValidSession(maxWaitMs = 4000): Promise<string | null> {
    if (!supabase) return null;
    const start = Date.now();
    while (Date.now() - start < maxWaitMs) {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.access_token) return data.session.access_token;
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
    return null;
  }

  useEffect(() => {
    if (!currentUser) {
      setCheckoutProfileReady(false);
      return;
    }
    const parsed = parseAddress(currentUser.address);
    setCheckoutForm({
      name: currentUser.name || "",
      email: currentUser.email || "",
      phone: currentUser.phone || "",
      cep: parsed.cep || "",
      rua: parsed.rua || "",
      numero: parsed.numero || "",
      complemento: parsed.complemento || "",
      bairro: parsed.bairro || "",
      cidade: parsed.cidade || "",
      uf: parsed.uf || "",
    });
    setCheckoutProfileReady(hasCompleteProfile);
  }, [currentUser, hasCompleteProfile]);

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
        const accessToken = await getValidSession();
        if (!accessToken) return;

        const res = await fetch("/api/check-pix-charge", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ orderId: pixData.orderId }),
        });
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
        // retry
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [pixData?.orderId, pixStorageKey, setView]);

  const formatCep = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  };

  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  };

  const handleCepLookup = async (input: string) => {
    const masked = formatCep(input);
    setCheckoutForm((p) => ({ ...p, cep: masked }));
    const digits = masked.replace(/\D/g, "");
    if (digits.length !== 8) return;

    setLoadingCep(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await response.json();
      if (!data?.erro) {
        setCheckoutForm((p) => ({
          ...p,
          rua: data.logradouro || p.rua,
          bairro: data.bairro || p.bairro,
          cidade: data.localidade || p.cidade,
          uf: (data.uf || p.uf || "").toUpperCase().slice(0, 2),
        }));
      }
    } catch {
      // fallback manual
    } finally {
      setLoadingCep(false);
    }
  };

  const validateCheckout = async () => {
    setValidationError(null);
    if (!currentUser) {
      setValidationError("Você precisa estar logado para fazer a compra.");
      return false;
    }
    if (!checkoutProfileReady) {
      setValidationError("Complete seus dados de entrega para continuar.");
      setIsCheckoutInfoModalOpen(true);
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
      const accessToken = await getValidSession();
      if (!accessToken) throw new Error("Sessão inválida. Faça login novamente.");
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
      const accessToken = await getValidSession();
      if (!accessToken) throw new Error("Sessão inválida. Faça login novamente.");
      const response = await fetch("/api/create-pix-charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accessToken, items: cart.map((item) => ({ productId: item.product.id, quantity: item.quantity })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Falha ao gerar cobrança Pix.");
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

  const handleContinuePurchase = async () => {
    if (!checkoutProfileReady) {
      setIsCheckoutInfoModalOpen(true);
      return;
    }
    if (paymentMethod === "pix") {
      await handlePixCheckout();
      return;
    }
    await handleStripeCheckout();
  };

  const saveCheckoutInfoAndProceed = async () => {
    if (!currentUser) return;
    const required = [checkoutForm.name, checkoutForm.email, checkoutForm.phone, checkoutForm.cep, checkoutForm.rua, checkoutForm.numero];
    if (required.some((f) => !String(f).trim())) {
      setValidationError("Preencha nome, e-mail, telefone, CEP, rua e número.");
      return;
    }

    try {
      const serializedAddress = JSON.stringify({
        cep: checkoutForm.cep.trim(),
        rua: checkoutForm.rua.trim(),
        numero: checkoutForm.numero.trim(),
        complemento: checkoutForm.complemento.trim(),
        bairro: checkoutForm.bairro.trim(),
        cidade: checkoutForm.cidade.trim(),
        uf: checkoutForm.uf.trim().toUpperCase(),
      });
      await updateProfile(checkoutForm.name.trim(), checkoutForm.email.trim(), checkoutForm.phone.trim(), serializedAddress);
      setCheckoutProfileReady(true);
      setValidationError(null);
      setCheckoutSavedFeedback("Informações salvas.");

      setTimeout(async () => {
        setIsCheckoutInfoModalOpen(false);
        setCheckoutSavedFeedback(null);
        if (paymentMethod === "pix") {
          await handlePixCheckout();
          return;
        }
        await handleStripeCheckout();
      }, 380);
    } catch {
      setValidationError("Não foi possível salvar seus dados. Tente novamente.");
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
          <h2 className="mt-3 text-xl font-bold">Seu carrinho está vazio</h2>
          <button onClick={() => { setCategoryFilter(null); setView("catalog"); }} className="mt-5 rounded-lg bg-primary px-6 py-3 text-xs font-bold uppercase tracking-wider text-on-primary">VER CATÁLOGO</button>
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
              <h3 className="mb-4 border-b border-outline-variant/40 pb-2 text-xs font-mono uppercase text-on-surface-variant">Resumo de pagamento</h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between"><span className="text-on-surface-variant">Subtotal</span><span className="font-mono">R${subtotal.toFixed(2).replace(".", ",")}</span></div>
                <div className="flex items-center justify-between"><span className="text-on-surface-variant">Envio</span><span className="font-mono">{estimatedShipping === 0 ? <span className="font-bold text-primary">GRÁTIS</span> : `R$${estimatedShipping.toFixed(2).replace(".", ",")}`}</span></div>
                <div className="my-3 border-t border-outline-variant/60" />
                <div className="flex items-center justify-between"><span className="text-sm font-bold uppercase">Despesa final</span><span className="font-mono text-lg font-extrabold text-primary">R${finalTotal.toFixed(2).replace(".", ",")}</span></div>
              </div>

              <div className="mt-5 space-y-2">
                <p className="text-xs font-mono font-bold uppercase text-on-surface-variant">Método de pagamento</p>
                <button disabled={isOrderLocked} onClick={() => setPaymentMethod("pix")} className={`w-full rounded-lg border px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50 ${paymentMethod === "pix" ? "border-primary bg-primary/10 text-primary" : "border-outline-variant bg-surface text-on-surface"}`}>Pagar com Pix</button>
                <button disabled={isOrderLocked} onClick={() => setPaymentMethod("stripe")} className={`w-full rounded-lg border px-3 py-2 text-left text-sm disabled:cursor-not-allowed disabled:opacity-50 ${paymentMethod === "stripe" ? "border-primary bg-primary/10 text-primary" : "border-outline-variant bg-surface text-on-surface"}`}>Pagar com Cartão (Stripe)</button>
              </div>

              <button onClick={handleContinuePurchase} className="mt-5 w-full rounded-lg bg-primary py-3.5 text-center text-xs font-bold uppercase tracking-wider text-on-primary">
                Continuar compra
              </button>

              {validationError ? <div className="mt-4 flex items-start gap-2 rounded-lg border border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning)]/10 p-3 text-xs text-[color:var(--color-warning)]"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{validationError}</div> : null}
              {apiError ? <div className="mt-4 rounded-lg border border-[color:var(--color-danger)]/30 bg-[color:var(--color-danger)]/10 p-3 text-xs text-[color:var(--color-danger)]">{apiError}</div> : null}

              <button type="button" onClick={() => setView("catalog")} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container py-2.5 text-xs font-mono font-bold uppercase text-on-surface hover:border-primary">Continuar comprando</button>

              <div className="mt-4 flex items-center gap-2 rounded-lg border border-outline-variant bg-surface p-3 text-[11px] text-on-surface-variant"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><span>Protocolo de checkout encriptado com chaves SSL.</span></div>
            </div>

            {isCheckoutInfoModalOpen ? (
              <div className="fixed inset-0 z-[130] flex items-end justify-center p-0 sm:items-center sm:p-4">
                <button type="button" aria-label="Fechar cadastro" className="absolute inset-0 bg-black/70 backdrop-blur-[1px]" onClick={() => setIsCheckoutInfoModalOpen(false)} />
                <div className="relative w-full max-w-2xl rounded-t-2xl border border-outline-variant bg-surface p-4 shadow-2xl sm:rounded-2xl sm:p-6">
                  <button onClick={() => setIsCheckoutInfoModalOpen(false)} className="absolute right-3 top-3 rounded-md border border-outline-variant p-1.5 text-on-surface-variant hover:text-on-surface"><X className="h-4 w-4" /></button>
                  <h4 className="mb-4 text-sm font-bold uppercase tracking-wider">Cadastre as informações</h4>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 transition-all duration-200">
                    <input value={checkoutForm.name} onChange={(e) => setCheckoutForm((p) => ({ ...p, name: e.target.value }))} placeholder="Nome completo *" className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm sm:col-span-2" />
                    <input value={checkoutForm.email} onChange={(e) => setCheckoutForm((p) => ({ ...p, email: e.target.value }))} placeholder="E-mail *" className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm sm:col-span-2" />
                    <input value={checkoutForm.phone} onChange={(e) => setCheckoutForm((p) => ({ ...p, phone: formatPhone(e.target.value) }))} placeholder="Telefone *" className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm sm:col-span-2" />
                    <div className="relative">
                      <input value={checkoutForm.cep} onChange={(e) => { void handleCepLookup(e.target.value); }} placeholder="CEP *" className="w-full rounded-lg border border-outline-variant bg-surface-container px-3 py-2 pr-9 text-sm" />
                      {loadingCep ? <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-primary" /> : null}
                    </div>
                    <input value={checkoutForm.uf} onChange={(e) => setCheckoutForm((p) => ({ ...p, uf: e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 2) }))} placeholder="UF" className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm" />
                    <input value={checkoutForm.rua} onChange={(e) => setCheckoutForm((p) => ({ ...p, rua: e.target.value }))} placeholder="Rua *" className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm sm:col-span-2" />
                    <input value={checkoutForm.numero} onChange={(e) => setCheckoutForm((p) => ({ ...p, numero: e.target.value }))} placeholder="Número *" className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm" />
                    <input value={checkoutForm.complemento} onChange={(e) => setCheckoutForm((p) => ({ ...p, complemento: e.target.value }))} placeholder="Complemento" className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm" />
                    <input value={checkoutForm.bairro} onChange={(e) => setCheckoutForm((p) => ({ ...p, bairro: e.target.value }))} placeholder="Bairro" className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm" />
                    <input value={checkoutForm.cidade} onChange={(e) => setCheckoutForm((p) => ({ ...p, cidade: e.target.value }))} placeholder="Cidade" className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm" />
                    <button onClick={saveCheckoutInfoAndProceed} className="mt-2 rounded-lg bg-primary px-4 py-3 text-xs font-bold uppercase tracking-wider text-on-primary sm:col-span-2">Concluir</button>
                    {checkoutSavedFeedback ? <div className="sm:col-span-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">{checkoutSavedFeedback}</div> : null}
                  </div>
                </div>
              </div>
            ) : null}

            {paymentMethod === "pix" && pixData && isPixModalOpen ? (
              <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
                <button type="button" aria-label="Fechar Pix" className="absolute inset-0 bg-black/70 backdrop-blur-[1px]" onClick={() => setIsPixModalOpen(false)} />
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
