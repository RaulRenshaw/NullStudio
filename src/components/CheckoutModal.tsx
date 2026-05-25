import React, { useState, useEffect } from "react";
import { useApp, parseAddress, formatAddressForDisplay, type StructuredAddress } from "../context";
import { X, Lock, User, Mail, Phone, MapPin, Search, Loader2 } from "lucide-react";

export const CheckoutModal: React.FC = () => {
  const {
    showCheckoutModal,
    setShowCheckoutModal,
    cart,
    currentUser,
    login,
    register,
    signInWithGoogle,
    loginGuest,
    updateProfile,
  } = useApp();

  const [activeStep, setActiveStep] = useState<"auth" | "address" | "confirm">("auth");
  const [stripeLoading, setStripeLoading] = useState(false);
  const [stripeError, setStripeError] = useState("");

  // Auth inputs
  const [isRegister, setIsRegister] = useState(false);
  const [isGuestCheckout, setIsGuestCheckout] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestName, setGuestName] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Address inputs
  const [telVal, setTelVal] = useState("");
  const [addressObj, setAddressObj] = useState<StructuredAddress>({
    cep: "",
    rua: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    uf: ""
  });
  const [addressError, setAddressError] = useState("");
  const [loadingCep, setLoadingCep] = useState(false);

  // Set the initial step correctly whenever the modal is shown
  useEffect(() => {
    if (showCheckoutModal) {
      // Resetar campos de auth ao abrir o modal
      setAuthEmail("");
      setAuthPassword("");
      setAuthName("");
      setGuestEmail("");
      setGuestName("");
      setAuthError("");
      setIsRegister(false);
      setIsGuestCheckout(false);
      setAddressError("");

      if (!currentUser) {
        setActiveStep("auth");
      } else {
        const parsed = parseAddress(currentUser.address);
        setTelVal(currentUser.phone || "");
        setAddressObj(parsed);
        // Se já tem endereço completo → vai direto para confirmar/editar
        const hasAddress = !!(
          currentUser.phone &&
          parsed.cep &&
          parsed.rua &&
          parsed.numero &&
          parsed.cidade &&
          parsed.uf
        );
        setActiveStep(hasAddress ? "confirm" : "address");
      }
    }
  }, [showCheckoutModal, currentUser]);

  if (!showCheckoutModal) return null;



  // Handles ViaCEP search API
  const handleCepSearch = async (cepVal: string) => {
    const cleanCep = cepVal.replace(/\D/g, "");
    setAddressObj(prev => ({ ...prev, cep: cleanCep }));
    if (cleanCep.length === 8) {
      setLoadingCep(true);
      setAddressError("");
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cleanCep}/json/`);
        const data = await response.json();
        if (!data.erro) {
          setAddressObj(prev => ({
            ...prev,
            rua: data.logradouro || "",
            bairro: data.bairro || "",
            cidade: data.localidade || "",
            uf: data.uf || ""
          }));
        } else {
          setAddressError("CEP não encontrado pelo ViaCEP.");
        }
      } catch (err) {
        console.error("ViaCEP error:", err);
        setAddressError("Erro ao comunicar com serviço ViaCEP.");
      } finally {
        setLoadingCep(false);
      }
    }
  };

  // Connects with context to run Email Auth
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      if (isRegister) {
        if (!authName.trim()) {
          setAuthError("Preencha o nome do perfil.");
          setAuthLoading(false);
          return;
        }
        const res = await register(authName, authEmail, authPassword);
        if (!res.success) {
          setAuthError(res.message);
        }
      } else {
        const res = await login(authEmail, authPassword);
        if (!res.success) {
          setAuthError(res.message);
        }
      }
    } catch (err: any) {
      setAuthError("Falha na autenticação rápida.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Fast Google popup callback
  const handleGoogleAuth = async () => {
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await signInWithGoogle();
      if (!res.success) {
        setAuthError(res.message);
      }
    } catch (err) {
      setAuthError("Erro ao redirecionar para o Google.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGuestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!guestEmail.trim()) {
      setAuthError("Endereço de e-mail é obrigatório para notificações do pedido.");
      return;
    }
    loginGuest(guestName.trim() || "Convidado", guestEmail.trim());
  };

  // Saves step 2 address, updates user profile e redireciona para Stripe
  const handleAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressError("");
    setStripeError("");

    if (!telVal.trim()) {
      setAddressError("O telefone de contato é obrigatório.");
      return;
    }
    if (!addressObj.cep || !addressObj.rua || !addressObj.numero || !addressObj.bairro || !addressObj.cidade || !addressObj.uf) {
      setAddressError("Preencha todos os campos obrigatórios (*).");
      return;
    }

    try {
      // Salvar endereço no perfil
      const serializedAddress = JSON.stringify(addressObj);
      await updateProfile(currentUser?.name || "", currentUser?.email || "", telVal.trim(), serializedAddress);
      // Ir para tela de confirmação
      setActiveStep("confirm");
    } catch (err) {
      setAddressError("Falha ao salvar especificações de entrega.");
    }
  };

  // Chama Stripe a partir da tela de confirmação
  const handleGoToStripe = async () => {
    setStripeLoading(true);
    setStripeError("");
    try {
      const successUrl = `${window.location.origin}/?payment=success`;
      const cancelUrl  = `${window.location.origin}/?payment=cancel`;

      // 1. Envia para o Stripe os dados do carrinho atual
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: cart, successUrl, cancelUrl }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Falha ao criar sessão Stripe.");
      }

      const data = await response.json();
      if (!data.url) throw new Error("URL de checkout inválida.");

      // 2. Calcula os valores locais com precisão centesimal
      const localSubtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
      const shipping = localSubtotal > 500 ? 0 : 25;
      const taxes = localSubtotal * 0.0825;
      const localGrandTotal = Math.round((localSubtotal + shipping + taxes) * 100) / 100;

      // 3. Achata a estrutura dos itens para que o App.tsx leia de forma direta e sem falhas de propriedades
      const flattenedItems = cart.map(item => ({
        id: item.product.id,
        name: item.product.name,
        quantity: item.quantity,
        price: item.product.price,
        image: item.product.image
      }));

      // 4. Salva o snapshot completo e limpo no localStorage
      localStorage.setItem("stripe_pending_order", JSON.stringify({
        items: flattenedItems, // Estrutura garantida sem aninhamentos complexos
        subtotal: localSubtotal,
        grandTotal: localGrandTotal,
        userId: currentUser?.id || null,
        userEmail: currentUser?.email || null,
      }));

      // Redireciona o usuário para o gateway seguro da Stripe
      window.location.href = data.url;
    } catch (err: any) {
      console.error("Erro no redirecionamento Stripe:", err);
      setStripeError(err.message || "Não foi possível iniciar o pagamento. Tente novamente.");
      setStripeLoading(false);
    }
  };

  // handleConclude removido — pedido agora é criado via callback Stripe em App.tsx

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div 
        onClick={() => { if (!stripeLoading) setShowCheckoutModal(false); }}
        className="absolute inset-0 bg-black/85 backdrop-blur-sm transition-opacity"
      ></div>

      <div className="bg-surface border border-outline-variant rounded-xl max-w-lg w-full p-6 md:p-8 relative z-10 shadow-2xl overflow-y-auto max-h-[90vh] animate-fade-in space-y-5">
        
        <button 
            onClick={() => setShowCheckoutModal(false)}
            className="absolute top-4 right-4 p-1.5 hover:bg-surface-container-high rounded-lg text-outline hover:text-white cursor-pointer transition-all"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>

        <>
            <div className="text-center space-y-1">
              <span className="text-[9px] font-mono font-bold tracking-widest text-primary uppercase bg-primary/10 border border-primary/20 px-2 py-0.5 rounded">
                Fluxo de Compra Seguro
              </span>
              <h2 className="text-xl font-black text-on-surface tracking-tight uppercase font-display pt-2">
                {activeStep === "auth" && (isGuestCheckout ? "Identificação do Convidado" : "Autenticar Conta")}
                {activeStep === "address" && "Dados de Entrega"}
                {activeStep === "confirm" && "Confirmar Endereço"}

              </h2>
              <p className="text-[11px] text-outline max-w-xs mx-auto leading-tight">
                {activeStep === "auth" && (isGuestCheckout ? "Preencha seus dados de contato para prosseguir sem registro." : "Faça login com seu perfil para salvar o blueprint de montagem.")}
                {activeStep === "address" && "Informe seu telefone e CEP para calcular as coordenadas de transporte."}
                {activeStep === "confirm" && "Revise o endereço antes de ir para o pagamento."}

              </p>
            </div>

            <div className="border-t border-outline-variant/60"></div>

            {/* STEP 1: AUTHENTICATION SECTION */}
            {activeStep === "auth" && (
              <div className="space-y-4 animate-fade-in text-left">
                {isGuestCheckout ? (
                  <form onSubmit={handleGuestSubmit} className="space-y-3.5">
                    {authError && (
                      <p className="text-xs font-mono font-bold text-red-400 bg-red-500/10 border border-red-500/20 rounded p-2.5">{authError}</p>
                    )}

                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-outline uppercase block">Nome Completo *</label>
                      <div className="relative">
                        <User className="absolute left-3 top-2.5 w-3.5 h-3.5 text-outline" />
                        <input 
                          type="text"
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                          placeholder="Ex: Ana Silva"
                          className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 pl-9 text-xs text-white focus:outline-none focus:border-primary"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-mono text-outline uppercase block">Endereço de E-mail *</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 w-3.5 h-3.5 text-outline" />
                        <input 
                          type="email"
                          value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          placeholder="Ex: ana.silva@exemplo.com"
                          className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 pl-9 text-xs text-white focus:outline-none focus:border-primary font-mono"
                          required
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-primary text-on-primary font-mono text-xs font-bold rounded hover:opacity-90 transition-opacity uppercase tracking-wider text-center cursor-pointer"
                    >
                      PROSSEGUIR COMO CONVIDADO
                    </button>

                    <div className="text-center pt-2">
                      <button 
                        type="button"
                        onClick={() => { setIsGuestCheckout(false); setAuthError(""); }}
                        className="text-[11px] text-primary font-mono focus:outline-none hover:underline uppercase tracking-wide cursor-pointer"
                      >
                        Retornar ao Acesso por Senha
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                      {authError && (
                        <p className="text-xs font-mono font-bold text-red-400 bg-red-500/10 border border-red-500/20 rounded p-2.5">{authError}</p>
                      )}

                      {isRegister && (
                        <div className="space-y-1">
                          <label className="text-[10px] font-mono text-outline uppercase block">Nome Completo</label>
                          <div className="relative">
                            <User className="absolute left-3 top-2.5 w-3.5 h-3.5 text-outline" />
                            <input 
                              type="text"
                              value={authName}
                              onChange={(e) => setAuthName(e.target.value)}
                              placeholder="Ex: Ana Silva"
                              className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 pl-9 text-xs text-white focus:outline-none focus:border-primary"
                              required
                            />
                          </div>
                        </div>
                      )}

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono text-outline uppercase block">Endereço de E-mail</label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-2.5 w-3.5 h-3.5 text-outline" />
                          <input 
                            type="email"
                            value={authEmail}
                            onChange={(e) => setAuthEmail(e.target.value)}
                            placeholder="operador@electro.com"
                            className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 pl-9 text-xs text-white focus:outline-none focus:border-primary font-mono"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono text-outline uppercase block">Senha Secretária</label>
                        <div className="relative">
                          <Lock className="absolute left-3 top-2.5 w-3.5 h-3.5 text-outline" />
                          <input 
                            type="password"
                            value={authPassword}
                            onChange={(e) => setAuthPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 pl-9 text-xs text-white focus:outline-none focus:border-primary"
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={authLoading}
                        className="w-full py-2.5 bg-primary text-on-primary font-mono text-xs font-bold rounded hover:opacity-90 transition-opacity uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                      >
                        {authLoading ? "CONECTANDO..." : isRegister ? "EFETUAR CADASTRO SEGURO" : "ENTRAR NO SISTEMA"}
                      </button>
                    </form>

                    <div className="relative flex py-2 items-center">
                      <div className="flex-grow border-t border-outline-variant/50"></div>
                      <span className="flex-shrink mx-4 text-[9px] font-mono text-outline uppercase">Ou Autenticar Via</span>
                      <div className="flex-grow border-t border-outline-variant/50"></div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoogleAuth}
                      disabled={authLoading}
                      className="w-full py-2.5 bg-white/5 border border-outline-variant hover:bg-white/10 text-xs font-mono font-bold text-white uppercase rounded flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                      </svg>
                      ENTRAR COM O GOOGLE
                    </button>

                    <div className="text-center pt-2 flex flex-col gap-2">
                      <button 
                        type="button"
                        onClick={() => { setIsRegister(!isRegister); setAuthError(""); }}
                        className="text-[11px] text-primary font-mono focus:outline-none hover:underline uppercase tracking-wide cursor-pointer"
                      >
                        {isRegister ? "Já possui conta? Faça o Login" : "Criar uma nova conta Cliente"}
                      </button>
                      <div className="border-t border-outline-variant/30 my-1"></div>
                      <button 
                        type="button"
                        onClick={() => { setIsGuestCheckout(true); setAuthError(""); }}
                        className="text-[11px] text-orange-400 font-mono focus:outline-none hover:underline uppercase tracking-wide cursor-pointer text-center font-semibold"
                      >
                        ⚡ Checkout Rápido (Comprar como Convidado)
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* STEP 2: ADDRESS & TELEPHONE SPLIT FIELDS */}
            {activeStep === "address" && (
              <form onSubmit={handleAddressSubmit} className="space-y-4 animate-fade-in text-left">
                {addressError && (
                  <p className="text-xs font-mono font-bold text-red-400 bg-red-500/10 border border-red-500/20 rounded p-2.5">{addressError}</p>
                )}

                <div className="space-y-1">
                  <label className="text-[10px] font-mono text-outline block uppercase">Telefone do Destinatário *</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 w-3.5 h-3.5 text-outline" />
                    <input 
                      type="text"
                      value={telVal}
                      onChange={(e) => setTelVal(e.target.value)}
                      placeholder="Ex: (11) 99999-9999"
                      className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 pl-9 text-xs text-white focus:outline-none focus:border-primary font-mono"
                      required
                    />
                  </div>
                </div>

                <div className="border-t border-outline-variant/40 pt-3 space-y-2.5">
                  <span className="text-[10px] font-mono text-primary font-bold uppercase tracking-wider block">🗺️ Especificar Endereço de Entrega</span>
                  
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="space-y-1 col-span-2">
                      <label className="text-[9px] font-mono text-outline block uppercase">CEP *</label>
                      <div className="relative">
                        <input 
                          type="text"
                          maxLength={9}
                          value={addressObj.cep}
                          onChange={(e) => handleCepSearch(e.target.value)}
                          placeholder="Ex: 01310-100"
                          className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 pr-8 text-xs text-white focus:outline-none focus:border-primary font-mono"
                          required
                        />
                        {loadingCep && (
                          <Search className="w-3.5 h-3.5 animate-spin absolute right-2.5 top-2.5 text-primary" />
                        )}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-outline block uppercase">UF *</label>
                      <input 
                        type="text"
                        maxLength={2}
                        value={addressObj.uf}
                        onChange={(e) => setAddressObj({ ...addressObj, uf: e.target.value.toUpperCase() })}
                        placeholder="SP"
                        className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-primary font-mono text-center uppercase"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2.5">
                    <div className="space-y-1 col-span-3">
                      <label className="text-[9px] font-mono text-outline block uppercase">Logradouro / Rua *</label>
                      <input 
                        type="text"
                        value={addressObj.rua}
                        onChange={(e) => setAddressObj({ ...addressObj, rua: e.target.value })}
                        placeholder="Ex: Avenida Paulista"
                        className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-outline block uppercase">Nº *</label>
                      <input 
                        type="text"
                        value={addressObj.numero}
                        onChange={(e) => setAddressObj({ ...addressObj, numero: e.target.value })}
                        placeholder="100"
                        className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-primary font-mono text-center"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-outline block uppercase">Complemento</label>
                      <input 
                        type="text"
                        value={addressObj.complemento}
                        onChange={(e) => setAddressObj({ ...addressObj, complemento: e.target.value })}
                        placeholder="Apt 24"
                        className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-outline block uppercase">Bairro *</label>
                      <input 
                        type="text"
                        value={addressObj.bairro}
                        onChange={(e) => setAddressObj({ ...addressObj, bairro: e.target.value })}
                        placeholder="Ex: Bela Vista"
                        className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-mono text-outline block uppercase">Cidade *</label>
                    <input 
                      type="text"
                      value={addressObj.cidade}
                      onChange={(e) => setAddressObj({ ...addressObj, cidade: e.target.value })}
                      placeholder="São Paulo"
                      className="w-full bg-surface-container-low border border-outline-variant rounded px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
                      required
                    />
                  </div>
                </div>
                
                
                {stripeError && (
                  <p className="text-xs font-mono font-bold text-red-400 bg-red-500/10 border border-red-500/20 rounded p-2.5">{stripeError}</p>
                )}

                <div className="flex gap-2.5 pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 bg-primary text-on-primary font-mono text-xs font-bold rounded hover:opacity-95 transition-opacity uppercase tracking-wider text-center cursor-pointer"
                  >
                    SALVAR E CONTINUAR
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: CONFIRMAR ENDEREÇO E IR PARA PAGAMENTO */}
            {activeStep === "confirm" && (
              <div className="space-y-4 animate-fade-in text-left">
                {/* Card com endereço salvo */}
                <div className="bg-surface-container-low border border-outline-variant/60 p-4 rounded-lg space-y-2 relative">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] text-primary font-bold uppercase tracking-wider mb-1">
                    <MapPin className="w-3.5 h-3.5" /> Endereço de Entrega
                  </div>
                  <p className="text-white font-bold text-xs">{currentUser?.name}</p>
                  <p className="text-outline text-xs leading-relaxed">
                    {addressObj.rua}, {addressObj.numero}
                    {addressObj.complemento ? ` - ${addressObj.complemento}` : ""}<br />
                    {addressObj.bairro} · {addressObj.cidade}/{addressObj.uf}<br />
                    CEP {addressObj.cep}
                  </p>
                  {telVal && <p className="text-primary text-xs font-mono">📱 {telVal}</p>}
                  <button
                    onClick={() => setActiveStep("address")}
                    className="absolute right-3 top-3 text-[10px] font-mono text-primary hover:underline uppercase cursor-pointer"
                  >
                    Alterar
                  </button>
                </div>

                {stripeError && (
                  <p className="text-xs font-mono font-bold text-red-400 bg-red-500/10 border border-red-500/20 rounded p-2.5">{stripeError}</p>
                )}

                <button
                  onClick={handleGoToStripe}
                  disabled={stripeLoading}
                  className="w-full py-3 bg-primary text-on-primary font-mono text-xs font-bold rounded hover:opacity-95 transition-opacity uppercase tracking-wider text-center cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {stripeLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      REDIRECIONANDO PARA PAGAMENTO...
                    </>
                  ) : (
                    "IR PARA PAGAMENTO"
                  )}
                </button>
              </div>
            )}

          </>
      </div>
    </div>
  );
};
