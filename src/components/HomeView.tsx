import React, { useState, useEffect, useCallback, memo, useMemo } from "react";
import { useApp } from "../context";
import { Timer, ArrowRight, Star, ShoppingCart, ShieldCheck, Mail, Flame, Sparkles, Truck, Heart, Lock, HelpCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { OptimizedImage } from "./OptimizedImage";
import { optimizeImageUrl } from "../lib/image";

// ─── Sub-componentes memoizados para evitar re-renders ────────────────────────

// TrustBadges não depende de props dinâmicas — renderiza 1x
const TrustBadges = memo(() => (
  <section className="px-6 md:px-8 max-w-7xl mx-auto -mt-4 mb-16 relative z-20">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 bg-surface-container border border-outline-variant/60 rounded-2xl p-4 sm:p-5 shadow-2xl">
      <div className="flex items-center gap-3 p-2 text-xs">
        <div className="p-2 bg-primary/10 border border-primary/20 rounded-lg text-primary">
          <Truck className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h4 className="font-extrabold text-white uppercase tracking-tight text-[11px]">Envio Prioritário</h4>
          <p className="text-[10px] text-outline font-mono">Despache em até 24h úteis</p>
        </div>
      </div>
      <div className="flex items-center gap-3 p-2 text-xs">
        <div className="p-2 bg-secondary/15 border border-secondary/20 rounded-lg text-secondary">
          <Lock className="w-4 h-4 text-secondary" />
        </div>
        <div>
          <h4 className="font-extrabold text-white uppercase tracking-tight text-[11px]">Stripe Checkout</h4>
          <p className="text-[10px] text-outline font-mono">Transações seguras e criptográficas</p>
        </div>
      </div>
      <div className="flex items-center gap-3 p-2 text-xs">
        <div className="p-2 bg-primary/10 border border-primary/20 rounded-lg text-primary">
          <ShieldCheck className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h4 className="font-extrabold text-white uppercase tracking-tight text-[11px]">Garantia Estendida</h4>
          <p className="text-[10px] text-outline font-mono">2 Anos oficial ElectroPro</p>
        </div>
      </div>
      <div className="flex items-center gap-3 p-2 text-xs">
        <div className="p-2 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400">
          <HelpCircle className="w-4 h-4" />
        </div>
        <div>
          <h4 className="font-extrabold text-white uppercase tracking-tight text-[11px]">Suporte Realtime</h4>
          <p className="text-[10px] text-outline font-mono">Equipe operacional 24h/7</p>
        </div>
      </div>
    </div>
  </section>
));
TrustBadges.displayName = "TrustBadges";

// FlashDealCard isolado com memo — evita re-render de todos os cards no hover
interface FlashDealCardProps {
  deal: any;
  idx: number;
  isFavorite: boolean;
  onSelect: (p: any) => void;
  onAddToCart: (p: any) => void;
  onToggleFavorite: (id: string) => void;
  onToast: (msg: string) => void;
}
const FlashDealCard = memo(({ deal, idx, isFavorite, onSelect, onAddToCart, onToggleFavorite, onToast }: FlashDealCardProps) => {
  const discountPercentage = deal.originalPrice && deal.originalPrice > deal.price
    ? Math.round(((deal.originalPrice - deal.price) / deal.originalPrice) * 100)
    : 0;
  const fakeStockRemaining = [3, 2, 5, 4][idx % 4];

  // usa gallery (campo correto do tipo Product) com fallback para image única
  const images: string[] = [deal.image, ...(deal.gallery || [])].filter(Boolean);

  const [currentImage, setCurrentImage] = useState(0);
  const timerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  const startCycle = useCallback(() => {
    if (images.length <= 1) return;
    let i = 0;
    timerRef.current = setInterval(() => {
      i = (i + 1) % images.length;
      setCurrentImage(i);
    }, 3000);
  }, [images.length]);

  const stopCycle = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setCurrentImage(0);
  }, []);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (timerRef.current) clearInterval(timerRef.current);
    setCurrentImage(prev => (prev - 1 + images.length) % images.length);
  };

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (timerRef.current) clearInterval(timerRef.current);
    setCurrentImage(prev => (prev + 1) % images.length);
  };

  return (
    <div
      className="group relative flex flex-col bg-surface-container border border-red-600/25 shadow-[0_0_12px_rgba(220,38,38,0.05)] hover:shadow-[0_0_22px_rgba(217,119,6,0.18)] hover:border-primary/50 rounded-2xl p-2.5 sm:p-3.5 transition-all duration-300 cursor-pointer overflow-hidden text-left"
      onClick={() => onSelect(deal)}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/0 via-primary/[0.03] to-amber-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />

      {/* ── IMAGEM ───────────────────────────────────────────────────── */}
      <div
        className="aspect-[4/3] sm:aspect-square overflow-hidden relative mb-2 border border-primary/30 rounded-xl"
        onMouseEnter={startCycle}
        onMouseLeave={stopCycle}
      >
        <OptimizedImage
          src={images[currentImage]}
          alt={deal.name}
          className="w-full h-full transition-all duration-300"
          objectFit="cover"
          skeletonClassName="w-full h-full"
        />

        {/* Setas — sempre visíveis no mobile, hover no desktop */}
        {images.length > 1 && (
          <>
            <button
              onClick={prevImage}
              className="absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-black/75 border border-white/10 text-white text-base sm:text-lg flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black transition-all duration-200 z-30"
            >‹</button>
            <button
              onClick={nextImage}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-black/75 border border-white/10 text-white text-base sm:text-lg flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black transition-all duration-200 z-30"
            >›</button>
            {/* Dots */}
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex gap-1 z-30 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
              {images.map((_: string, i: number) => (
                <button
                  key={i}
                  onClick={(e) => { e.stopPropagation(); if (timerRef.current) clearInterval(timerRef.current); setCurrentImage(i); }}
                  className={`h-1 rounded-full transition-all ${i === currentImage ? "bg-white w-3.5" : "bg-white/40 w-1"}`}
                />
              ))}
            </div>
          </>
        )}

        {/* Overlay de ações — só no desktop (hidden no mobile) */}
        <div className="hidden sm:flex absolute inset-x-0 bottom-0 flex-col gap-1.5 p-2.5 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300 z-20 bg-gradient-to-t from-black/80 via-black/40 to-transparent pt-6">
          <button
            onClick={(e) => { e.stopPropagation(); onAddToCart(deal); onToast(`🛒 ${deal.name} adicionado ao pedido!`); }}
            className="w-full py-2 bg-primary text-on-primary rounded-lg text-[10px] font-black font-mono uppercase tracking-widest flex items-center justify-center gap-1.5 hover:opacity-90 active:scale-95 transition-all shadow-lg"
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" /> Compre Agora
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onSelect(deal); }}
            className="w-full py-1.5 bg-white/10 border border-white/20 text-white rounded-lg text-[10px] font-bold font-mono uppercase tracking-widest flex items-center justify-center gap-1 hover:bg-white/20 transition-all"
          >
            <ArrowRight className="w-3 h-3" /> Ver Detalhes
          </button>
        </div>

        {/* Favorito */}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onToggleFavorite(deal.id); onToast(isFavorite ? "Removido dos favoritos" : "Adicionado aos favoritos!"); }}
          className="absolute right-2 top-2 p-1 sm:p-1.5 bg-[#141414]/90 rounded-lg text-outline hover:text-red-400 z-30 opacity-0 group-hover:opacity-100 border border-outline-variant/60 transition-all"
        >
          <Heart className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${isFavorite ? "text-red-500 fill-current" : ""}`} />
        </button>

        {/* Badge de desconto */}
        {(discountPercentage > 0 || deal.discount) && (
          <span className="absolute left-2 top-2 z-20 inline-flex items-center gap-1 bg-gradient-to-r from-red-600 to-amber-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded shadow-md font-mono">
            <Flame className="w-2.5 h-2.5 text-orange-300 shrink-0" />
            {discountPercentage > 0 ? `-${discountPercentage}%` : deal.discount} OFF
          </span>
        )}
      </div>

      {/* ── INFOS ────────────────────────────────────────────────────── */}
      <div className="space-y-0.5 relative z-10 mb-2">
        <span className="text-[9px] font-mono text-outline uppercase tracking-wider">{deal.category}</span>
        <h3 className="font-bold text-xs text-on-surface line-clamp-1 group-hover:text-primary transition-colors leading-tight">{deal.name}</h3>
      </div>

      {/* ── PREÇO + RESTAM + BOTÃO ───────────────────────────────────── */}
      <div className="pt-2 border-t border-outline-variant/30 relative z-10 mt-auto">
        {/* Preço original riscado */}
        {deal.originalPrice && deal.originalPrice > deal.price && (
          <span className="text-[10px] text-outline line-through font-mono block leading-none mb-0.5">
            R${deal.originalPrice.toFixed(2).replace('.', ',')}
          </span>
        )}
        {/* Linha: preço atual + restam X */}
        <div className="flex items-center justify-between gap-1 mb-2">
          <span className="font-extrabold text-sm text-white font-mono leading-none">
            R${deal.price.toFixed(2).replace('.', ',')}
          </span>
          <span className="text-[9px] font-mono font-black text-primary whitespace-nowrap">
            restam {fakeStockRemaining}
          </span>
        </div>
        <button
          onClick={(e) => { e.stopPropagation(); onAddToCart(deal); onToast(`🛒 ${deal.name} adicionado ao pedido!`); }}
          className="w-full py-1.5 bg-primary text-on-primary hover:bg-opacity-90 rounded-lg cursor-pointer transition-all text-[10px] flex items-center justify-center font-bold font-mono tracking-widest gap-1 shadow"
        >
          <ShoppingCart className="w-3.5 h-3.5 shrink-0" /> COMPRAR
        </button>
      </div>
    </div>
  );
});
FlashDealCard.displayName = "FlashDealCard";

// BestSellerRow isolado com memo
const BestSellerRow = memo(({ seller, onSelect, onAddToCart, onToast }: { seller: any; onSelect: (p: any) => void; onAddToCart: (p: any) => void; onToast: (msg: string) => void }) => (
  <div
    onClick={() => onSelect(seller)}
    className="bg-surface-container border border-outline-variant/60 p-3.5 rounded-xl flex items-center justify-between gap-4 hover:border-primary/45 transition-all hover:bg-surface-container/70 cursor-pointer group text-left"
  >
    <div className="flex items-center gap-3">
      <div className="w-14 h-14 bg-surface-container-low border border-outline-variant/40 rounded-lg p-1.5 shrink-0 flex items-center justify-center">
        <OptimizedImage src={seller.image} alt={seller.name} className="max-w-full max-h-full" objectFit="contain" skeletonClassName="w-14 h-14" />
      </div>
      <div>
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] font-mono font-black uppercase tracking-wider text-primary">{seller.category}</span>
          {seller.rating && (
            <span className="text-[9px] bg-primary/10 text-primary border border-primary/20 rounded-full px-1.5 py-0.2 font-bold font-mono shrink-0 flex items-center gap-0.5">
              <Star className="w-2.5 h-2.5 fill-current" /> {seller.rating}
            </span>
          )}
        </div>
        <h3 className="font-bold text-xs sm:text-sm text-on-surface line-clamp-1 group-hover:text-primary transition-colors leading-tight pt-0.5">{seller.name}</h3>
        <p className="text-[10.5px] text-outline line-clamp-1 font-mono">{seller.subtitle || seller.description}</p>
      </div>
    </div>
    <div className="text-right flex flex-col items-end gap-1.5 pr-2">
      <span className="font-extrabold text-xs sm:text-sm font-mono text-white">R${seller.price.toFixed(2).replace('.', ',')}</span>
      <button
        onClick={(e) => { e.stopPropagation(); onAddToCart(seller); onToast(`🛒 ${seller.name} adicionado ao pedido!`); }}
        className="px-3 py-1 bg-white hover:bg-white/90 text-black rounded-md text-[9px] font-mono font-bold cursor-pointer uppercase transition-all"
      >
        COMPRAR
      </button>
    </div>
  </div>
));
BestSellerRow.displayName = "BestSellerRow";

// ─── HomeView Principal ───────────────────────────────────────────────────────
export const HomeView: React.FC = () => {
  const { products, setView, setCategoryFilter, selectProduct, addToCart, favorites, toggleFavorite, heroProductsIds } = useApp();
  const [isMobileHero, setIsMobileHero] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(max-width: 767px)").matches;
  });

  // Countdown timer
  const [timeLeft, setTimeLeft] = useState({ hours: 4, minutes: 28, seconds: 43 });
  useEffect(() => {
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 12, minutes: 0, seconds: 0 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Memoizado — recalcula só quando produtos/heroIds mudam
  const activeSlides = useMemo(() => {
    const fromHero = (heroProductsIds || [])
      .map(id => products.find(p => p.id === id))
      .filter((p): p is NonNullable<typeof p> => p !== undefined)
      .slice(0, 3);
    return fromHero.length > 0 ? fromHero : products.slice(0, 3);
  }, [heroProductsIds, products]);

  const flashDeals = useMemo(() => {
    const deals = products.filter(p => p.tag?.toLowerCase().includes("deal") || p.tag?.toLowerCase().includes("oferta") || p.discount).slice(0, 4);
    return deals.length > 0 ? deals : products.slice(1, 5);
  }, [products]);

  const bestSellers = useMemo(() => {
    const bs = products.filter(p => ["pro-glide-9000", "air-lite-13-ultra", "master-monitor-5"].includes(p.id));
    return bs.length > 0 ? bs : products.slice(2, 5);
  }, [products]);

  const [currentSlide, setCurrentSlide] = useState(0);
  useEffect(() => {
    if (activeSlides.length === 0) return;
    const t = setInterval(() => setCurrentSlide(prev => (prev + 1) % activeSlides.length), 6000);
    return () => clearInterval(t);
  }, [activeSlides.length]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const triggerToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  }, []);

  const [emailInput, setEmailInput] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setSubscribing(true);
    setTimeout(() => { setSubscribing(false); setSubscribed(true); setEmailInput(""); }, 1000);
  }, [emailInput]);

  const selectCategory = useCallback((cat: string) => {
    setCategoryFilter(cat || null);
    setView("catalog");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [setCategoryFilter, setView]);

  const handleAddToCart = useCallback((p: any) => addToCart(p, 1), [addToCart]);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobileHero(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const firstSlideImage = activeSlides[0]?.image;
    if (!firstSlideImage) return;
    const preloadUrl = optimizeImageUrl(firstSlideImage, isMobileHero ? 900 : 1400, 72);
    const existing = document.querySelector(`link[data-lcp-preload="true"]`) as HTMLLinkElement | null;
    if (existing?.href === preloadUrl) return;
    if (existing) existing.remove();
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = preloadUrl;
    link.setAttribute("data-lcp-preload", "true");
    document.head.appendChild(link);
  }, [activeSlides, isMobileHero]);

  return (
    <div className="bg-background text-on-surface select-none pb-12 leading-relaxed relative overflow-hidden">
      {/* Background glows */}
      <div className="absolute top-[15%] left-[-5%] w-[350px] h-[350px] bg-primary/2 blur-[100px] rounded-full pointer-events-none" />
      <div className="absolute top-[45%] right-[-5%] w-[400px] h-[400px] bg-secondary/3 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[20%] left-[10%] w-[380px] h-[380px] bg-amber-500/2 blur-[110px] rounded-full pointer-events-none" />

      {/* Top Rail Banner */}
      <div className="bg-gradient-to-r from-primary/10 via-amber-600/15 to-primary/10 border-b border-outline-variant/40 py-1.5 px-4 text-center">
        <p className="font-mono text-[10px] sm:text-xs text-white/90 tracking-wider flex items-center justify-center gap-2 flex-wrap">
          <Truck className="w-3.5 h-3.5 text-primary animate-bounce shrink-0" />
           FRETE GRÁTIS EXPEDIDO EM COMPRAS ACIMA DE <span className="text-primary font-bold font-sans">$500</span> • CHECKOUT GARANTIDO COM <span className="text-secondary font-bold font-sans">STRIPE</span>
        </p>
      </div>

      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#141414] border border-primary/40 text-primary rounded-lg px-5 py-3 shadow-[0_0_20px_rgba(217,119,6,0.15)] flex items-center gap-2.5 animate-slide-in font-mono text-xs max-w-sm ">
          <ShieldCheck className="w-4 h-4 text-primary shrink-0 animate-bounce" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── HERO SECTION ─────────────────────────────────────────────────────── */}
      <section className="relative isolate flex min-h-[80svh] items-center overflow-hidden touch-pan-y -mt-18">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#120a05] via-[#090503] to-black" />
        <div aria-hidden className="absolute inset-0 -z-10 opacity-30" style={{ background: 'radial-gradient(ellipse at 30% 40%, rgba(217,119,6,0.22), transparent 55%), radial-gradient(ellipse at 75% 65%, rgba(139,92,43,0.15), transparent 50%)' }} />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 md:px-8 w-full group/hero pb-8 pt-10 md:pb-12 md:pt-16">
          {activeSlides.length > 0 && (() => {
            const slide = activeSlides[currentSlide];
            return (
              <div key={slide.id} className="w-full">
                {/* DESKTOP HERO */}
                {!isMobileHero && (
                <div className="md:grid grid-cols-[1.1fr_1fr] items-center gap-10 text-white w-full min-h-[380px]">
                  <motion.div 
                    initial={{ opacity: 0, x: -30 }} 
                    animate={{ opacity: 1, x: 0 }} 
                    transition={{ duration: 0.5 }} 
                    className="space-y-6 text-left" // Aumentei o espaço entre os elementos filhos
                  >
                    {/* Header com Tag */}
                    <div className="inline-block px-3 py-1 bg-white/5 border border-primary/30 rounded-full">
                      <span className="font-mono text-[9px] uppercase font-bold text-primary tracking-widest flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3 text-primary animate-pulse" />
                        {slide.tag || "DESTAQUE PREMIUM"}
                      </span>
                    </div>

                    {/* Título */}
                    <h1 className="font-display text-4xl sm:text-5xl lg:text-7xl font-bold leading-[0.95] tracking-tight">
                      {slide.name.split(" ")[0]} <br/>
                      <span className="bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-transparent">
                        {slide.name.split(" ").slice(1).join(" ") || "ULTRA PRO"}
                      </span>
                    </h1>

                    {/* Descrição */}
                    <div className="text-xs sm:text-sm text-white/80 max-w-xl font-normal leading-relaxed">
                      {slide.description.length > 250 && !isExpanded 
                        ? `${slide.description.slice(0, 250)}...` 
                        : slide.description}
                      {slide.description.length > 250 && (
                        <button 
                          onClick={() => setIsExpanded(!isExpanded)}
                          className="ml-1 text-primary font-bold underline cursor-pointer hover:opacity-80"
                        >
                          {isExpanded ? "Ver menos" : "Ver mais"}
                        </button>
                      )}
                    </div>

                    {/* CONTAINER DE PREÇO E BOTÕES (Organizado em coluna para evitar ficar torto) */}
                    <div className="flex flex-col gap-4">
                      {/* Bloco de Preços */}
                      <div className="flex flex-col gap-0.5">
                        {slide.originalPrice && slide.originalPrice > slide.price && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-white/50 line-through font-mono">
                              R${slide.originalPrice.toFixed(2).replace('.', ',')}
                            </span>
                            <span className="bg-red-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded-sm">
                              -{Math.round(((slide.originalPrice - slide.price) / slide.originalPrice) * 100)}% OFF 
                            </span>
                          </div>
                        )}
                        <span className="font-extrabold text-3xl sm:text-4xl text-white font-mono">
                          R${slide.price.toFixed(2).replace('.', ',')}
                        </span>
                        <p className="text-[11px] text-white/60 font-mono">em até 12x sem juros no cartão</p>
                      </div>

                      {/* Botões */}
                      <div className="flex flex-col gap-2.5">
                        {/* Flag de desconto acima do botão */}
                        <div className="flex gap-2.5">
                          <button onClick={() => { handleAddToCart(slide); triggerToast(`⚡ Adicionado ao pedido: ${slide.name}`); }}
                            className="px-8 py-3.5 bg-primary text-on-primary font-bold rounded-full hover:opacity-90 cursor-pointer active:scale-95 transition-all text-xs font-mono uppercase tracking-wider shadow-lg flex items-center gap-1.5">
                            Compre Agora <ArrowRight className="w-4 h-4 ml-0.5" />
                          </button>
                          <button onClick={() => selectProduct(slide)}
                            className="px-8 py-3.5 bg-white/5 hover:bg-white/10 text-white font-bold rounded-full border border-white/10 cursor-pointer transition-all text-xs font-mono uppercase tracking-wider">
                            Saber Mais
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>

                 <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }} 
                    animate={{ opacity: 1, scale: 1 }} 
                    transition={{ duration: 0.6 }} 
                    className="relative flex justify-center items-center w-full"
                  >
                    <div className="absolute w-[80%] h-[80%] bg-primary/10 blur-[100px] rounded-full pointer-events-none" />
                    
                    <OptimizedImage
                      src={slide.image}
                      alt={slide.name}
                      priority={true}
                      width={500}
                      height={450}
                      sizes="(max-width: 1024px) 45vw, 500px"
                      // Aumentei o max-width e a altura para dar mais destaque
                      className="relative z-10 w-full max-w-[350px] lg:max-w-[500px] h-[400px] lg:h-[450px] rounded-3xl border-2 border-white/10 shadow-3xl drop-shadow-[0_20px_40px_rgba(0,0,0,0.85)] hover:scale-102 transition-transform duration-500 cursor-pointer animate-phone-float"
                      objectFit="cover"
                      onClick={() => selectProduct(slide)}
                      skeletonClassName="w-full max-w-[350px] lg:max-w-[500px] h-[400px] lg:h-[450px] rounded-3xl"
                    />
                  </motion.div>
                </div>
                )}

                {/* MOBILE HERO */}
                {isMobileHero && (
                <div className="text-white w-full space-y-6">
                  <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="text-center space-y-2.5">
                    <div className="inline-block px-2.5 py-0.5 bg-white/5 border border-primary/25 rounded-full">
                      <span className="font-mono text-[8px] uppercase font-bold text-primary tracking-widest flex items-center gap-1 justify-center">
                        <Sparkles className="w-2.5 h-2.5 text-primary" />
                        {slide.tag || "DESTAQUE PREMIUM"}
                      </span>
                    </div>
                    <h1 className="font-display text-3xl font-bold leading-tight uppercase tracking-tight">
                      {slide.name.split(" ")[0]}{" "}
                      <span className="bg-gradient-to-r from-primary to-amber-500 bg-clip-text text-transparent">
                        {slide.name.split(" ").slice(1).join(" ") || "ULTRA PRO"}
                      </span>
                    </h1>
                    <p className="text-[11px] text-white/70 px-4 leading-relaxed font-sans line-clamp-2">{slide.description}</p>
                  </motion.div>

                  <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }} className="relative flex justify-center items-center w-full px-4">
                    <div className="absolute w-[75%] h-[75%] bg-primary/10 blur-[70px] rounded-full pointer-events-none" />
                    {/* Mobile hero também priority=true para LCP mobile */}
                    <OptimizedImage
                      src={slide.image}
                      alt={slide.name}
                      priority={true}
                      width={320}
                      height={280}
                      sizes="(max-width: 480px) 92vw, 320px"
                      className="relative z-10 w-full max-w-[320px] h-[280px] rounded-3xl border-2 border-white/10 shadow-3xl drop-shadow-[0_15px_30px_rgba(0,0,0,0.7)] cursor-pointer"
                      objectFit="cover"
                      onClick={() => selectProduct(slide)}
                      skeletonClassName="w-full max-w-[320px] h-[280px] rounded-3xl"
                    />
                  </motion.div>

                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="space-y-4">
                    <div className="text-center space-y-1">
                      <p className="text-outline font-mono text-[9px] uppercase tracking-wider">Disponível por apenas</p>
                      {slide.originalPrice && slide.originalPrice > slide.price && (
                        <p className="text-white/45 font-mono text-sm line-through">
                          R${slide.originalPrice.toFixed(2).replace('.', ',')}
                        </p>
                      )}
                      <p className="text-primary font-black text-2xl font-sans">R${slide.price.toFixed(2).replace('.', ',')}</p>
                      {slide.originalPrice && slide.originalPrice > slide.price && (
                        <span className="inline-flex items-center gap-1 bg-red-600 text-white text-[10px] font-black px-2.5 py-1 rounded font-mono shadow-md">
                          <Flame className="w-3 h-3 text-orange-300" />
                          -{Math.round(((slide.originalPrice - slide.price) / slide.originalPrice) * 100)}% OFF
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 px-6 w-full max-w-xs mx-auto">
                      <button onClick={() => { handleAddToCart(slide); triggerToast(`⚡ Adicionado ao pedido: ${slide.name}`); }}
                        className="w-full py-3 bg-primary text-on-primary font-bold rounded-full transition-all text-xs font-mono uppercase tracking-wider shadow-lg flex items-center justify-center gap-1.5 cursor-pointer active:scale-95">
                        <ShoppingCart className="w-4 h-4" /> Adicionar ao carrinho
                      </button>
                      <button onClick={() => { handleAddToCart(slide); setView("cart"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                        className="w-full py-2.5 bg-white/5 hover:bg-white/10 text-white font-bold rounded-full border border-white/10 cursor-pointer transition-all text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-1">
                        Comprar agora <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                </div>
                )}
              </div>
            );
          })()}

          {/* Carousel Controls */}
          {activeSlides.length > 1 && (
            <>
              <button onClick={() => setCurrentSlide(prev => (prev - 1 + activeSlides.length) % activeSlides.length)}
                className="absolute left-2 sm:left-4 top-[50%] -translate-y-1/2 p-2 rounded-full bg-black/40 border border-white/10 hover:bg-primary hover:border-primary hover:text-on-primary text-white cursor-pointer active:scale-90 transition-all opacity-100 md:opacity-0 md:group-hover/hero:opacity-100 duration-300 pointer-events-auto">
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button onClick={() => setCurrentSlide(prev => (prev + 1) % activeSlides.length)}
                className="absolute right-2 sm:right-4 top-[50%] -translate-y-1/2 p-2 rounded-full bg-black/40 border border-white/10 hover:bg-primary hover:border-primary hover:text-on-primary text-white cursor-pointer active:scale-90 transition-all opacity-100 md:opacity-0 md:group-hover/hero:opacity-100 duration-300 pointer-events-auto">
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
          {activeSlides.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
              {activeSlides.map((_, idx) => (
                <button key={idx} onClick={() => setCurrentSlide(idx)}
                  className={`h-1.5 rounded-full cursor-pointer transition-all ${currentSlide === idx ? "w-6 bg-primary" : "w-1.5 bg-outline-variant hover:bg-white"}`} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Trust Badges — componente memoizado, não re-renderiza */}
      <TrustBadges />

      {/* ── CATEGORIAS ─────────────────────────────────────────────────── */}
      {/* content-visibility: auto — só renderiza quando entra na viewport */}
      <section className="py-8 max-w-7xl mx-auto px-6 md:px-8 cv-auto">
        <div className="mb-6 text-center md:text-left">
          <p className="mb-1 text-[10px] font-bold font-mono uppercase tracking-[0.2em] text-primary">Explore por Linha</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-[1.05] tracking-tight uppercase font-display">
            Categorias em <span className="text-primary font-bold">Destaque</span>
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 md:h-[420px]">
          <div onClick={() => selectCategory("Celulares")}
            className="md:col-span-2 group relative overflow-hidden rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-end p-6 transition-all hover:border-primary/50 cursor-pointer h-52 md:h-auto">
            <img alt="Celulares" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:scale-103 transition-transform duration-700" src="https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=600&auto=format&fit=crop" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
            <div className="relative z-10 space-y-1.5 text-left">
              <h3 className="text-lg sm:text-xl font-bold text-on-surface">Celulares</h3>
              <p className="text-[11px] text-on-surface-variant max-w-xs leading-relaxed">Performance topo de linha e chips de alta fidelidade móvel.</p>
              <div className="text-primary font-bold flex items-center gap-1 group-hover:gap-2 transition-all text-[10px] font-mono uppercase tracking-wider">EXPLORAR <ArrowRight className="w-3.5 h-3.5" /></div>
            </div>
          </div>
          <div onClick={() => selectCategory("Computadores")}
            className="group relative overflow-hidden rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-end p-6 transition-all hover:border-primary/50 cursor-pointer h-52 md:h-auto">
            <img alt="Computadores" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:scale-103 transition-transform duration-700" src="https://images.unsplash.com/photo-1547082299-de196ea013d6?q=80&w=600&auto=format&fit=crop" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
            <div className="relative z-10 space-y-1.5 text-left">
              <h3 className="text-lg font-bold text-on-surface">Computadores</h3>
              <p className="text-[11px] text-on-surface-variant leading-relaxed">Estações de trabalho extremas de alta renderização.</p>
              <div className="text-primary font-bold flex items-center gap-1 group-hover:gap-2 transition-all text-[10px] font-mono uppercase tracking-wider">EXPLORAR <ArrowRight className="w-3.5 h-3.5" /></div>
            </div>
          </div>
          <div className="grid grid-rows-2 gap-4 h-full">
            <div onClick={() => selectCategory("Áudio")}
              className="group relative overflow-hidden rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-end p-5 transition-all hover:border-primary/50 cursor-pointer h-24 md:h-auto">
              <img alt="Áudio" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:scale-103 transition-transform duration-700" src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=500&auto=format&fit=crop" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <div className="relative z-10 text-left">
                <h3 className="text-sm font-bold text-on-surface leading-tight">Áudio</h3>
                <div className="text-primary font-bold flex items-center gap-1 transition-all text-[9px] font-mono tracking-wider">EXPLORAR <ArrowRight className="w-3 h-3" /></div>
              </div>
            </div>
            <div onClick={() => selectCategory("Gaming")}
              className="group relative overflow-hidden rounded-xl bg-surface-container border border-outline-variant flex flex-col justify-end p-5 transition-all hover:border-primary/50 cursor-pointer h-24 md:h-auto">
              <img alt="Gaming" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover opacity-50 group-hover:scale-103 transition-transform duration-700" src="https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=500&auto=format&fit=crop" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
              <div className="relative z-10 text-left">
                <h3 className="text-sm font-bold text-on-surface leading-tight">Gaming</h3>
                <div className="text-primary font-bold flex items-center gap-1 transition-all text-[9px] font-mono tracking-wider">EXPLORAR <ArrowRight className="w-3 h-3" /></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── FLASH DEALS ────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-[#121212]/85 py-16 border-y border-outline-variant/40 my-10 cv-auto">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-40" style={{ background: 'radial-gradient(ellipse at 15% 0%, rgba(220,38,38,0.14), transparent 55%), radial-gradient(ellipse at 90% 100%, rgba(217,119,6,0.12), transparent 50%)' }} />
        <div className="max-w-7xl mx-auto px-6 md:px-8 relative">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-5 mb-10">
            <div className="space-y-1 text-left">
              <p className="inline-flex items-center gap-1.5 rounded-full border border-red-500/35 bg-red-600/10 px-3 py-1 text-[9px] font-mono font-bold uppercase tracking-wider text-red-400">
                <Flame className="h-3.5 w-3.5 animate-pulse text-red-500 shrink-0" /> Tempo Operacional Limitado
              </p>
              <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight pt-1 font-display uppercase leading-tight">
                Ofertas Imbatíveis <span className="text-primary">•</span>
              </h2>
            </div>
            <div className="flex items-center gap-3 bg-neutral-900 border border-outline-variant px-3.5 py-2 rounded-xl text-xs font-mono w-full sm:w-auto justify-center">
              <Timer className="w-4 h-4 text-secondary animate-pulse" />
              <span className="text-outline uppercase text-[10px] tracking-wider font-bold">FECHA EM:</span>
              <div className="flex gap-1 font-bold text-white tracking-widest text-[11px]">
                <span className="bg-[#1f1f1f] border border-outline-variant/60 rounded px-1.5 py-0.5">{timeLeft.hours.toString().padStart(2, "0")}h</span>
                <span>:</span>
                <span className="bg-[#1f1f1f] border border-outline-variant/60 rounded px-1.5 py-0.5">{timeLeft.minutes.toString().padStart(2, "0")}m</span>
                <span>:</span>
                <span className="bg-[#1f1f1f] border border-outline-variant/60 rounded px-1.5 py-0.5">{timeLeft.seconds.toString().padStart(2, "0")}s</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {flashDeals.map((deal, idx) => (
              <FlashDealCard
                key={deal.id}
                deal={deal}
                idx={idx}
                isFavorite={favorites.includes(deal.id)}
                onSelect={selectProduct}
                onAddToCart={handleAddToCart}
                onToggleFavorite={toggleFavorite}
                onToast={triggerToast}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── MAIS VENDIDOS ──────────────────────────────────────────────── */}
      <section className="py-14 max-w-7xl mx-auto px-6 md:px-8 grid grid-cols-1 lg:grid-cols-[1fr_1.3fr] gap-10 items-center cv-auto">
        <div className="space-y-5 text-left">
          <p className="text-[10px] font-sans font-extrabold text-outline uppercase tracking-wider">Cofre Tecnológico</p>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-[1] text-white font-display uppercase">
            Os Mais Procurados <br/><span className="text-primary font-bold">Da Temporada</span>
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed font-normal">
            Consulte componentes premium de alta integridade técnica. Modelos revisados e certificados por arquitetos de hardware certificados ElectroPro.
          </p>
          <div className="border border-outline-variant/60 bg-surface-container py-3.5 px-4 rounded-xl space-y-1.5 leading-relaxed">
            <h3 className="font-mono text-[10px] font-black text-white flex items-center gap-1.5 uppercase tracking-wider"><ShieldCheck className="w-4 h-4 text-primary shrink-0" /> Garantia de Homologação</h3>
            <p className="text-[11px] text-on-surface-variant font-mono">Qualidade absoluta revisada antes do empacotamento com integração estrita ao checkout Stripe.</p>
          </div>
          <button onClick={() => selectCategory("")}
            className="px-5 py-2.5 bg-white/5 hover:bg-white/10 text-white font-bold rounded-full border border-outline-variant/80 cursor-pointer text-xs font-mono uppercase tracking-wider flex items-center gap-1.5 transition-colors">
            Ver Catálogo Completo <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="space-y-3">
          {bestSellers.map(seller => (
            <BestSellerRow
              key={seller.id}
              seller={seller}
              onSelect={selectProduct}
              onAddToCart={handleAddToCart}
              onToast={triggerToast}
            />
          ))}
        </div>
      </section>

      {/* ── NEWSLETTER ─────────────────────────────────────────────────── */}
      <section className="py-14 max-w-4xl mx-auto px-6 text-center leading-relaxed cv-auto">
        <div className="bg-surface-container border border-outline-variant p-8 md:p-10 rounded-2xl space-y-5 relative overflow-hidden shadow-2xl">
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/5 to-transparent pointer-events-none" />
          <Mail className="w-8 h-8 text-primary mx-auto animate-pulse shrink-0" />
          <div className="space-y-1.5 text-center">
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-white uppercase font-display">Inscrição No Blueprint Hyper</h2>
            <p className="text-xs text-on-surface-variant max-w-md mx-auto leading-relaxed">
              Fique por dentro das atualizações da linha ElectroPro. Ganhe cupons Stripe de lançamento e alertas automáticos de novas remessas técnicas.
            </p>
          </div>
          <div className="max-w-md mx-auto relative z-10">
            {subscribed ? (
              <div className="p-4 bg-primary/10 border border-primary/25 rounded-xl text-xs font-mono text-primary flex items-center justify-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>INSCRIÇÃO OPERACIONAL EFETIVADA COM SUCESSO!</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
                <input type="email" required placeholder="Seu melhor e-mail operacional..." value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="bg-surface-container-low border border-outline-variant/85 text-xs text-on-surface rounded-lg px-4 py-2.5 font-sans focus:outline-none focus:border-primary w-full" />
                <button type="submit" disabled={subscribing}
                  className="px-5 py-2.5 bg-primary text-on-primary font-mono text-xs font-bold rounded-lg hover:bg-primary/95 transition-all cursor-pointer whitespace-nowrap uppercase tracking-wider">
                  {subscribing ? "CADASTRANDO..." : "INSCREVER-SE"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
