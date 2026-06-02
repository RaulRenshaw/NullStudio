import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../context";
import { Search, ShoppingCart, User, Settings, X, Menu } from "lucide-react";
import { categoryPath } from "../lib/routes";

type NavKey = "shop" | "drops" | "blog" | "support";

export const Header: React.FC = () => {
  const {
    currentView,
    setView,
    products,
    categories,
    cart,
    searchQuery,
    setSearchQuery,
    setCategoryFilter,
    selectProduct,
    currentUser,
    setIsProfileOpen,
  } = useApp();

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const navigate = useNavigate();
  const navRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const lastScrollYRef = useRef(0);

  const items = useMemo(() => {
    const base: Array<{ key: NavKey; label: string; onClick: () => void; active: boolean }> = [
      {
        key: "shop",
        label: "LOJA",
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
        label: "DESTAQUES",
        onClick: () => {
          setView("home");
          setCategoryFilter(null);
          setSearchQuery("");
          window.scrollTo({ top: 0, behavior: "smooth" });
        },
        active: currentView === "home",
      },
      {
        key: "blog",
        label: "BLOG",
        onClick: () => {
          setView("blog");
          window.scrollTo({ top: 0, behavior: "smooth" });
        },
        active: currentView === "blog",
      },
      {
        key: "support",
        label: "CONTATO",
        onClick: () => {
          setView("support");
          window.scrollTo({ top: 0, behavior: "smooth" });
        },
        active: currentView === "support",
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

  useEffect(() => {
    if (!searchOpen) return;
    searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    const onScroll = () => {
      if (mobileMenuOpen) return;
      const y = window.scrollY;
      const delta = y - lastScrollYRef.current;
      if (y < 24) {
        setHeaderHidden(false);
      } else if (delta > 6) {
        setHeaderHidden(true);
      } else if (delta < -4) {
        setHeaderHidden(false);
      }
      lastScrollYRef.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mobileMenuOpen]);

  const normalizedSearch = searchQuery.trim().toLowerCase();
  const productSuggestions = useMemo(() => {
    if (normalizedSearch.length < 2) return [];
    return products
      .filter((product) => {
        const haystack = `${product.name} ${product.category} ${product.tag || ""}`.toLowerCase();
        return haystack.includes(normalizedSearch);
      })
      .slice(0, 5);
  }, [normalizedSearch, products]);

  const categorySuggestions = useMemo(() => {
    if (normalizedSearch.length < 2) return [];
    return categories
      .filter((category) => category.name.toLowerCase().includes(normalizedSearch))
      .slice(0, 3);
  }, [categories, normalizedSearch]);

  const showSuggestions = searchOpen && searchFocused && normalizedSearch.length >= 2 && (productSuggestions.length > 0 || categorySuggestions.length > 0);

  const goToProduct = (product: any) => {
    setSearchQuery(product.name);
    setSearchOpen(false);
    setSearchFocused(false);
    selectProduct(product);
  };

  const goToCategory = (categoryName: string) => {
    setCategoryFilter(categoryName);
    setSearchQuery("");
    setSearchOpen(false);
    setSearchFocused(false);
    setView("catalog");
    const matchedCategory = categories.find((category) => category.name === categoryName);
    navigate(matchedCategory ? categoryPath(matchedCategory.slug) : "/catalogo");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
    <header className={`fixed inset-x-0 top-0 z-50 h-16 overflow-visible border-b border-[#d8ddd7] bg-[#f3f6f2]/95 backdrop-blur-sm transition-transform duration-300 ${headerHidden ? "-translate-y-full" : "translate-y-0"}`}>
      <div className="relative mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-1 overflow-visible px-2 sm:gap-3 sm:px-4 md:px-8">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-[#1A5335] transition hover:bg-[#e8efe8] md:hidden"
          title="Abrir menu"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        {/* Logo: centralizada no mobile e desloca para a esquerda quando a busca abre */}
        <button
          onClick={() => {
            setView("home");
            setCategoryFilter(null);
            setSearchQuery("");
          }}
          className={`absolute flex h-10 shrink-0 items-center transition-all duration-300 ease-out md:static md:left-auto md:translate-x-0 ${
            searchOpen
              ? "left-20 -translate-x-1/2"
              : "left-24 -translate-x-1/2"
          }`}
          id="header-logo"
        >
          <span className="whitespace-nowrap text-[1.35rem] font-extrabold uppercase leading-none tracking-tight text-[#0f3f2e] sm:text-[2rem] md:text-[2.1rem]">VOIDX</span>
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

        <div className="flex h-full min-w-0 items-center gap-1 sm:gap-2 md:gap-3">
          {currentUser?.role === "Administrador" ? (
            <button
              onClick={() => {
                setView("admin");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`hidden rounded-full border px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] transition sm:inline-flex sm:px-4 sm:py-2 sm:text-sm ${
                currentView === "admin"
                  ? "border-[#1A5335] bg-[#1A5335] text-white"
                  : "border-[#bfc5be] bg-[#f6f8f4] text-[#1A5335] hover:border-[#1A5335]"
              }`}
              title="Painel Admin"
            >
              Admin
            </button>
          ) : null}

          <div className="relative flex min-w-0 items-center">
            <div
              className={`flex items-center overflow-hidden rounded-full border border-[#d8ddd7] bg-[#f6f8f4] text-[#1A5335] transition-all duration-300 ${
                searchOpen ? "w-[132px] min-[390px]:w-[160px] sm:w-[260px]" : "w-9 border-transparent bg-transparent sm:w-11"
              }`}
            >
              <button
                type="button"
                onClick={() => setSearchOpen((open) => !open)}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full transition hover:bg-[#e8efe8] sm:h-11 sm:w-11"
                title="Buscar"
              >
                <Search className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>

              {searchOpen ? (
                <>
                  <input
                    ref={searchInputRef}
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    onFocus={() => setSearchFocused(true)}
                    onBlur={() => window.setTimeout(() => setSearchFocused(false), 120)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setSearchOpen(false);
                      if (event.key === "Enter") {
                        if (productSuggestions[0]) {
                          goToProduct(productSuggestions[0]);
                          return;
                        }
                        setView("catalog");
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }
                    }}
                    placeholder="Pesquisar..."
                    className="min-w-0 flex-1 bg-transparent pr-1 text-sm font-medium text-[#143d2b] placeholder:text-[#7f8a84] focus:outline-none"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#58635d] transition hover:bg-[#e8efe8] hover:text-[#1A5335]"
                      title="Limpar busca"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                </>
              ) : null}
            </div>
            {showSuggestions ? (
              <div className="absolute right-0 top-[calc(100%+10px)] z-[80] w-[min(88vw,360px)] overflow-hidden rounded-2xl border border-[#d8ddd7] bg-[#fbfcf8] shadow-[0_18px_50px_rgba(15,63,46,0.18)]">
                {productSuggestions.length > 0 ? (
                  <div className="p-2">
                    <p className="px-2 pb-1 pt-1 text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#7f8a84]">Produtos</p>
                    {productSuggestions.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => goToProduct(product)}
                        className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-[#eef5f0]"
                      >
                        <img src={product.image} alt={product.name} className="h-11 w-11 shrink-0 rounded-lg border border-[#d8ddd7] object-cover" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold text-[#143d2b]">{product.name}</span>
                          <span className="block truncate text-[11px] font-medium uppercase tracking-[0.08em] text-[#1A5335]">{product.category}</span>
                        </span>
                        <span className="shrink-0 text-xs font-bold text-[#1A5335]">R${product.price.toFixed(2).replace(".", ",")}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                {categorySuggestions.length > 0 ? (
                  <div className="border-t border-[#d8ddd7] p-2">
                    <p className="px-2 pb-1 pt-1 text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-[#7f8a84]">Categorias</p>
                    <div className="flex flex-wrap gap-2 px-2 pb-1">
                      {categorySuggestions.map((category) => (
                        <button
                          key={category.id}
                          type="button"
                          onMouseDown={(event) => event.preventDefault()}
                          onClick={() => goToCategory(category.name)}
                          className="rounded-full border border-[#cdd7cf] bg-[#eef5f0] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#1A5335] transition hover:border-[#1A5335]"
                        >
                          {category.name}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <button
            onClick={() => setView("cart")}
            className={`relative rounded-full p-1.5 transition sm:p-2.5 ${currentView === "cart" ? "text-[#1A5335]" : "text-[#1f3d33] hover:bg-[#e8efe8]"}`}
            title="Carrinho"
          >
            <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
            {cartCount > 0 ? <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#1A5335] text-[10px] font-bold text-white">{cartCount}</span> : null}
          </button>

          <button
            onClick={() => setIsProfileOpen(true)}
            className="flex items-center gap-1.5 rounded-full px-2 py-1.5 text-[#1f3d33] transition hover:bg-[#e8efe8] sm:gap-2 sm:px-3 sm:py-2"
            title={currentUser ? `Perfil: ${currentUser.name}` : "Perfil"}
          >
            <User className="h-5 w-5 sm:h-6 sm:w-6" />
            {currentUser ? (
              <span className="hidden max-w-[84px] truncate text-[11px] font-bold leading-none text-[#1A5335] min-[390px]:max-w-[110px] sm:inline sm:max-w-[160px] sm:text-xs">
                {currentUser.name}
              </span>
            ) : null}
          </button>

          {currentUser?.role === "Administrador" ? (
            <button onClick={() => setView("admin")} className={`rounded-full p-2 transition sm:p-2.5 ${currentView === "admin" ? "text-[#1A5335]" : "text-[#1f3d33] hover:bg-[#e8efe8]"}`} title="Painel Admin">
              <Settings className="h-5 w-5 sm:h-6 sm:w-6" />
            </button>
          ) : null}
        </div>
      </div>
    </header>
    {mobileMenuOpen ? (
      <div className="fixed inset-0 z-[120] md:hidden">
        <button className="absolute inset-0 bg-black/45" onClick={() => setMobileMenuOpen(false)} aria-label="Fechar menu" />
        <aside className="absolute left-0 top-0 h-full w-[82vw] max-w-[320px] border-r border-[#d8ddd7] bg-[#f3f6f2] p-5 shadow-2xl">
          <div className="mb-5 flex items-center justify-between">
            <span className="text-lg font-extrabold tracking-tight text-[#0f3f2e]">VOIDX</span>
            <button className="rounded-full p-2 text-[#1A5335] hover:bg-[#e8efe8]" onClick={() => setMobileMenuOpen(false)} aria-label="Fechar menu">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="space-y-2">
            {items.map((item) => (
              <button
                key={`mobile-${item.key}`}
                onClick={() => {
                  item.onClick();
                  setMobileMenuOpen(false);
                }}
                className={`w-full rounded-xl px-4 py-3 text-left text-sm font-bold uppercase tracking-[0.14em] ${
                  item.active ? "bg-[#1A5335] text-white" : "text-[#1f3d33] hover:bg-[#e8efe8]"
                }`}
              >
                {item.label}
              </button>
            ))}
            {currentUser?.role === "Administrador" ? (
              <button
                onClick={() => {
                  setView("admin");
                  setMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={`w-full rounded-xl px-4 py-3 text-left text-sm font-bold uppercase tracking-[0.14em] ${
                  currentView === "admin" ? "bg-[#1A5335] text-white" : "text-[#1f3d33] hover:bg-[#e8efe8]"
                }`}
              >
                ADMIN
              </button>
            ) : null}
          </div>
        </aside>
      </div>
    ) : null}
    </>
  );
};
