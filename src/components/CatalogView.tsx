import React, { useState, useMemo, useRef, useEffect, useCallback, memo } from "react";
import { useApp } from "../context";
import { Star, SlidersHorizontal, ShoppingCart, RotateCcw, X, Grid, List, Tag, ArrowRight } from "lucide-react";
import { OptimizedImage } from "./OptimizedImage";
import { useLocation, useNavigate } from "react-router-dom";
import { useSeoMeta } from "../lib/seo";
import { getCategoryConversionCopy } from "../lib/conversionCopy";
import { buildBreadcrumbSchema, buildCollectionPageSchema, useJsonLd } from "../lib/schema";
import { categoryPath } from "../lib/routes";

// ProductCard isolado com memo: evita re-render de toda a grade.
interface ProductCardProps {
  product: any;
  viewMode: "grid" | "list";
  onSelect: (p: any) => void;
  onAddToCart: (p: any) => void;
  onToast: (msg: string) => void;
  onCheckout: () => void;
}

const FractionalStars: React.FC<{ rating?: number; reviewsCount?: number; compact?: boolean }> = ({ rating = 0, reviewsCount, compact = false }) => {
  const safe = Math.max(0, Math.min(5, Number(rating) || 0));
  const display = safe.toFixed(2);
  const starSize = compact ? "h-2.5 w-2.5" : "h-3 w-3";
  return (
    <span className={`bg-primary/10 text-primary border border-primary/20 rounded font-mono font-bold px-1 py-0.5 select-none flex items-center gap-1 shrink-0 ${compact ? "text-[9px]" : "text-[10px]"}`}>
      <span className="relative inline-flex">
        <Star className={`${starSize} text-primary/25`} />
        <span className="absolute inset-0 overflow-hidden" style={{ width: `${(safe / 5) * 100}%` }}>
          <Star className={`${starSize} fill-current text-primary`} />
        </span>
      </span>
      {display}
      {reviewsCount ? ` (${reviewsCount})` : ""}
    </span>
  );
};

const ProductCard = memo(({ product, viewMode, onSelect, onAddToCart, onToast, onCheckout }: ProductCardProps) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const hoverTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const allImages = useMemo(() => [product.image, ...(product.gallery || [])].filter(Boolean), [product.image, product.gallery]);

  const clearPreviewTimer = useCallback(() => {
    if (hoverTimerRef.current) {
      clearInterval(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const startPreview = useCallback(async () => {
    clearPreviewTimer();
    setActiveIdx(0);

    if (product.hoverVideoUrl) {
      const video = videoRef.current;
      if (!video) return;
      try {
        video.currentTime = 0;
        await video.play();
        setIsVideoPlaying(true);
      } catch {
        setIsVideoPlaying(false);
      }
      return;
    }

    if (allImages.length <= 1) return;
    let idx = 0;
    hoverTimerRef.current = setInterval(() => {
      idx = (idx + 1) % allImages.length;
      setActiveIdx(idx);
    }, 900);
  }, [allImages.length, clearPreviewTimer, product.hoverVideoUrl]);

  const stopPreview = useCallback(() => {
    clearPreviewTimer();
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
    setIsVideoPlaying(false);
    setActiveIdx(0);
  }, [clearPreviewTimer]);

  useEffect(() => () => clearPreviewTimer(), [clearPreviewTimer]);

  const handleTapImage = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    // Em mobile (tela pequena), cicla imagens; em desktop, vai para detalhes
    if (window.innerWidth < 768) {
      if (allImages.length <= 1) return;
      setActiveIdx(prev => (prev + 1) % allImages.length);
    } else {
      onSelect(product);
    }
  }, [allImages.length, product, onSelect]);

  if (viewMode === "list") {
    return (
      <div
        onClick={() => onSelect(product)}
        onMouseEnter={() => {
          void startPreview();
        }}
        onMouseLeave={stopPreview}
        onMouseMove={(e) => {
          const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          (e.currentTarget as HTMLDivElement).style.setProperty("--mx", `${x}px`);
          (e.currentTarget as HTMLDivElement).style.setProperty("--my", `${y}px`);
        }}
        className="group bg-surface-container border border-outline-variant/60 rounded-xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-5 transition-all hover:border-outline cursor-pointer min-w-0"
        style={{ ["--mx" as any]: "50%", ["--my" as any]: "50%" }}
      >
        <div className="flex gap-3 items-center min-w-0">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-surface-low rounded-lg p-1.5 sm:p-2 overflow-hidden shrink-0 flex items-center justify-center relative">
            <OptimizedImage
              src={allImages[activeIdx] || product.image}
              alt={product.name}
              className={`max-w-full max-h-full transition-opacity duration-300 ${isVideoPlaying ? "opacity-0" : "opacity-100"}`}
              objectFit="contain"
              skeletonClassName="w-16 h-16 rounded-lg"
            />
            {product.hoverVideoUrl ? (
              <video
                ref={videoRef}
                src={product.hoverVideoUrl}
                muted
                loop
                playsInline
                preload="metadata"
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${isVideoPlaying ? "opacity-100" : "opacity-0"}`}
              />
            ) : null}
            {product.discount && <span className="absolute left-1 top-1 bg-red-600 text-white text-[8px] font-bold px-1 rounded font-mono">{product.discount}</span>}
          </div>
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[10px] font-mono font-bold text-primary uppercase truncate">{product.category}</span>
              {product.rating ? <FractionalStars rating={product.rating} reviewsCount={product.reviewsCount} compact /> : null}
              <span className="text-[9px] bg-surface-container-high border border-outline-variant rounded font-mono font-bold px-1 select-none text-on-surface-variant shrink-0">{product.soldCount || 0} vendidos</span>
            </div>
            <h3 className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors leading-snug line-clamp-1 min-w-0">{product.name}</h3>
            <p className="text-xs text-on-surface-variant font-mono line-clamp-1 leading-snug">{product.subtitle || product.description}</p>
          </div>
        </div>
        <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-6 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-outline-variant/30 shrink-0">
          <div className="text-right font-mono">
            {product.originalPrice && <span className="text-[10px] text-on-surface-variant line-through block leading-none mb-0.5">R${product.originalPrice.toFixed(2).replace('.', ',')}</span>}
            <span className="font-bold text-sm sm:text-base text-on-surface leading-none">R${product.price.toFixed(2).replace('.', ',')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={(e) => { e.stopPropagation(); onAddToCart(product); onToast(`Produto "${product.name}" adicionado ao carrinho.`); }}
              className="px-2.5 sm:px-3 py-2 bg-white/10 border border-white/20 text-white text-xs font-bold font-mono rounded-lg transition-all hover:bg-white/20 flex items-center gap-1">
              <ShoppingCart className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Adicionar</span>
            </button>
            <button onClick={(e) => { e.stopPropagation(); onSelect(product); }}
              className="px-3 sm:px-4 py-2 bg-white hover:bg-white/90 text-black text-xs font-bold font-mono rounded-lg transition-all flex items-center gap-1.5">
              <ArrowRight className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Comprar</span><span className="sm:hidden">BUY</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => onSelect(product)}
      onMouseEnter={() => {
        void startPreview();
      }}
      onMouseLeave={stopPreview}
      onMouseMove={(e) => {
        const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        (e.currentTarget as HTMLDivElement).style.setProperty("--mx", `${x}px`);
        (e.currentTarget as HTMLDivElement).style.setProperty("--my", `${y}px`);
      }}
      className="product-card-premium group relative flex flex-col min-w-0 bg-surface-container border border-outline-variant/60 rounded-xl overflow-hidden transition-all hover:border-outline cursor-pointer"
      style={{ ["--mx" as any]: "50%", ["--my" as any]: "50%" }}
    >
      <div className="flex flex-col min-w-0">
        <div className="aspect-square overflow-hidden relative" onClick={handleTapImage}>
          <OptimizedImage
            src={allImages[activeIdx] || product.image}
            alt={product.name}
            className={`w-full h-full transition-all duration-300 ${isVideoPlaying ? "opacity-0" : "opacity-100"}`}
            objectFit="cover"
            skeletonClassName="w-full h-full"
          />
          {product.hoverVideoUrl ? (
            <video
              ref={videoRef}
              src={product.hoverVideoUrl}
              muted
              loop
              playsInline
              preload="metadata"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${isVideoPlaying ? "opacity-100" : "opacity-0"}`}
            />
          ) : null}

          {/* Badge de desconto */}
          {product.discount && <span className="absolute left-3 top-3 z-10 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">{product.discount}</span>}

          {/* Botoes prev/next: sempre visiveis no mobile, hover no desktop */}
          {allImages.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); if (hoverTimerRef.current) clearInterval(hoverTimerRef.current); setActiveIdx(prev => (prev - 1 + allImages.length) % allImages.length); }}
                className="absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-black/75 border border-white/10 text-white text-base sm:text-lg flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black transition-all duration-200 z-20"
              >‹</button>
              <button
                onClick={(e) => { e.stopPropagation(); if (hoverTimerRef.current) clearInterval(hoverTimerRef.current); setActiveIdx(prev => (prev + 1) % allImages.length); }}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-black/75 border border-white/10 text-white text-base sm:text-lg flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black transition-all duration-200 z-20"
              >›</button>
            </>
          )}

          {/* Dots indicadores: sempre visiveis no mobile, hover no desktop */}
          {allImages.length > 1 && (
            <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-10">
              {allImages.map((_, i) => (
                <span key={i} className={`h-1 rounded-full transition-all ${i === activeIdx ? "bg-primary w-3" : "bg-white/30 w-1"}`} />
              ))}
            </div>
          )}

          {/* Overlay de acoes: so desktop */}
          <div className="hidden sm:flex absolute inset-x-0 bottom-0 flex-col gap-1.5 p-2.5 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-8">
            <button
              onClick={(e) => { e.stopPropagation(); onSelect(product); }}
              className="w-full py-2 bg-primary text-on-primary rounded-lg text-[10px] font-black font-mono uppercase tracking-widest flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-95 transition-all shadow-lg"
            >
              <ArrowRight className="w-3.5 h-3.5 shrink-0" /> Compre Agora
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); onAddToCart(product); onToast(`Produto "${product.name}" adicionado ao carrinho.`); }}
              className="w-full py-1.5 bg-white/10 border border-white/20 text-white rounded-lg text-[10px] font-bold font-mono uppercase tracking-widest flex items-center justify-center gap-1 hover:bg-white/20 transition-all"
            >
              <ShoppingCart className="w-3 h-3" /> Adicionar
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 px-2.5 sm:px-3 pt-2.5 pb-1 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[10px] font-mono font-bold text-primary uppercase tracking-wider truncate">{product.category}</span>
            {product.rating ? <FractionalStars rating={product.rating} reviewsCount={product.reviewsCount} compact /> : null}
            <span className="text-[9px] bg-surface-container-high border border-outline-variant rounded font-mono font-bold px-1 py-0.5 text-on-surface-variant select-none shrink-0">{product.soldCount || 0} vendidos</span>
          </div>
          <h3 className="font-bold text-xs sm:text-sm text-on-surface group-hover:text-primary transition-colors leading-snug line-clamp-2 min-w-0">{product.name}</h3>
          {product.subtitle && <p className="text-[10px] text-on-surface-variant font-mono line-clamp-1 leading-snug">{product.subtitle}</p>}
        </div>
      </div>

      <div className="flex items-center justify-between px-2.5 sm:px-3 pb-2.5 pt-2 mt-auto border-t border-outline-variant/20 min-w-0 gap-2">
        <div className="font-mono min-w-0">
          {product.originalPrice && <span className="text-[10px] text-on-surface-variant line-through block leading-none mb-0.5">R${product.originalPrice.toFixed(2).replace('.', ',')}</span>}
          <span className="font-bold text-sm sm:text-base text-on-surface leading-none">R${product.price.toFixed(2).replace('.', ',')}</span>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onAddToCart(product); onToast(`Produto "${product.name}" adicionado ao carrinho.`); }}
          className="shrink-0 flex items-center gap-1 px-2.5 sm:px-3 py-2 bg-primary text-on-primary rounded-xl cursor-pointer hover:bg-opacity-90 active:scale-95 transition-all text-[10px] sm:text-[11px] font-bold font-mono">
          <ShoppingCart className="w-3.5 h-3.5 shrink-0" /> ADICIONAR
        </button>
      </div>
    </div>
  );
});
ProductCard.displayName = "ProductCard";

// CatalogView principal.
export const CatalogView: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    products, categories, addToCart, selectProduct,
    categoryFilter, setCategoryFilter,
    searchQuery, setSearchQuery,
    priceRange, setPriceRange,
    manufacturers, toggleManufacturer,
    resetFilters, activeFilterCount,
    setView
  } = useApp();

  const [sortOption, setSortOption] = useState("Featured");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const isSearchPage = location.pathname.startsWith("/busca");

  useSeoMeta({
    title: isSearchPage
      ? "Busca"
      : categoryFilter
        ? categoryFilter
        : "Catálogo",
    description: isSearchPage
      ? `Resultados de busca em VOID Shop para "${searchQuery.trim() || "produtos"}".`
      : categoryFilter
        ? `Encontre ${categoryFilter.toLowerCase()} com curadoria, comparação e compra rápida.`
        : "Explore o catálogo da VOID Shop com periféricos, acessórios e tecnologia para setup e produtividade.",
    canonicalPath: location.pathname,
    noIndex: isSearchPage,
    type: "website",
  });

  const availableManufacturers = ["AeroSystems", "Titan Labs", "Vertex Core", "Sonic Acoustic", "LogiTech"];

  // Filtragem memoizada
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        if (!product.name.toLowerCase().includes(q) && !product.description.toLowerCase().includes(q) && !product.category.toLowerCase().includes(q) && !(product.tag?.toLowerCase().includes(q))) return false;
      }
      if (categoryFilter && product.category !== categoryFilter) return false;
      if (product.price > priceRange) return false;
      if (manufacturers.length > 0) {
        const matched = manufacturers.some(m => {
          const ml = m.toLowerCase();
          if (ml === "aerosystems") return product.name.toLowerCase().includes("aero") || product.name.toLowerCase().includes("zenith");
          if (ml === "titan labs") return product.name.toLowerCase().includes("titan") || product.name.toLowerCase().includes("phantom");
          if (ml === "vertex core") return product.name.toLowerCase().includes("vertex") || product.name.toLowerCase().includes("quantum");
          if (ml === "sonic acoustic") return product.name.toLowerCase().includes("sonic") || product.name.toLowerCase().includes("master");
          if (ml === "logitech") return product.name.toLowerCase().includes("logi") || product.name.toLowerCase().includes("glide") || product.name.toLowerCase().includes("core");
          return true;
        });
        if (!matched) return false;
      }
      return true;
    });
  }, [products, searchQuery, categoryFilter, priceRange, manufacturers]);

  const sortedProducts = useMemo(() => {
    const list = [...filteredProducts];
    if (sortOption === "Price_Asc") return list.sort((a, b) => a.price - b.price);
    if (sortOption === "Price_Desc") return list.sort((a, b) => b.price - a.price);
    if (sortOption === "Ratings") return list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    return list;
  }, [filteredProducts, sortOption]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const triggerAddedToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  }, []);

  const handleAddToCart = useCallback((p: any) => addToCart(p, 1), [addToCart]);
  const handleCheckout = useCallback(() => setView("cart"), [setView]);

  // Contagens por categoria memoizadas
  const categoryCounts = useMemo(() =>
    Object.fromEntries(categories.map(cat => [cat.name, products.filter(p => p.category === cat.name).length]))
  , [categories, products]);
  const categoryCopy = useMemo(() => getCategoryConversionCopy(categoryFilter), [categoryFilter]);
  const canonicalCategorySlug = categoryFilter ? categories.find((cat) => cat.name === categoryFilter)?.slug || categoryFilter.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-") : null;
  const goToCategory = useCallback((slug: string | null) => {
    if (!slug) setCategoryFilter(null);
    navigate(slug ? categoryPath(slug) : "/catalogo");
  }, [navigate, setCategoryFilter]);
  const jumpToProducts = useCallback(() => {
    document.getElementById("catalog-products")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
  useEffect(() => {
    if (location.pathname === "/catalogo" && categoryFilter) setCategoryFilter(null);
  }, [categoryFilter, location.pathname, setCategoryFilter]);
  useJsonLd(
    "catalog-breadcrumb",
    buildBreadcrumbSchema([
      { name: "Home", url: "/" },
      { name: "Catálogo", url: "/catalogo" },
      ...(categoryFilter && canonicalCategorySlug ? [{ name: categoryFilter, url: categoryPath(canonicalCategorySlug) }] : []),
    ]),
  );
  useJsonLd(
    "catalog-collection",
    buildCollectionPageSchema({
      name: categoryFilter ? `${categoryFilter} | VOID Shop` : "Catálogo VOID Shop",
      description: categoryFilter
        ? `Encontre ${categoryFilter.toLowerCase()} com curadoria, comparação e compra rápida.`
        : "Explore o catálogo da VOID Shop com periféricos, acessórios e tecnologia para setup e produtividade.",
      url: location.pathname,
    }),
  );

  return (
    <div className="bg-background text-on-surface select-none py-10 max-w-7xl mx-auto px-4 md:px-8 leading-relaxed">

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-surface border border-primary px-5 py-3 rounded-lg shadow-2xl flex items-center gap-2 animate-slide-in font-mono text-xs">
          <span className="h-2 w-2 bg-primary rounded-full animate-ping" />
          <span>{toastMessage}</span>
        </div>
      )}

      <section className="mb-8 overflow-hidden rounded-3xl border border-outline-variant/70 bg-[linear-gradient(135deg,rgba(26,83,53,0.18),rgba(7,17,13,0.95))] p-6 md:p-8 shadow-[0_18px_60px_rgba(0,0,0,0.22)]">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div className="space-y-4">
            <p className="text-[10px] font-mono font-bold uppercase tracking-[0.24em] text-primary">{categoryCopy.eyebrow}</p>
            <h1 className="text-3xl font-black uppercase tracking-tight text-white md:text-5xl">
              {categoryCopy.title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#d2e9df] md:text-base">
              {categoryCopy.description}
            </p>
            <ul className="grid gap-2 text-sm text-[#edf8f3] md:grid-cols-3">
              {categoryCopy.bullets.map((bullet) => (
                <li key={bullet} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  {bullet}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-3 pt-1">
              <button onClick={jumpToProducts} className="rounded-xl bg-primary px-5 py-3 text-xs font-black uppercase tracking-wider text-on-primary hover:opacity-95">
                {categoryCopy.primaryCta}
              </button>
              <button onClick={() => setView("support")} className="rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-xs font-black uppercase tracking-wider text-white hover:bg-white/10">
                {categoryCopy.secondaryCta}
              </button>
            </div>
          </div>
          <div className="grid gap-3 rounded-2xl border border-white/10 bg-black/20 p-4 md:grid-cols-3 lg:grid-cols-1">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#a8d7c0]">Confiança</p>
              <p className="mt-1 text-sm font-semibold text-white">Compra segura, suporte humano e entrega pensada para o Brasil.</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#a8d7c0]">Conversão</p>
              <p className="mt-1 text-sm font-semibold text-white">Compare, filtre e vá direto para o produto que resolve sua necessidade.</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#a8d7c0]">Escolha</p>
              <p className="mt-1 text-sm font-semibold text-white">Menos fricção para decidir. Mais clareza para comprar com confiança.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Cabecalho */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">CATALOGO DE HARDWARE</h1>
          <p className="text-sm text-on-surface-variant">
            Exibindo {sortedProducts.length} itens premium {categoryFilter ? `na categoria ${categoryFilter}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Busca Desktop */}
          <div className="hidden md:flex items-center gap-2 bg-surface-container border border-outline-variant rounded-lg px-3 py-2 focus-within:border-primary transition-colors">
            <Tag className="w-4 h-4 text-outline shrink-0" />
            <input
              type="search"
              placeholder="Buscar hardware..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="bg-transparent text-sm text-on-surface placeholder-outline focus:outline-none w-44 font-sans"
            />
            {searchQuery && <button onClick={() => setSearchQuery("")} className="text-outline hover:text-white"><X className="w-3.5 h-3.5" /></button>}
          </div>
          {/* Toggle visualizacao */}
          <button onClick={() => setViewMode("grid")} className={`p-2 rounded-lg border transition-all ${viewMode === "grid" ? "bg-primary text-on-primary border-primary" : "bg-surface-container border-outline-variant text-outline hover:text-white"}`} title="Formato em Grade">
            <Grid className="w-4 h-4" />
          </button>
          <button onClick={() => setViewMode("list")} className={`p-2 rounded-lg border transition-all ${viewMode === "list" ? "bg-primary text-on-primary border-primary" : "bg-surface-container border-outline-variant text-outline hover:text-white"}`} title="Formato em Lista">
            <List className="w-4 h-4" />
          </button>
          <label className="text-xs uppercase font-mono text-outline hidden md:block">Ordenar Por:</label>
          <select value={sortOption} onChange={e => setSortOption(e.target.value)}
            className="bg-surface-container border border-outline-variant text-[13px] text-on-surface px-3 py-1.5 rounded-lg focus:outline-none focus:border-primary font-mono cursor-pointer">
            <option value="Featured">Blueprints em Destaque</option>
            <option value="Price_Asc">Preco: Menor para Maior</option>
            <option value="Price_Desc">Preco: Maior para Menor</option>
            <option value="Ratings">Melhores Avaliacoes</option>
          </select>
        </div>
      </div>

      {/* Mobile Category Scroller */}
      <div className="lg:hidden mb-6 -mx-4 px-4 overflow-x-auto scrollbar-none flex items-center gap-2 pb-2">
        <button onClick={() => goToCategory(null)} className={`shrink-0 px-4 py-2 rounded-full text-xs font-mono font-bold uppercase transition-all border ${categoryFilter === null ? "bg-[#0f5a3f] text-white border-[#0f5a3f] shadow-lg shadow-[#0f5a3f]/20" : "bg-surface-container border-outline-variant/60 text-black hover:bg-[#0f5a3f] hover:text-white hover:border-[#0f5a3f]"}`}>Todas</button>
        {categories.map(cat => (
          <button key={cat.id} onClick={() => goToCategory(cat.slug)} className={`shrink-0 px-4 py-2 rounded-full text-xs font-mono font-bold uppercase transition-all border ${categoryFilter === cat.name ? "bg-[#0f5a3f] text-white border-[#0f5a3f] shadow-lg shadow-[#0f5a3f]/20" : "bg-surface-container border-outline-variant/60 text-black hover:bg-[#0f5a3f] hover:text-white hover:border-[#0f5a3f]"}`}>{cat.name}</button>
        ))}
      </div>

      {/* Mobile Filter Bar */}
      <div className="sticky top-[calc(64px+env(safe-area-inset-top))] z-30 lg:hidden mb-6 flex items-center justify-between gap-3 rounded-xl border border-outline-variant/60 bg-surface-container-low/95 p-3 shadow-xl backdrop-blur-md">
        <button onClick={() => setMobileFiltersOpen(true)} className="flex items-center gap-2 px-4 py-2.5 bg-surface-container-high border border-outline-variant/50 rounded-lg text-xs font-mono font-bold text-white cursor-pointer hover:bg-surface-container-highest transition-colors">
          <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
          FILTROS {activeFilterCount > 0 && `(${activeFilterCount})`}
        </button>
        <select value={sortOption} onChange={e => setSortOption(e.target.value)} className="min-w-0 max-w-[56vw] bg-surface-container-high border border-outline-variant text-xs text-on-surface px-3 py-2.5 rounded-lg focus:outline-none focus:border-primary font-mono cursor-pointer">
          <option value="Featured">Destaques</option>
          <option value="Price_Asc">Menor Preco</option>
          <option value="Price_Desc">Maior Preco</option>
          <option value="Ratings">Avaliacoes</option>
        </select>
      </div>

      {/* Mobile Filter Sheet */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-[110] lg:hidden flex flex-col justify-end">
          <div onClick={() => setMobileFiltersOpen(false)} className="fixed inset-0 bg-black/85 backdrop-blur-xs" />
          <div className="relative bg-[#1e1e1e] border-t border-outline-variant rounded-t-2xl p-6 space-y-6 max-h-[80vh] overflow-y-auto z-20">
            <div className="flex justify-between items-center border-b border-outline-variant/50 pb-3">
              <span className="font-mono text-xs font-bold uppercase text-white flex items-center gap-1.5"><SlidersHorizontal className="w-4 h-4 text-primary" /> Filtros Avancados</span>
              <div className="flex items-center gap-3">
                {activeFilterCount > 0 && <button onClick={resetFilters} className="text-[10px] font-mono text-error font-bold flex items-center gap-1 hover:underline cursor-pointer"><RotateCcw className="w-3.5 h-3.5" /> Limpar</button>}
                <button onClick={() => setMobileFiltersOpen(false)} className="p-1 hover:bg-[#2e2e2e] rounded-full text-outline hover:text-white"><X className="w-5 h-5" /></button>
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-xs font-mono text-outline uppercase tracking-wider">PRECO MAXIMO</label>
                <span className="font-mono text-xs font-bold text-primary">R${priceRange.toFixed(2).replace('.', ',')}</span>
              </div>
              <input type="range" min="50" max="5000" step="50" value={priceRange} onChange={e => setPriceRange(Number(e.target.value))} className="w-full accent-primary bg-background border border-outline-variant rounded-lg h-2 cursor-pointer" />
              <div className="flex justify-between text-[10px] font-mono text-outline"><span>R$50.00</span><span>R$5,000.00</span></div>
            </div>
            <div className="space-y-3">
              <label className="text-xs font-mono text-outline uppercase tracking-wider block">FABRICANTES</label>
              <div className="grid grid-cols-2 gap-3 pb-2">
                {availableManufacturers.map(m => (
                  <label key={m} className="flex items-center gap-2.5 text-xs text-on-surface hover:text-white cursor-pointer select-none py-1.5">
                    <input type="checkbox" checked={manufacturers.includes(m)} onChange={() => toggleManufacturer(m)} className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary focus:ring-offset-0 bg-background cursor-pointer" />
                    <span className="font-medium font-sans">{m}</span>
                  </label>
                ))}
              </div>
            </div>
            <button onClick={() => setMobileFiltersOpen(false)} className="w-full py-3 bg-primary text-on-primary font-mono text-xs font-bold rounded-xl uppercase tracking-wider text-center">
              Aplicar Filtros ({sortedProducts.length} itens)
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Filtros Desktop */}
        <div className="hidden lg:block space-y-6 lg:sticky lg:top-[calc(64px+1rem)] lg:self-start">
          <div className="bg-surface-container-low border border-outline-variant p-6 rounded-lg space-y-6 lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto">
            <div className="flex items-center justify-between border-b border-outline-variant/50 pb-3">
              <span className="font-mono text-xs font-bold uppercase text-black flex items-center gap-1.5"><SlidersHorizontal className="w-4 h-4 text-primary" /> FILTROS ATIVOS</span>
              {activeFilterCount > 0 && <button onClick={resetFilters} className="text-[10px] font-mono text-error font-bold flex items-center gap-1 hover:underline cursor-pointer"><RotateCcw className="w-3 h-3" /> LIMPAR ({activeFilterCount})</button>}
            </div>
            <div className="space-y-2">
              <label className="text-xs font-mono text-outline uppercase tracking-wider block">CATEGORIAS</label>
              <div className="flex flex-col gap-1.5">
                <button onClick={() => goToCategory(null)} className={`text-left py-1.5 px-3 rounded text-xs font-medium font-sans flex justify-between items-center transition-all ${categoryFilter === null ? "bg-[#0f5a3f]/20 text-[#0f5a3f] border border-[#0f5a3f]/25" : "text-black hover:bg-[#0f5a3f] hover:text-white border border-transparent"}`}>
                  <span>Todas</span><span className="text-[10px] bg-background border border-outline-variant rounded px-1 text-outline">{products.length}</span>
                </button>
                {categories.map(cat => (
                  <button key={cat.id} onClick={() => goToCategory(cat.slug)} className={`text-left py-1.5 px-3 rounded text-xs font-medium font-sans flex justify-between items-center transition-all ${categoryFilter === cat.name ? "bg-[#0f5a3f]/20 text-[#0f5a3f] border border-[#0f5a3f]/25" : "text-black hover:bg-[#0f5a3f] hover:text-white border border-transparent"}`}>
                    <span>{cat.name}</span><span className="text-[10px] bg-background border border-outline-variant rounded px-1 text-outline">{categoryCounts[cat.name] || 0}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-xs font-mono text-outline uppercase tracking-wider">PRECO MAXIMO</label>
                <span className="font-mono text-xs font-bold text-primary">R${priceRange.toFixed(2).replace('.', ',')}</span>
              </div>
              <input type="range" min="50" max="5000" step="50" value={priceRange} onChange={e => setPriceRange(Number(e.target.value))} className="w-full accent-primary bg-background border border-outline-variant rounded-lg h-2 cursor-pointer" />
              <div className="flex justify-between text-[10px] font-mono text-outline"><span>R$50.00</span><span>R$5,000.00</span></div>
            </div>
            <div className="space-y-3">
              <label className="text-xs font-mono text-outline uppercase tracking-wider block">FABRICANTES</label>
              <div className="space-y-2">
                {availableManufacturers.map(m => (
                  <label key={m} className="flex items-center gap-2.5 text-xs text-on-surface hover:text-white cursor-pointer select-none">
                    <input type="checkbox" checked={manufacturers.includes(m)} onChange={() => toggleManufacturer(m)} className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary focus:ring-offset-0 bg-background cursor-pointer" />
                    <span className="font-medium font-sans">{m}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Grade/Lista de Produtos */}
        <div id="catalog-products" className="lg:col-span-3">
          {sortedProducts.length === 0 ? (
            <div className="bg-surface-container border border-outline-variant rounded-lg p-16 text-center space-y-4">
              <X className="w-12 h-12 text-outline mx-auto stroke-1" />
              <h2 className="text-xl font-bold">Nenhum hardware encontrado</h2>
              <p className="text-xs sm:text-sm text-on-surface-variant max-w-sm mx-auto">
                Nao localizamos dispositivos com as especificacoes indicadas. Tente ajustar os filtros.
              </p>
              <button onClick={resetFilters} className="px-5 py-2.5 bg-primary text-on-primary text-xs font-mono font-bold rounded-lg hover:opacity-90 transition-all cursor-pointer">
                LIMPAR FILTROS
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
              {sortedProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  viewMode="grid"
                  onSelect={selectProduct}
                  onAddToCart={handleAddToCart}
                  onToast={triggerAddedToast}
                  onCheckout={handleCheckout}
                />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              {sortedProducts.map(product => (
                <ProductCard
                  key={product.id}
                  product={product}
                  viewMode="list"
                  onSelect={selectProduct}
                  onAddToCart={handleAddToCart}
                  onToast={triggerAddedToast}
                  onCheckout={handleCheckout}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
