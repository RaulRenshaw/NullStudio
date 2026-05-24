import React, { useState } from "react";
import { useApp } from "../context";
import { X, User, Mail, CreditCard, ShoppingBag, Shield, LogOut, CheckCircle, Package, Settings, Edit3, ArrowRight } from "lucide-react";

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
  const [editAddress, setEditAddress] = useState(currentUser?.address || "");
  const [statusMsg, setStatusMsg] = useState("");

  React.useEffect(() => {
    if (currentUser) {
      setEditName(currentUser.name);
      setEditEmail(currentUser.email);
      setEditPhone(currentUser.phone || "");
      setEditAddress(currentUser.address || "");
    }
  }, [currentUser]);

  if (!isOpen) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim() || !editEmail.trim()) {
      setStatusMsg("Campos de cadastro não podem estar vazios.");
      return;
    }
    
    try {
      await updateProfile(editName, editEmail, editPhone, editAddress);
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
    onClose();
  };

  const activeOrders = orders.filter(o => {
    if (!currentUser) return false;
    return o.userId === currentUser.id || o.userEmail === currentUser.email;
  }); // Reads live list from context & transaction checkout filtered by owner

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden leading-relaxed">
      
      {/* Backdrop blur overlay click to close */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-xs transition-opacity cursor-pointer animate-fade-in"
        onClick={onClose}
      />

      {/* Drawer Container Panel: Bottom-Sheet on mobile, Side-Panel on Desktop */}
      <div className="absolute bottom-0 md:top-0 md:bottom-auto md:inset-y-0 right-0 left-0 md:left-auto w-full md:max-w-md bg-surface-container rounded-t-3xl md:rounded-none border-t md:border-t-0 md:border-l border-outline-variant shadow-3xl flex flex-col focus:outline-none max-h-[88vh] md:max-h-full animate-slide-up md:animate-slide-in-right">
        
        {/* Bottom sheet top grab handles for premium mobile aesthetics */}
        <div className="w-14 h-1.5 bg-outline-variant/60 rounded-full mx-auto mt-3.5 mb-1.5 md:hidden shrink-0" />

        {/* Drawer Header Controls */}
        <div className="px-6 py-4 md:py-5 border-b border-outline-variant/60 flex items-center justify-between bg-surface-container-high shrink-0">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            <h3 className="font-display text-sm font-black text-white uppercase tracking-wider">Painel do Perfil</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-[#1f1f1f] border border-outline-variant/50 rounded-lg text-outline hover:text-white transition-all cursor-pointer"
            title="Fechar menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Core Drawer Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          
          {/* USER STATEMENT PROFILE VIEW */}
          {currentUser ? (
            <div className="space-y-6">
              
              {/* Profile Card Summary */}
              <div className="bg-surface-container-low border border-outline-variant/60 p-5 rounded-2xl relative overflow-hidden space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-primary/10 border border-primary/20 text-primary font-display text-lg font-black flex items-center justify-center rounded-full">
                    {currentUser.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="max-w-[180px]">
                    <h4 className="font-extrabold text-white text-sm truncate font-sans leading-tight">{currentUser.name}</h4>
                    <p className="text-[10px] text-outline font-mono truncate">{currentUser.email}</p>
                    {currentUser.phone && <p className="text-[11px] text-primary font-mono mt-1">📞 {currentUser.phone}</p>}
                    {currentUser.address && <p className="text-[11px] text-outline font-sans mt-0.5 max-h-[40px] overflow-hidden text-ellipsis line-clamp-2">📍 {currentUser.address}</p>}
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
                    className="w-full py-1.5 bg-white/5 border border-outline-variant/40 hover:bg-white/10 hover:border-outline-variant text-[11px] font-mono font-bold text-white uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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
                        className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-primary"
                        required
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-outline block uppercase">E-mail</label>
                      <input 
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-primary font-mono text-xs"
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
                        className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-primary font-mono text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-mono text-outline block uppercase">Endereço Completo</label>
                      <textarea 
                        value={editAddress}
                        onChange={(e) => setEditAddress(e.target.value)}
                        placeholder="Ex: Rua das Flores, 123, São Paulo - SP"
                        rows={2}
                        className="w-full bg-surface-container-high border border-outline-variant/60 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-primary font-sans resize-none"
                      />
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
                        className="py-1.5 bg-surface-container-high border border-outline-variant text-[10px] font-mono font-bold text-outline rounded hover:text-white transition-colors"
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
                      <span className="text-white font-extrabold">Acessar Console Admin</span>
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
                    onClose();
                  }}
                  className="w-full p-4 bg-primary/10 border border-primary/25 hover:bg-primary/20 hover:border-primary/50 text-primary hover:text-white rounded-xl flex items-center justify-between text-left transition-all cursor-pointer text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <ShoppingBag className="w-4 h-4 text-primary" />
                    <div>
                      <span className="font-mono text-[9px] text-primary font-bold block uppercase tracking-widest">Acompanhar Compras</span>
                      <span className="text-white font-extrabold">Histórico de Pedidos ({activeOrders.length})</span>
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
                    onClose();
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
                <h4 className="text-base font-bold text-white uppercase tracking-tight">Perfil Desconectado</h4>
                <p className="text-xs text-on-surface-variant max-w-xs mx-auto leading-relaxed">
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
