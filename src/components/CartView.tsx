import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2, Minus, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { useApp, parseAddress } from "../context";
import { getAccessTokenWithRetry } from "../lib/supabase";

type PaymentMethod = "stripe" | "pix";

export const CartView: React.FC = () => {
  const { cart, removeFromCart, updateQuantity, setView, setCategoryFilter, currentUser, updateProfile, clearCart, reloadOrders } = useApp();
  const [checkingOut, setCheckingOut] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("stripe");
  const [pixModalOpen, setPixModalOpen] = useState(false);
  const [pixData, setPixData] = useState<{ orderId: string; brCode: string; brCodeBase64: string; expiresAt: string } | null>(null);
  const [pixLifecycle, setPixLifecycle] = useState<"idle" | "pending" | "paid" | "cancelled">("idle");
  const [pixPolling, setPixPolling] = useState(false);
  const [pixCopied, setPixCopied] = useState(false);
  const [pixStatusMessage, setPixStatusMessage] = useState<string | null>(null);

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

  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const estimatedShipping = subtotal > 500 ? 0 : 25;
  const finalTotal = subtotal + estimatedShipping;
  const pixLocked = pixLifecycle === "pending" && !!pixData;

  const hasCompleteProfile = useMemo(() => {
    if (!currentUser) return false;
    const parsed = parseAddress(currentUser.address);
    return Boolean(currentUser.name && currentUser.email && currentUser.phone && parsed.cep && parsed.rua && parsed.numero);
  }, [currentUser]);

  async function getValidSession(maxWaitMs = 4000): Promise<string | null> {
    return getAccessTokenWithRetry(maxWaitMs);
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
          successUrl: `${window.location.origin}/checkout/sucesso?session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${window.location.origin}/checkout/cancelado`,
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
    setCheckingOut(true);
    setApiError(null);
    setPixStatusMessage(null);

    try {
      const accessToken = await getValidSession();
      if (!accessToken) throw new Error("Sessão inválida. Faça login novamente.");
      const response = await fetch("/api/create-pix-charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken,
          items: cart.map((item) => ({ productId: item.product.id, quantity: item.quantity })),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.orderId || !data?.brCode || !data?.brCodeBase64) {
        throw new Error(data?.error || "Falha ao gerar cobrança PIX.");
      }

      setPixData({
        orderId: String(data.orderId),
        brCode: String(data.brCode),
        brCodeBase64: String(data.brCodeBase64),
        expiresAt: String(data.expiresAt || ""),
      });
      setPixLifecycle("pending");
      setPixCopied(false);
      setPixModalOpen(true);
    } catch (err: any) {
      setApiError(err?.message || "Erro no checkout PIX.");
    } finally {
      setCheckingOut(false);
    }
  };

  const handleCheckout = async () => {
    if (pixLocked && pixData) {
      setPixModalOpen(true);
      return;
    }

    if (paymentMethod === "pix") {
      await handlePixCheckout();
      return;
    }
    await handleStripeCheckout();
  };

  const copyPixCode = async () => {
    if (!pixData?.brCode) return;
    try {
      await navigator.clipboard.writeText(pixData.brCode);
      setPixCopied(true);
      setTimeout(() => setPixCopied(false), 1800);
    } catch {
      setApiError("Não foi possível copiar o código PIX.");
    }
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
        await handleCheckout();
      }, 380);
    } catch {
      setValidationError("Não foi possível salvar seus dados. Tente novamente.");
    }
  };

  useEffect(() => {
    if (!pixData?.orderId || pixLifecycle !== "pending" || pixPolling) return;

    let canceled = false;
    setPixPolling(true);

    const poll = async () => {
      try {
        if (pixData.expiresAt) {
          const expiresAtMs = new Date(pixData.expiresAt).getTime();
          if (Number.isFinite(expiresAtMs) && Date.now() >= expiresAtMs) {
            setPixStatusMessage("Cobrança PIX expirada.");
            setPixLifecycle("cancelled");
            setPixData(null);
            setPixModalOpen(false);
            setPixPolling(false);
            return;
          }
        }

        const accessToken = await getValidSession();
        if (!accessToken || canceled) return;

        const response = await fetch("/api/check-pix-charge", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ orderId: pixData.orderId }),
        });
        const data = await response.json().catch(() => ({}));
        if (canceled) return;

        const status = String(data?.status || "").toUpperCase();
        if (status === "PAID") {
          setPixStatusMessage("Pagamento confirmado. Finalizando pedido...");
          setPixLifecycle("paid");
          setPixModalOpen(false);
          setPixData(null);
          clearCart();
          await reloadOrders();
          setView("orders-history");
          setPixPolling(false);
          return;
        }
        if (status === "CANCELLED" || status === "REFUNDED") {
          setPixStatusMessage("Cobrança PIX cancelada/expirada.");
          setPixLifecycle("cancelled");
          setPixData(null);
          setPixModalOpen(false);
          setPixPolling(false);
          return;
        }
      } catch {
        if (!canceled) setPixStatusMessage("Falha ao verificar status do PIX. Tentando novamente...");
      }
      if (!canceled) setTimeout(poll, 3000);
    };

    void poll();

    return () => {
      canceled = true;
      setPixPolling(false);
    };
  }, [pixData, pixLifecycle, pixPolling, clearCart, reloadOrders, setView]);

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
                  <button disabled={pixLocked} onClick={() => updateQuantity(item.product.id, item.quantity - 1)} className="rounded border border-outline-variant bg-surface-container-high p-1.5 disabled:opacity-50"><Minus className="h-3.5 w-3.5" /></button>
                  <span className="w-6 text-center font-mono text-sm font-bold">{item.quantity}</span>
                  <button disabled={pixLocked} onClick={() => updateQuantity(item.product.id, item.quantity + 1)} className="rounded border border-outline-variant bg-surface-container-high p-1.5 disabled:opacity-50"><Plus className="h-3.5 w-3.5" /></button>
                  <span className="ml-2 font-mono text-sm font-bold text-primary">R${(item.product.price * item.quantity).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  <button disabled={pixLocked} onClick={() => removeFromCart(item.product.id)} className="rounded-lg p-2 text-on-surface-variant hover:text-error disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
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

              <div className="mt-5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={pixLocked}
                  onClick={() => setPaymentMethod("stripe")}
                  className={`rounded-lg border px-3 py-2 text-xs font-mono font-bold disabled:opacity-50 ${paymentMethod === "stripe" ? "border-primary bg-primary/10 text-primary" : "border-outline-variant text-on-surface-variant"}`}
                >
                  Cartão
                </button>
                <button
                  type="button"
                  disabled={pixLocked}
                  onClick={() => setPaymentMethod("pix")}
                  className={`rounded-lg border px-3 py-2 text-xs font-mono font-bold disabled:opacity-50 ${paymentMethod === "pix" ? "border-primary bg-primary/10 text-primary" : "border-outline-variant text-on-surface-variant"}`}
                >
                  PIX
                </button>
              </div>

              <div className="mt-3 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-mono font-bold text-primary">
                {paymentMethod === "pix" ? "Pagamento com PIX (Mercado Pago)" : "Pagamento com cartão"}
              </div>

              <button onClick={handleCheckout} disabled={checkingOut} className="mt-5 w-full rounded-lg bg-primary py-3.5 text-center text-xs font-bold uppercase tracking-wider text-on-primary disabled:opacity-60">
                {checkingOut ? "Processando..." : pixLocked ? "Voltar para PIX" : "Continuar compra"}
              </button>

              {validationError ? <div className="mt-4 flex items-start gap-2 rounded-lg border border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning)]/10 p-3 text-xs text-[color:var(--color-warning)]"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{validationError}</div> : null}
              {apiError ? <div className="mt-4 rounded-lg border border-[color:var(--color-danger)]/30 bg-[color:var(--color-danger)]/10 p-3 text-xs text-[color:var(--color-danger)]">{apiError}</div> : null}

              <button type="button" onClick={() => setView("catalog")} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container py-2.5 text-xs font-mono font-bold uppercase text-on-surface hover:border-primary">Continuar comprando</button>

              <div className="mt-4 flex items-center gap-2 rounded-lg border border-outline-variant bg-surface p-3 text-[11px] text-on-surface-variant"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><span>Protocolo de checkout encriptado com chaves SSL.</span></div>
              {pixStatusMessage ? <div className="mt-3 rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-primary">{pixStatusMessage}</div> : null}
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

            {pixModalOpen && pixData ? (
              <div className="fixed inset-0 z-[140] flex items-end justify-center p-0 sm:items-center sm:p-4">
                <button type="button" aria-label="Fechar PIX" className="absolute inset-0 bg-black/70 backdrop-blur-[1px]" onClick={() => setPixModalOpen(false)} />
                <div className="relative w-full max-w-md rounded-t-2xl border border-outline-variant bg-surface p-4 shadow-2xl sm:rounded-2xl sm:p-6">
                  <button onClick={() => setPixModalOpen(false)} className="absolute right-3 top-3 rounded-md border border-outline-variant p-1.5 text-on-surface-variant hover:text-on-surface"><X className="h-4 w-4" /></button>
                  <h4 className="mb-3 text-sm font-bold uppercase tracking-wider">Pague com PIX</h4>
                  <p className="mb-4 text-xs text-on-surface-variant">Escaneie o QR Code no app do banco ou copie o código.</p>
                  <img src={pixData.brCodeBase64} alt="QR Code PIX" className="mx-auto h-56 w-56 rounded-lg border border-outline-variant bg-white p-2" />
                  <div className="mt-4 rounded-lg border border-outline-variant bg-surface-container p-3">
                    <p className="mb-2 text-[11px] font-mono text-on-surface-variant">PIX copia e cola</p>
                    <textarea readOnly value={pixData.brCode} className="h-24 w-full resize-none rounded border border-outline-variant bg-surface px-2 py-1 text-[11px] font-mono" />
                    <button onClick={copyPixCode} className="mt-2 w-full rounded-lg bg-primary py-2 text-xs font-bold uppercase tracking-wider text-on-primary">
                      {pixCopied ? "Copiado" : "Copiar codigo PIX"}
                    </button>
                  </div>
                  <p className="mt-3 text-[11px] text-on-surface-variant">Pedido: {pixData.orderId}</p>
                  {pixData.expiresAt ? <p className="text-[11px] text-on-surface-variant">Expira em: {new Date(pixData.expiresAt).toLocaleString("pt-BR")}</p> : null}
                  <p className="mt-2 text-[11px] text-primary">{pixPolling ? "Aguardando confirmacao do pagamento..." : "Status do PIX indisponivel no momento."}</p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
