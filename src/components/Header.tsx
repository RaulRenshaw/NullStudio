import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../context";
import { Search, ShoppingCart, User, Settings } from "lucide-react";

type NavKey = "shop" | "drops" | "support";

export const Header: React.FC = () => {
  const {
    currentView,
    setView,
    cart,
    setSearchQuery,
    setCategoryFilter,
    currentUser,
    setIsProfileOpen,
  } = useApp();

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const navRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const items = useMemo(() => {
    const base: Array<{ key: NavKey; label: string; onClick: () => void; active: boolean }> = [
      {
        key: "shop",
        label: "SHOP",
        onClick: () => {
          setView("catalog");
          setCategoryFilter(null);
          setSearchQuery("");
          window.scrollTo({ top: 0, behavior: "smooth" });
        },
        active: currentView === "catalog",
      },
      {
        key: "drops",
        label: "DROPS",
        onClick: () => {
          setView("home");
          setCategoryFilter(null);
          setSearchQuery("");
          window.scrollTo({ top: 0, behavior: "smooth" });
        },
        active: currentView === "home",
      },
      {
        key: "support",
        label: "SUPPORT",
        onClick: () => {
          setView("shipping-policy");
          window.scrollTo({ top: 0, behavior: "smooth" });
        },
        active: currentView === "shipping-policy" || currentView === "refund-policy" || currentView === "security-data" || currentView === "terms",
      },
    ];

    return base;
  }, [currentUser?.role, currentView, setCategoryFilter, setSearchQuery, setView]);

  const activeKey = items.find((i) => i.active)?.key ?? "drops";
  const [hoverKey, setHoverKey] = useState<NavKey | null>(null);
  const [indicator, setIndicator] = useState({ left: 0, width: 0, visible: false });

  const updateIndicator = (key: NavKey) => {
    const targetKey = key;
    const navEl = navRef.current;
    const itemEl = itemRefs.current[targetKey];
    if (!navEl || !itemEl) return;
    const navRect = navEl.getBoundingClientRect();
    const itemRect = itemEl.getBoundingClientRect();
    setIndicator({
      left: itemRect.left - navRect.left,
      width: itemRect.width,
      visible: true,
    });
  };

  useLayoutEffect(() => {
    updateIndicator(hoverKey || activeKey);
  }, [hoverKey, activeKey, items.length]);

  useEffect(() => {
    const onResize = () => updateIndicator(hoverKey || activeKey);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [hoverKey, activeKey]);

  return (
    <header className="sticky top-0 z-50 h-16 border-b border-[#d8ddd7] bg-[#f3f6f2]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full w-full max-w-7xl items-stretch justify-between gap-2 px-3 sm:gap-3 sm:px-4 md:px-8">
        <button
          onClick={() => {
            setView("home");
            setCategoryFilter(null);
            setSearchQuery("");
          }}
          className="flex items-center text-left"
          id="header-logo"
        >
          <span className="whitespace-nowrap text-[1.85rem] font-extrabold uppercase leading-none tracking-tight text-[#0f3f2e] sm:text-[2rem] md:text-[2.1rem]">VOIDX SÓ</span>
        </button>

        <nav ref={navRef} className="relative hidden h-full items-stretch gap-4 md:flex" onMouseLeave={() => setHoverKey(null)}>
          {indicator.visible ? (
            <span
              className="active-tab pointer-events-none absolute inset-y-0 z-0 bg-[#1A5335] transition-[left,width] duration-700 ease-[cubic-bezier(0.22,0.61,0.36,1)] will-change-[left,width]"
              style={{ left: indicator.left, width: indicator.width }}
            />
          ) : null}
          {items.map((item) => (
            <button
              key={item.key}
              ref={(el) => {
                itemRefs.current[item.key] = el;
              }}
              onMouseEnter={() => setHoverKey(item.key)}
              onClick={item.onClick}
              className={`relative z-10 flex h-full items-center justify-center text-center text-sm font-mono font-bold uppercase tracking-[0.2em] transition-all duration-700 ease-[cubic-bezier(0.22,0.61,0.36,1)] ${
                (hoverKey || activeKey) === item.key
                  ? "active-tab text-white opacity-100"
                  : "w-[110px] px-4 text-[#4d5550] opacity-45 hover:opacity-70"
              }`}
            >
              <span className="block w-full text-center">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="flex h-full items-center gap-1.5 sm:gap-2 md:gap-3">
          {currentUser?.role === "Administrador" ? (
            <button
              onClick={() => {
                setView("admin");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] transition sm:px-4 sm:py-2 sm:text-sm ${
                currentView === "admin"
                  ? "border-[#1A5335] bg-[#1A5335] text-white"
                  : "border-[#bfc5be] bg-[#f6f8f4] text-[#1A5335] hover:border-[#1A5335]"
              }`}
              title="Painel Admin"
            >
              Admin
            </button>
          ) : null}

          <button
            onClick={() => {
              setView("catalog");
            }}
            className="rounded-full p-2 text-[#1A5335] transition hover:bg-[#e8efe8] sm:p-2.5"
            title="Buscar"
          >
            <Search className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>

          <button
            onClick={() => setView("cart")}
            className={`relative rounded-full p-2 transition sm:p-2.5 ${currentView === "cart" ? "text-[#1A5335]" : "text-[#1f3d33] hover:bg-[#e8efe8]"}`}
            title="Carrinho"
          >
            <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
            {cartCount > 0 ? <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#1A5335] text-[10px] font-bold text-white">{cartCount}</span> : null}
          </button>

          <button onClick={() => setIsProfileOpen(true)} className="rounded-full p-2 text-[#1f3d33] transition hover:bg-[#e8efe8] sm:p-2.5" title="Perfil">
            <User className="h-5 w-5 sm:h-6 sm:w-6" />
          </button>

          {currentUser?.role === "Administrador" ? (
            <button onClick={() => setView("admin")} className={`rounded-full p-2 transition sm:p-2.5 ${currentView === "admin" ? "text-[#1A5335]" : "text-[#1f3d33] hover:bg-[#e8efe8]"}`} title="Painel Admin">
              <Settings className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
};
