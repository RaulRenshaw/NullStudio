import React, { useState, useEffect } from "react";
import { useApp, parseAddress, formatAddressForDisplay, type StructuredAddress } from "../context";
import { X, CheckCircle, Package, Truck, Check, Lock, User, Mail, Phone, MapPin, Search } from "lucide-react";

export const CheckoutModal: React.FC = () => {
  const {
    showCheckoutModal,
    setShowCheckoutModal,
    cart,
    clearCart,
    setView,
    addOrder,
    currentUser,
    login,
    register,
    signInWithGoogle,
    loginGuest,
    updateProfile
  } = useApp();

  const [finished, setFinished] = useState(false);
  const [activeStep, setActiveStep] = useState<"auth" | "address" | "confirm">("auth");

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
      if (!currentUser) {
        setActiveStep("auth");
      } else {
        const parsed = parseAddress(currentUser.address);
        setTelVal(currentUser.phone || "");
        setAddressObj(parsed);
        if (!currentUser.phone || !parsed.cep || !parsed.rua || !parsed.numero) {
          setActiveStep("address");
        } else {
          setActiveStep("confirm");
        }
      }
    }
  }, [showCheckoutModal, currentUser]);

  if (!showCheckoutModal) return null;

  const totalQty = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
  const taxes = subtotal * 0.0825;
  const shipping = subtotal > 500 ? 0 : 25;
  const grandTotal = subtotal + taxes + shipping;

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

  // Saves step 2 address and updates user profile
  const handleAddressSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressError("");
    if (!telVal.trim()) {
      setAddressError("O telefone de contato é obrigatório.");
      return;
    }
    if (!addressObj.cep || !addressObj.rua || !addressObj.numero || !addressObj.bairro || !addressObj.cidade || !addressObj.uf) {
      setAddressError("Preencha todos os campos obrigatórios (*).");
      return;
    }

    try {
      const serializedAddress = JSON.stringify(addressObj);
      await updateProfile(currentUser?.name || "", currentUser?.email || "", telVal.trim(), serializedAddress);
      setActiveStep("confirm");
    } catch (err) {
      setAddressError("Falha ao salvar especificações de entrega.");
    }
  };

  const handleConclude = async () => {
    // Generate and store dynamic Order for dashboard profile review
    const orderItems = cart.map(item => ({
      id: item.product.id,
      name: item.product.name,
      quantity: item.quantity,
      price: item.product.price,
      image: item.product.image
    }));

    const newOrder = {
      id: "PED-" + Math.floor(10000 + Math.random() * 90000),
      date: new Date().toISOString().split("T")[0],
      items: orderItems,
      subtotal,
      grandTotal,
      status: "Confirmado" as const,
      userId: currentUser?.id,
      userEmail: currentUser?.email
    };

    await addOrder(newOrder); // ✅ aguarda o Supabase antes de qualquer outra coisa

    setFinished(true);
    setTimeout(() => {
      clearCart();
      setShowCheckoutModal(false);
      setFinished(false);
      setView("orders-history");
    }, 2800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Dark blur viewport overlay */}
      <div 
        onClick={() => { if (!finished) setShowCheckoutModal(false); }}
        className="absolute inset-0 bg-black/85 backdrop-blur-sm transition-opacity"
      ></div>

      {/* Main interactive modal box */}
      <div className="bg-surface border border-outline-variant rounded-xl max-w-lg w-full p-6 md:p-8 relative z-10 shadow-2xl overflow-y-auto max-h-[90vh] animate-fade-in space-y-5">
        
        {/* Close trigger button */}
        {!finished && (
          <button 
            onClick={() => setShowCheckoutModal(false)}
            className="absolute top-4 right-4 p-1.5 hover:bg-surface-container-high rounded-lg text-outline hover:text-white cursor-pointer transition-all"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {finished ? (
          <div className="text-center py-6 space-y-4 animate-fade-in">
            <div className="w-16 h-16 bg-green-500/10 border border-green-500/30 text-green-400 rounded-full flex items-center justify-center mx-auto animate-pulse">
              <Check className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold font-mono tracking-tight text-white uppercase">Pedido Transmitido!</h3>
            <p className="text-xs text-outline max-w-sm mx-auto leading-relaxed">
              Os componentes de alta fidelidade foram designados para a fila de produção. Você será redirecionado para a página de histórico operacional.
            </p>
            <div className="w-12 h-1 bg-primary/20 rounded mx-auto overflow-hidden">
              <div className="h-full bg-primary animate-[infinite-scroll_2s_ease-in-out_infinite] w-6 rounded"></div>
            </div>
          </div>
        ) : (
          <>
            {/* STAGE HEADER METADATA */}
            <div className="text-center space-y-1">
              <span className="text-[9px] font-mono font-bold tracking-widest text-primary uppercase bg-primary/10 border border-primary/20 px-2 py-0.5 rounded">
                Fluxo de Compra Seguro
              </span>
              <h2 className="text-xl font-black text-on-surface tracking-tight uppercase font-display pt-2">
                {activeStep === "auth" && (isGuestCheckout ? "Identificação do Convidado" : "Autenticar Conta")}
                {activeStep === "address" && "Dados de Entrega"}
                {activeStep === "confirm" && "Revisão Final do Blueprint"}
              </h2>
              <p className="text-[11px] text-outline max-w-xs mx-auto leading-tight">
                {activeStep === "auth" && (isGuestCheckout ? "Preencha seus dados de contato para prosseguir sem registro." : "Faça login com seu perfil para salvar o blueprint de montagem.")}
                {activeStep === "address" && "Informe seu telefone e CEP para calcular as coordenadas de transporte."}
                {activeStep === "confirm" && "Confirme as especificações do hardware e feche a transação."}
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

            {/* STEP 2: ADDRESS & TELEPHONE SPLIT FIELDS WITH VIA_CEP AUTO LOOKUP */}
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

                <div className="flex gap-2.5 pt-2">
                  {currentUser && (
                    <button
                      type="button"
                      onClick={() => setActiveStep("confirm")}
                      className="flex-1 py-3 bg-surface-container-high border border-outline-variant/60 font-mono text-xs font-bold text-outline hover:text-white rounded transition-colors"
                    >
                      PULAR & REVISAR
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-primary text-on-primary font-mono text-xs font-bold rounded hover:opacity-95 transition-opacity uppercase tracking-wider text-center cursor-pointer"
                  >
                    CONFIRMAR DE ENTREGA
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: CONFIRM RECEPT & FINALIZE COMPONENT BLUEPRINT */}
            {activeStep === "confirm" && (
              <div className="space-y-4 animate-fade-in text-left">
                {/* Delivery location info banner */}
                <div className="bg-surface-container-low border border-outline-variant/60 p-3.5 rounded-lg text-xs leading-relaxed space-y-1 relative">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] text-primary font-bold uppercase tracking-wider">
                    <MapPin className="w-3.5 h-3.5" /> Endereço de Destino Definido
                  </div>
                  <p className="text-white font-extrabold text-[12px]">{currentUser?.name}</p>
                  <p className="text-outline text-[11px] leading-relaxed">
                    📍 {formatAddressForDisplay(addressObj)}
                  </p>
                  <p className="text-primary text-[11px] font-mono">📱 {telVal || currentUser?.phone}</p>
                  <button
                    onClick={() => setActiveStep("address")}
                    className="absolute right-3.5 top-3.5 text-[10px] font-mono text-primary hover:underline hover:text-white uppercase"
                  >
                    Alterar
                  </button>
                </div>

                {/* Processing items list */}
                <div className="space-y-2.5">
                  <span className="font-mono text-[10px] text-outline font-bold tracking-wider block flex items-center gap-1">
                    <Package className="w-3.5 h-3.5 text-primary" /> CONJUNTO DE HARDWARE EM PROCESSAMENTO ({totalQty})
                  </span>
                  <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                    {cart.map(item => (
                      <div key={item.product.id} className="flex justify-between items-center text-xs bg-surface-container-low p-2 rounded border border-outline-variant/30">
                        <span className="font-semibold text-outline truncate max-w-[280px]">
                          {item.product.name} <span className="text-primary font-mono ml-1 font-bold">x{item.quantity}</span>
                        </span>
                        <span className="font-mono text-white">${(item.product.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recorrent and consumed budget receipt */}
                <div className="space-y-2 bg-surface-container-lowest border border-outline-variant/50 p-4 rounded-lg text-xs leading-relaxed">
                  <div className="flex justify-between">
                    <span className="text-outline">Custo de Alocação (Subtotal)</span>
                    <span className="font-mono">${subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-outline">Impostos de Consumo (8.25%)</span>
                    <span className="font-mono">${taxes.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-outline font-mono">Rota de Transporte (Frete)</span>
                    <span className="font-mono">{shipping === 0 ? "GRÁTIS" : `$${shipping.toFixed(2)}`}</span>
                  </div>
                  <div className="border-t border-outline-variant/50 pt-2 flex justify-between font-bold text-sm text-primary">
                    <span>TOTAL ESTIMADO DO BLUEPRINT</span>
                    <span className="font-mono">${grandTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>

                {/* Dispatch priority notification */}
                <div className="flex items-center gap-2.5 bg-primary/10 border border-primary/20 p-3 rounded-lg text-xs font-mono text-on-surface leading-tight">
                  <Truck className="w-4 h-4 text-primary shrink-0 animate-pulse" />
                  <span>Pronto para despacho prioritário. Embalagem finalizada hoje.</span>
                </div>

                {/* Final Submit and Confirm checkout */}
                <button 
                  onClick={handleConclude}
                  className="w-full py-3.5 bg-primary text-on-primary font-extrabold text-xs rounded-lg cursor-pointer hover:opacity-95 transition-all font-mono tracking-wider uppercase text-center"
                >
                  CONCLUIR MONTAGEM DO PEDIDO
                </button>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
};
