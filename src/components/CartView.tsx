import React, { useState } from "react";
import { useApp, parseAddress } from "../context";
import { Trash2, Plus, Minus, Tag, ShieldCheck, Ticket, Gift, ArrowLeft, Loader2, AlertCircle } from "lucide-react";
import { supabase } from "../lib/supabase";

export const CartView: React.FC = () => {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    setView,
    setCategoryFilter,
    currentUser,
    setIsProfileOpen,
    setShowCheckoutModal
  } = useApp();

  const [promoInput, setPromoInput] = useState("");
  const [activePromo, setActivePromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Stripe integration loading state
  const [checkingOut, setCheckingOut] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const stockLimit = (stock: unknown) => {
    const parsed = Number(stock);
    if (Number.isFinite(parsed) && parsed >= 0) return Math.floor(parsed);
    return Number.POSITIVE_INFINITY;
  };

  // Subtotal calculations
  const subtotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);

  // Apply dynamic promo calculations
  const PROMO_CODES: Record<string, number> = {
    "ELECTRO": 100, // $100 de desconto
    "PRO10": 10,    // 10% de desconto
    "WELCOME2026": 200 // $200 de desconto
  };

  const baseDiscount = activePromo ? (PROMO_CODES[activePromo] || 0) : 0;
  const discountAmt = activePromo === "PRO10" ? (subtotal * 0.1) : baseDiscount;

  const estimatedShipping = subtotal > 500 ? 0 : 25.00; // Frete grátis para compras > R$500
  const finalTotal = Math.max(0, subtotal - discountAmt + estimatedShipping);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = promoInput.trim().toUpperCase();
    if (PROMO_CODES[cleanCode] !== undefined) {
      setActivePromo(cleanCode);
      setPromoError(null);
      setPromoInput("");
    } else {
      setPromoError("Código promocional inválido.");
      setActivePromo(null);
    }
  };

  const handleRemovePromo = () => {
    setActivePromo(null);
    setPromoError(null);
  };

  // Stripe Checkout Action handler
  const handleStripeCheckout = async () => {
    setValidationError(null);

    if (!currentUser) {
      setValidationError("Você precisa estar logado para fazer a compra. Faça login ou cadastre-se.");
      return;
    }

    const parsed = parseAddress(currentUser.address);
    if (!currentUser.phone || !parsed.cep || !parsed.rua || !parsed.numero) {
      setValidationError("Seus dados de entrega estão incompletos. Abra seu perfil para completar as informações necessárias.");
      setIsProfileOpen(true);
      return;
    }

    setCheckingOut(true);
    setApiError(null);
    let redirected = false;

    const successUrl = `${window.location.origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${window.location.origin}/?payment=cancel`;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 20000);
      const { data: sessionData } = supabase ? await supabase.auth.getSession() : { data: { session: null as any } };
      const accessToken = sessionData?.session?.access_token;
      if (!accessToken) {
        clearTimeout(timeoutId);
        throw new Error("Sessao do Supabase nao encontrada. Faca login novamente.");
      }

      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        signal: controller.signal,
        body: JSON.stringify({
          accessToken,
          items: cart.map(item => ({
            productId: item.product.id,
            quantity: item.quantity
          })),
          successUrl,
          cancelUrl
        })
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Falha na comunicação com o Stripe Checkout.");
      }

      const data = await response.json();

      // Redirect dynamically either to Stripe real checkout page or simulated portal url
      if (data.url) {
        redirected = true;
        window.location.href = data.url;
      } else {
        throw new Error("Sessão Stripe retornou nula ou inválida.");
      }
    } catch (err: any) {
      console.error("Cart Checkout Error:", err);
      setApiError(err.message || "Não foi possível iniciar o Stripe Checkout. Por favor, tente novamente mais tarde.");
      if (!redirected) setCheckingOut(false);
    }
  };

  return (
    <div className="bg-background text-on-surface select-none py-10 max-w-7xl mx-auto px-4 md:px-8 leading-relaxed">

      <div className="flex items-center gap-2 mb-8">
        <button
          onClick={() => setView("home")}
          className="p-1 px-3 hover:bg-surface-container-high rounded-lg text-outline hover:text-primary border border-outline-variant font-mono text-xs flex items-center gap-1 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> VOLTAR AO ECOSSISTEMA
        </button>
      </div>

      <h1 className="font-display-lg text-3xl font-extrabold tracking-tight mb-8">RESUMO DO PEDIDO</h1>

      {cart.length === 0 ? (
        <div className="bg-surface-container border border-outline-variant rounded-lg p-16 text-center space-y-4">
          <Trash2 className="w-12 h-12 text-outline mx-auto stroke-1" />
          <h2 className="text-xl font-bold">Seu carrinho de compras está vazio</h2>
          <p className="font-body-md text-sm text-on-surface-variant max-w-sm mx-auto">
            A revisão de componentes de alta fidelidade começará assim que você adicionar ótimos hardwares a sua montagem.
          </p>
          <button
            onClick={() => { setCategoryFilter(null); setView("catalog"); }}
            className="px-6 py-3 bg-primary text-on-primary border border-transparent font-bold text-xs rounded-lg hover:bg-opacity-95 font-mono uppercase tracking-wider transition-all cursor-pointer"
          >
            VER CATÁLOGO
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* List do carrinho */}
          <div className="lg:col-span-2 space-y-4">
            {cart.map(item => (
              <div
                key={item.product.id}
                className="bg-surface-container border border-outline-variant p-5 rounded-lg flex flex-col sm:flex-row items-start sm:items-center gap-5 justify-between transition-colors hover:border-outline"
              >
                {/* Meta e Foto */}
                <div className="flex gap-4 items-center">
                  <div className="w-20 h-20 bg-[#131212] rounded-lg overflow-hidden shrink-0 border border-outline-variant/30 flex items-center justify-center p-1">
                    <img
                      alt={item.product.name}
                      className="max-w-full max-h-full object-contain"
                      src={item.product.image}
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono font-bold tracking-wider text-primary uppercase">{item.product.category}</span>
                    <h3 className="font-bold text-sm text-on-surface leading-tight line-clamp-1">{item.product.name}</h3>
                    {item.product.subtitle && (
                      <p className="font-mono text-[11px] text-outline leading-none">{item.product.subtitle}</p>
                    )}
                    <p className="text-xs text-outline font-mono">R${item.product.price.toFixed(2).replace('.', ',')} por unidade</p>
                    <p className="text-[11px] font-mono text-outline">Estoque: {Number.isFinite(Number(item.product.stock)) ? Math.max(0, Number(item.product.stock)) : "N/A"}</p>
                  </div>
                </div>

                {/* Controles de Quantidade */}
                <div className="flex items-center justify-between w-full sm:w-auto gap-8 border-t sm:border-t-0 border-outline-variant pt-3 sm:pt-0">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                      className="p-1.5 rounded bg-surface-container-high border border-outline-variant hover:border-primary text-on-surface transition-all cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono text-sm font-bold min-w-[20px] text-center">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      disabled={item.quantity >= stockLimit(item.product.stock)}
                      className="p-1.5 rounded bg-surface-container-high border border-outline-variant hover:border-primary text-on-surface transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs text-outline font-mono block">VALOR</span>
                    <span className="font-bold text-base font-mono text-primary">R${(item.product.price * item.quantity).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  </div>

                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    className="p-2 text-outline hover:text-error transition-colors cursor-pointer rounded-lg hover:bg-error-container/10"
                    title="Excluir item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

              </div>
            ))}
          </div>

          {/* Painel lateral de pagamentos */}
          <div className="space-y-6">
            <div className="bg-surface-container-low border border-outline-variant p-6 rounded-lg space-y-6">
              <span className="font-mono text-xs text-outline block mb-4 border-b border-outline-variant/40 pb-2">TERMOS DE PAGAMENTO</span>

              {/* Cupom Promocional */}
              <div className="space-y-3">
                <label className="text-xs font-mono text-outline uppercase tracking-wider block font-bold">CUPOM DE DESCONTO</label>
                {activePromo ? (
                  <div className="bg-primary/10 border border-primary/25 rounded-lg p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Ticket className="w-4 h-4 text-primary animate-pulse" />
                      <div className="font-mono text-xs">
                        Cupom <span className="font-bold text-primary">{activePromo}</span> ativo
                      </div>
                    </div>
                    <button
                      onClick={handleRemovePromo}
                      className="text-[10px] font-mono text-error font-bold hover:underline cursor-pointer"
                    >
                      REMOVER
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyPromo} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ex: ELECTRO, PRO10"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      className="bg-surface border border-outline-variant text-[13px] text-on-surface uppercase rounded-lg px-3 py-1.5 font-mono focus:outline-none focus:border-primary w-full placeholder:text-outline"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-primary text-on-primary font-mono text-xs font-bold rounded-lg hover:opacity-90 transition-all cursor-pointer"
                    >
                      APLICAR
                    </button>
                  </form>
                )}

                {promoError && (
                  <p className="text-xs text-error font-mono">{promoError}</p>
                )}

                {/* Cupons sugeridos */}
                <div className="pt-2">
                  <span className="text-[10px] font-mono text-outline block mb-1 uppercase font-bold text-outline-variant">Cupons Disponíveis:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {["WELCOME2026", "ELECTRO", "PRO10"].map(code => (
                      <button
                        key={code}
                        onClick={() => {
                          setActivePromo(code);
                          setPromoError(null);
                        }}
                        className="text-[10px] font-mono text-on-surface hover:text-primary bg-surface border border-outline-variant/60 rounded px-2 py-0.5 hover:border-primary/50 transition-colors cursor-pointer"
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-outline-variant"></div>

              {/* Tabela de Valores */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-on-surface-variant font-medium">Subtotal</span>
                  <span className="font-mono">R${subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                </div>

                {activePromo && (
                  <div className="flex items-center justify-between text-sm text-green-400">
                    <span className="flex items-center gap-1 font-medium"><Gift className="w-3.5 h-3.5" /> Cupom de Desconto ({activePromo})</span>
                    <span className="font-mono">-R${discountAmt.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  </div>
                )}



                <div className="flex items-center justify-between text-sm">
                  <span className="text-on-surface-variant font-medium">Envio Express / Sedex</span>
                  <span className="font-mono">
                    {estimatedShipping === 0 ? <span className="text-primary font-bold animate-pulse">GRÁTIS</span> : `R${estimatedShipping.toFixed(2).replace('.', ',')}`}
                  </span>
                </div>

                <div className="border-t border-outline-variant/60 My-2.5"></div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white uppercase">DESPESA FINAL</span>
                  <span className="text-primary font-extrabold text-lg font-mono">
                    R${finalTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Feedbacks de redirecionamento ou API */}
              {validationError && (
                <div className="bg-yellow-500/10 border border-yellow-500/30 p-3 rounded-lg text-xs font-mono text-yellow-400 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{validationError}</span>
                </div>
              )}
              {apiError && (
                <div className="bg-red-500/10 border border-red-500/30 p-3 rounded-lg text-xs font-mono text-red-400">
                  {apiError}
                </div>
              )}

              {/* Trigger principal para o checkout do Stripe */}
              <button
                onClick={handleStripeCheckout}
                disabled={checkingOut}
                className="w-full py-3.5 bg-primary disabled:opacity-70 text-on-primary font-bold rounded-lg cursor-pointer hover:opacity-90 active:scale-95 transition-all text-xs font-mono tracking-wider uppercase text-center flex items-center justify-center gap-2 font-black shadow-lg shadow-primary/20"
              >
                {checkingOut ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    CONECTANDO AO STRIPE...
                  </>
                ) : (
                  "FINALIZAR COMPRA NO STRIPE"
                )}
              </button>

              <button 
                type="button"
                onClick={() => setShowCheckoutModal(true)}
                className="w-full py-2.5 bg-white/5 border border-outline-variant hover:bg-white/10 text-xs font-mono font-bold text-white uppercase rounded-lg transition-all text-center cursor-pointer flex items-center justify-center gap-2"
              >
                ⚙️ REALIZAR CHECKOUT LOCAL (SEM RELOAD)
              </button>

              <div className="flex items-center gap-2 bg-surface p-3 rounded-lg border border-outline-variant text-[11px] text-outline leading-tight font-mono">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                <span>Protocolo de checkout encriptado com chaves SSL militares.</span>
              </div>

            </div>
          </div>

        </div>
      )}

    </div>
  );
};
