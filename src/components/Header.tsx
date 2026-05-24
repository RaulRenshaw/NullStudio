import React, { useState, useEffect } from "react";
import { useApp } from "../context";
import { Search, ShoppingCart, User, X, Laptop, Smartphone, Headphones, Gamepad, Settings } from "lucide-react";
import { ProfileDrawer } from "./ProfileDrawer";

export const Header: React.FC = () => {
  const {
    currentView,
    setView,
    cart,
    searchQuery,
    setSearchQuery,
    setCategoryFilter,
    recentSearches,
    addRecentSearch,
    currentUser
  } = useApp();

  const [inputVal, setInputVal] = useState(searchQuery);
  const [showDropdown, setShowDropdown] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Synced state with changes
  useEffect(() => {
    setInputVal(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 8) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(inputVal);
    addRecentSearch(inputVal);
    setCategoryFilter(null);
    setView("catalog");
    setShowDropdown(false);
  };

  const selectCategory = (cat: string) => {
    setCategoryFilter(cat);
    setSearchQuery("");
    setInputVal("");
    setView("catalog");
  };

  const handleRecentClick = (search: string) => {
    setInputVal(search);
    setSearchQuery(search);
    setView("catalog");
    setShowDropdown(false);
  };

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 ${
      scrolled 
        ? "bg-[#131313]/90 shadow-lg border-b border-outline-variant/60 backdrop-blur-md" 
        : "bg-[#131313] border-b border-outline-variant/30"
    }`}>
      <div className="flex justify-between items-center w-full px-2 sm:px-4 md:px-8 py-3.5 max-w-7xl mx-auto gap-1">
        
        {/* Logo e links de navegação directos */}
        <div className="flex items-center gap-2 sm:gap-6">
          <button 
            onClick={() => { setView("home"); setCategoryFilter(null); setSearchQuery(""); }}
            className="flex items-center gap-2.5 text-left cursor-pointer hover:opacity-90 transition-opacity shrink-0 group"
            id="header-logo"
          >
            <svg className="w-8 h-8 md:w-9 md:h-9 shrink-0 transition-transform group-hover:scale-105" viewBox="0 0 160 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="cyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00d2ff" />
                  <stop offset="100%" stopColor="#0066ff" />
                </linearGradient>
                <linearGradient id="darkGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3a3a3a" />
                  <stop offset="100%" stopColor="#121212" />
                </linearGradient>
                <linearGradient id="lightGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00f0ff" />
                  <stop offset="100%" stopColor="#00a3ff" />
                </linearGradient>
              </defs>
              <path d="M10,25 L85,45 L45,75 Z" fill="url(#darkGrad)" stroke="#1a1a1a" strokeWidth="1" />
              <path d="M10,25 L45,75 L20,50 Z" fill="#202020" stroke="#1a1a1a" strokeWidth="1" />
              <path d="M45,30 L110,35 L75,65 Z" fill="url(#cyanGrad)" opacity="0.9" />
              <path d="M150,27 L85,73 L90,105 Z" fill="url(#lightGrad)" />
              <path d="M150,27 L105,42 L85,73 Z" fill="url(#cyanGrad)" />
              <path d="M30,48 L55,75 L45,110 Z" fill="url(#lightGrad)" />
              <path d="M30,48 L45,110 L28,70 Z" fill="url(#cyanGrad)" />
              <path d="M85,55 L115,58 L95,90 Z" fill="url(#darkGrad)" />
              <path d="M115,58 L122,80 L95,90 Z" fill="#151515" />
            </svg>
            <div className="flex flex-col text-left leading-none uppercase">
              <span className="font-sans text-base md:text-xl font-black tracking-tight text-white font-extrabold group-hover:text-primary transition-colors">
                VOID
              </span>
              <span className="font-sans text-[7px] md:text-[8px] font-bold tracking-[0.18em] text-gray-400 font-semibold mt-0.5">
                TECHNOLOGY STORE
              </span>
            </div>
          </button>
          
          <nav className="flex items-center gap-2.5 sm:gap-6">
            <button 
              onClick={() => { setView("catalog"); setCategoryFilter(null); setSearchQuery(""); }}
              className={`font-mono text-[11px] sm:text-sm font-bold tracking-wider transition-all cursor-pointer pb-0.5 border-b-2 hover:text-primary shrink-0 ${
                currentView === "catalog" 
                  ? "text-primary border-primary" 
                  : "text-on-surface-variant border-transparent"
              }`}
            >
              CATÁLOGO
            </button>
            {currentUser?.role === "Administrador" && (
              <button 
                onClick={() => setView("admin")}
                className={`font-mono text-[11px] sm:text-sm font-bold tracking-wider transition-all cursor-pointer pb-0.5 border-b-2 hover:text-secondary flex items-center gap-1 sm:gap-1.5 shrink-0 ${
                  currentView === "admin" 
                    ? "text-secondary border-secondary" 
                    : "text-on-surface-variant border-transparent"
                }`}
              >
                <Settings className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-secondary shrink-0" />
                <span className="hidden xs:inline sm:hidden">ADMIN</span>
                <span className="hidden sm:inline">PAINEL ADMIN</span>
                <span className="xs:hidden">ADM</span>
              </button>
            )}
          </nav>
        </div>

        {/* Utilitários da direita: Busca, Perfil, Carrinho */}
        <div className="flex items-center gap-4">
          
          {/* Caixa de Busca Computador */}
          <div className="relative hidden lg:block">
            <form onSubmit={handleSearchSubmit} className="flex items-center bg-surface-container-low border border-outline-variant px-3 py-1.5 rounded-lg focus-within:border-primary transition-all w-60 focus-within:w-72">
              <Search className="text-on-surface-variant w-4 h-4 mr-2" />
              <input
                type="text"
                placeholder="Buscar hardware premium..."
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onFocus={() => setShowDropdown(true)}
                onBlur={() => setTimeout(() => setShowDropdown(false), 2500)}
                className="bg-transparent border-none focus:outline-none text-xs text-on-surface placeholder:text-outline w-full focus:ring-0"
              />
              {inputVal && (
                <button 
                  type="button" 
                  onClick={() => { setInputVal(""); setSearchQuery(""); }}
                  className="p-0.5 hover:bg-surface-variant rounded-full text-on-surface-variant"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            {/* Caixa de sugestão de busca recente */}
            {showDropdown && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-surface-container border border-outline-variant rounded-lg shadow-2xl p-4 z-50 animate-fade-in text-xs leading-relaxed">
                <div className="text-[10px] font-bold text-outline uppercase tracking-wider mb-2 font-mono">Buscas Recentes</div>
                <div className="flex flex-col gap-1.5 mb-3">
                  {recentSearches.map((search, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleRecentClick(search)}
                      className="text-left py-1 px-2 rounded text-xs text-on-surface hover:bg-surface-container-high hover:text-primary transition-colors font-sans"
                    >
                      {search}
                    </button>
                  ))}
                </div>
                <div className="border-t border-outline-variant my-3"></div>
                <div className="text-[10px] font-mono font-bold text-outline uppercase tracking-wider mb-2">Categorias de Destaque</div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <button onClick={() => selectCategory("Computadores")} className="flex items-center gap-1.5 p-1.5 bg-surface-container-low text-on-surface hover:bg-primary/10 hover:text-primary rounded text-left transition-all">
                    <Laptop className="w-3.5 h-3.5" /> Computadores
                  </button>
                  <button onClick={() => selectCategory("Celulares")} className="flex items-center gap-1.5 p-1.5 bg-surface-container-low text-on-surface hover:bg-primary/10 hover:text-primary rounded text-left transition-all">
                    <Smartphone className="w-3.5 h-3.5" /> Celulares
                  </button>
                  <button onClick={() => selectCategory("Áudio")} className="flex items-center gap-1.5 p-1.5 bg-surface-container-low text-on-surface hover:bg-primary/10 hover:text-primary rounded text-left transition-all">
                    <Headphones className="w-3.5 h-3.5" /> Áudio
                  </button>
                  <button onClick={() => selectCategory("Gaming")} className="flex items-center gap-1.5 p-1.5 bg-surface-container-low text-on-surface hover:bg-primary/10 hover:text-primary rounded text-left transition-all">
                    <Gamepad className="w-3.5 h-3.5" /> Gaming
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            
            {/* Alerta de Perfil Administrativo - triggers Profile Drawer */}
            <button 
              onClick={() => setIsProfileOpen(true)}
              className={`p-2 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 ${
                isProfileOpen ? "text-primary font-bold" : "text-on-surface hover:text-primary"
              }`}
              title={currentUser ? `Perfil: ${currentUser.name}` : "Acessar perfil"}
            >
              <User className={`w-5 h-5 ${currentUser ? "text-primary" : "text-on-surface-variant"}`} />
              {currentUser && (
                <span className="text-[10px] font-mono tracking-tight font-black hidden sm:inline uppercase max-w-[80px] truncate">
                  {currentUser.name.split(" ")[0]}
                </span>
              )}
            </button>

            {/* Ícone de Carrinho de Compras */}
            <button 
              onClick={() => setView("cart")}
              className={`p-2 transition-all active:scale-95 relative cursor-pointer flex items-center gap-1.5 ${
                currentView === "cart" ? "text-primary border-b border-primary" : "text-on-surface hover:text-primary"
              }`}
              title="Revisar pedido"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-secondary-container text-white text-[10px] font-bold h-4 w-4 flex items-center justify-center rounded-full animate-pulse">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Slide Out Profile Drawer */}
      <ProfileDrawer isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
    </header>
  );
};
