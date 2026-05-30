import React, { useState } from "react";
import { useApp, parseAddress, formatAddressForDisplay, StructuredAddress } from "../context";
import { X, User, Mail, CreditCard, ShoppingBag, Shield, LogOut, CheckCircle, Package, Settings, Edit3, ArrowRight, MapPin, Search } from "lucide-react";

interface ProfileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileDrawer: React.FC<ProfileDrawerProps> = ({ isOpen, onClose }) => {
  const {
    currentUser,
    orders,
    updateProfile,
    logout,
    setView,
    currentView
  } = useApp();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(currentUser?.name || "");
  const [editEmail, setEditEmail] = useState(currentUser?.email || "");
  const [editPhone, setEditPhone] = useState(currentUser?.phone || "");
  const [addressObj, setAddressObj] = useState<StructuredAddress>({
    cep: "",
    rua: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    uf: ""
  });
  const [statusMsg, setStatusMsg] = useState("");
  const [loadingCep, setLoadingCep] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const contentRef = React.useRef<HTMLDivElement | null>(null);
  const touchStartYRef = React.useRef<number | null>(null);
  const touchStartXRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (currentUser) {
      setEditName(currentUser.name);
      setEditEmail(currentUser.email);
      setEditPhone(currentUser.phone || "");
      const parsed = parseAddress(currentUser.address);
      setAddressObj(parsed);
    }
  }, [currentUser]);

  React.useEffect(() => {
    if (isOpen) setIsClosing(false);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCloseAnimated = () => {
    if (isClosing) return;
    setIsClosing(true);
    window.setTimeout(() => onClose(), 260);
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    touchStartYRef.current = event.touches[0]?.clientY ?? null;
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (!contentRef.current || touchStartYRef.current === null || touchStartXRef.current === null) return;
    const currentY = event.touches[0]?.clientY ?? touchStartYRef.current;
    const currentX = event.touches[0]?.clientX ?? touchStartXRef.current;
    const deltaY = currentY - touchStartYRef.current;
    const deltaX = currentX - touchStartXRef.current;
    if (deltaX > 72 && Math.abs(deltaX) > Math.abs(deltaY)) {
      touchStartYRef.current = null;
      touchStartXRef.current = null;
      handleCloseAnimated();
      return;
    }
    if (contentRef.current.scrollTop <= 0 && deltaY > 72) {
      touchStartYRef.current = null;
      touchStartXRef.current = null;
      handleCloseAnimated();
    }
  };

  const handleTouchEnd = () => {
    touchStartYRef.current = null;
    touchStartXRef.current = null;
  };

  const handleCepLookup = async (cepVal: string) => {
    const cleanCep = cepVal.replace(/\D/g, "");
    setAddressObj(prev => ({ ...prev, cep: cleanCep }));
    if (cleanCep.length === 8) {
      setLoadingCep(true);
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
          setStatusMsg("CEP não encontrado.");
          setTimeout(() => setStatusMsg(""), 2200);
        }
      } catch (err) {
        console.error("ViaCEP error:", err);
      } finally {
        setLoadingCep(false);
      }
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editEmail.trim()) {
      setStatusMsg("Campos de cadastro não podem estar vazios.");
      return;
    }
    
    try {
      const serializedAddress = JSON.stringify(addressObj);
      await updateProfile(editName, editEmail, editPhone, serializedAddress);
      setStatusMsg("Cadastro do perfil atualizado!");
      setTimeout(() => {
        setStatusMsg("");
        setIsEditing(false);
      }, 1500);
    } catch (err) {
      setStatusMsg("Erro ao salvar cadastro.");
    }
  };

  const handleActionClick = (targetView: "auth" | "admin" | "catalog") => {
    setView(targetView);
    handleCloseAnimated();
  };

  const activeOrders = orders.filter(o => {
    if (!currentUser) return false;
    return o.userId === currentUser.id || o.userEmail === currentUser.email;
  }); // Reads live list from context & transaction checkout filtered by owner

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden leading-relaxed">
      
      {/* Backdrop blur overlay click to close */}
      <div 
        className={`absolute inset-0 cursor-pointer bg-black/55 backdrop-blur-[2px] transition-opacity duration-300 ${isClosing ? "opacity-0" : "opacity-100"}`}
        onClick={handleCloseAnimated}
      />

      {/* Drawer Container Panel: Bottom-Sheet on mobile, Side-Panel on Desktop */}
      <div className={`absolute bottom-0 right-0 left-0 md:left-auto w-full max-w-full md:max-w-md bg-surface-container rounded-t-3xl md:rounded-none border-t md:border-t-0 md:border-l border-outline-variant shadow-3xl flex flex-col focus:outline-none max-h-[88vh] md:max-h-full overflow-x-hidden transition-transform duration-300 ${isClosing ? "translate-y-full md:translate-y-0 md:translate-x-full" : "translate-y-0 md:translate-x-0"}`}>
        
        {/* Bottom sheet top grab handles for premium mobile aesthetics */}
        <div className="w-14 h-1.5 bg-outline-variant/60 rounded-full mx-auto mt-3.5 mb-1.5 md:hidden shrink-0" />

        {/* Drawer Header Controls */}
        <div className="px-4 py-4 md:px-6 md:py-5 border-b border-outline-variant/60 flex min-w-0 items-center justify-between bg-surface-container-high shrink-0">
          <div className="flex min-w-0 items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            <h3 className="truncate font-display text-sm font-black text-on-surface uppercase tracking-wider">Painel do Perfil</h3>
          </div>
          <button 
            onClick={handleCloseAnimated}
            className="p-1.5 hover:bg-surface-container border border-outline-variant/50 rounded-lg text-outline hover:text-on-surface transition-all cursor-pointer"
            title="Fechar menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Core Drawer Content */}
        <div
          ref={contentRef}
          className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden px-4 py-5 space-y-6 md:px-6 md:py-6"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          
          {/* USER STATEMENT PROFILE VIEW */}
          {currentUser ? (
            <div className="space-y-6">
              
              {/* Profile Card Summary */}
              <div className="bg-surface-container-low border border-outline-variant/60 p-4 md:p-5 rounded-2xl relative overflow-hidden space-y-4 min-w-0">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="w-12 h-12 bg-primary/10 border border-primary/20 text-primary font-display text-lg font-black flex items-center justify-center rounded-full">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-extrabold text-on-surface text-sm truncate font-sans leading-tight">{currentUser.name}</h4>
                    <p className="text-[10px] text-outline font-mono truncate">{currentUser.email}</p>
                    {currentUser.phone && <p className="text-[11px] text-primary font-mono mt-1">📞 {currentUser.phone}</p>}
                    {currentUser.address && (
                      <p className="text-[11px] text-outline font-sans mt-0.5 max-h-[60px] overflow-hidden text-ellipsis line-clamp-2 break-words">
                        📍 {formatAddressForDisplay(parseAddress(currentUser.address))}
                      </p>
                    )}
                  </div>
                </div>

                {/* Edit Toggle and Status Indicator */}
                {!isEditing ? (
                  <button
                    onClick={() => {
                      setEditName(currentUser.name);
                      setEditEmail(currentUser.email);
                      setIsEditing(true);
                    }}
                    className="w-full py-1.5 bg-white/5 border border-outline-variant/40 hover:bg-white/10 hover:border-outline-variant text-[11px] font-mono font-bold text-on-surface uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-primary" /> Editar Perfil
                  </button>
                ) : (
                  <form onSubmit={handleSaveProfile} className="space-y-3 pt-2 border-t border-outline-variant/30 animate-fade-in">
                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-outline block uppercase">Nome do Perfil</label>
                      <input 
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-outline block uppercase">E-mail</label>
                      <input 
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary font-mono text-xs"
                        required
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-outline block uppercase">Telefone</label>
                      <input 
                        type="text"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        placeholder="Ex: (11) 99999-9999"
                        className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary font-mono text-xs"
                      />
                    </div>

                    {/* Structured Address Fields */}
                    <div className="border-t border-outline-variant/30 pt-3 space-y-2.5">
                      <span className="text-[10px] font-mono text-primary font-bold uppercase tracking-wider block">🗺️ Dados de Entrega</span>
                      
                    <div className="grid grid-cols-3 gap-2 min-w-0">
                        <div className="space-y-0.5 col-span-2">
                          <label className="text-[9px] font-mono text-outline block uppercase">CEP *</label>
                        <div className="relative min-w-0">
                            <input 
                              type="text"
                              maxLength={9}
                              value={addressObj.cep}
                              onChange={(e) => handleCepLookup(e.target.value)}
                              placeholder="Ex: 01310-100"
                              className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 pr-7 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary font-mono"
                              required
                            />
                            {loadingCep && (
                              <Search className="w-3 h-3 animate-spin absolute right-2 top-2 text-primary" />
                            )}
                          </div>
                        </div>

                        <div className="space-y-0.5">
                          <label className="text-[9px] font-mono text-outline block uppercase">UF *</label>
                          <input 
                            type="text"
                            maxLength={2}
                            value={addressObj.uf}
                            onChange={(e) => setAddressObj({ ...addressObj, uf: e.target.value.toUpperCase() })}
                            placeholder="SP"
                            className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary font-mono text-center uppercase"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 min-w-0">
                        <div className="space-y-0.5 col-span-3">
                          <label className="text-[9px] font-mono text-outline block uppercase">Rua *</label>
                          <input 
                            type="text"
                            value={addressObj.rua}
                            onChange={(e) => setAddressObj({ ...addressObj, rua: e.target.value })}
                            placeholder="Ex: Avenida Paulista"
                            className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                            required
                          />
                        </div>

                        <div className="space-y-0.5">
                          <label className="text-[9px] font-mono text-outline block uppercase">Nº *</label>
                          <input 
                            type="text"
                            value={addressObj.numero}
                            onChange={(e) => setAddressObj({ ...addressObj, numero: e.target.value })}
                            placeholder="1000"
                            className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary font-mono text-center"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 min-w-0">
                        <div className="space-y-0.5">
                          <label className="text-[9px] font-mono text-outline block uppercase">Complemento</label>
                          <input 
                            type="text"
                            value={addressObj.complemento}
                            onChange={(e) => setAddressObj({ ...addressObj, complemento: e.target.value })}
                            placeholder="Apt 24"
                            className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                          />
                        </div>

                        <div className="space-y-0.5">
                          <label className="text-[9px] font-mono text-outline block uppercase">Bairro *</label>
                          <input 
                            type="text"
                            value={addressObj.bairro}
                            onChange={(e) => setAddressObj({ ...addressObj, bairro: e.target.value })}
                            placeholder="Ex: Bela Vista"
                            className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                            required
                          />
                        </div>
                      </div>

                      <div className="space-y-0.5">
                        <label className="text-[9px] font-mono text-outline block uppercase">Cidade *</label>
                        <input 
                          type="text"
                          value={addressObj.cidade}
                          onChange={(e) => setAddressObj({ ...addressObj, cidade: e.target.value })}
                          placeholder="São Paulo"
                          className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                          required
                        />
                      </div>
                    </div>

                    {statusMsg && (
                      <p className="text-[10px] font-mono text-primary font-bold">{statusMsg}</p>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="submit"
                        className="py-1.5 bg-primary text-on-primary text-[10px] font-mono font-bold rounded hover:opacity-90 transition-opacity"
                      >
                        SALVAR
                      </button>
                      <button
                        type="button"
                        onClick={() => { setIsEditing(false); setStatusMsg(""); }}
                        className="py-1.5 bg-surface-container-high border border-outline-variant text-[10px] font-mono font-bold text-on-surface rounded hover:opacity-85 transition-colors"
                      >
                        CANCELAR
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* ADMINISTRATIVE SHORTCUT LINK */}
              {currentUser.role === "Administrador" && (
                <button
                  onClick={() => handleActionClick("admin")}
                  className="w-full p-4 bg-secondary/10 border border-secondary/25 hover:bg-secondary/20 hover:border-secondary/50 rounded-xl flex items-center justify-between text-left transition-all cursor-pointer text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Shield className="w-4 h-4 text-secondary" />
                    <div>
                      <span className="font-mono text-[9px] text-secondary font-bold block uppercase tracking-widest">Nível Diretor</span>
                      <span className="text-on-surface font-extrabold">Acessar Console Admin</span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-secondary" />
                </button>
              )}

              {/* MY ORDERS LOG SECTION COOKED AS A DIRECT ROUTE BUTTON */}
              <div className="space-y-3">
                <button
                  onClick={() => {
                    setView("orders-history");
                    handleCloseAnimated();
                  }}
                  className="w-full p-4 bg-primary/10 border border-primary/25 hover:bg-primary/20 hover:border-primary/50 text-primary rounded-xl flex items-center justify-between text-left transition-all cursor-pointer text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <ShoppingBag className="w-4 h-4 text-primary" />
                    <div>
                      <span className="font-mono text-[9px] text-primary font-bold block uppercase tracking-widest">Acompanhar Compras</span>
                      <span className="text-on-surface font-extrabold">Histórico de Pedidos ({activeOrders.length})</span>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-primary animate-pulse" />
                </button>
              </div>

              {/* LOGOUT FOOTER ACTION BUTTON */}
              <div className="pt-4 border-t border-outline-variant/40 text-center">
                <button
                  onClick={() => {
                    logout();
                    handleCloseAnimated();
                  }}
                  className="w-full py-2.5 bg-red-600/10 hover:bg-red-600/20 text-red-400 border border-red-500/25 rounded-xl font-mono text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> ENCERRAR SESSÃO DO PERFIL
                </button>
              </div>

            </div>
          ) : (
            /* DISCONNECTED VIEW */
            <div className="space-y-6 text-center py-10 animate-fade-in">
              <div className="w-16 h-16 bg-neutral-800/80 border border-outline-variant/60 rounded-full flex items-center justify-center mx-auto text-outline relative">
                <User className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h4 className="text-base font-bold text-on-surface uppercase tracking-tight">Perfil Desconectado</h4>
                <p className="text-sm text-on-surface-variant max-w-xs mx-auto leading-relaxed">
                  Para registrar novas modificações, ver especificações e acompanhar seus pedidos, autentique seu perfil.
                </p>
              </div>

              <button
                onClick={() => handleActionClick("auth")}
                className="w-full py-3 bg-primary text-on-primary font-mono text-xs font-bold rounded-xl hover:opacity-95 transition-all cursor-pointer shadow-lg uppercase"
              >
                ENTRAR / CADASTRAR PERFIL
              </button>
            </div>
          )}

        </div>

        {/* Brand visual watermark */}
        <div className="px-6 py-4 border-t border-outline-variant/40 bg-surface-container-lowest text-center">
          <span className="text-[9px] font-mono text-outline uppercase tracking-widest">ELECTRO_PRO SECURITY SYSTEM v2.4</span>
        </div>

      </div>
    </div>
  );
};
