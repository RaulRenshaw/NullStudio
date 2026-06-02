import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Eye, Heart, Rows3, ShoppingCart, SunMedium } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useApp } from "../context";
import { useHeroConfig } from "../hooks/useHeroConfig";
import { useHomeConfig } from "../hooks/useHomeConfig";
import { HeroBanner } from "./HeroBanner";
import { OptimizedImage } from "./OptimizedImage";
import { TruckTextReveal } from "./TruckTextReveal";
import { supabase } from "../lib/supabase";
import { productPath } from "../lib/routes";
import { SEO_DEFAULTS, useSeoMeta } from "../lib/seo";

const sectionReveal = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  viewport: { once: true, amount: 0.05 },
} as const;

const benefitIcons = { Eye, SunMedium, Rows3 } as const;

type FeaturedSort = "best" | "recent" | "price_desc" | "price_asc";

const featuredSortOptions: Array<{ key: FeaturedSort; label: string }> = [
  { key: "best", label: "Mais vendido" },
  { key: "recent", label: "Recente" },
  { key: "price_desc", label: "Mais caro" },
  { key: "price_asc", label: "Mais barato" },
];

interface ProductCardProps {
  product: any;
  media: string[];
  onSelect: (product: any) => void;
  onAdd: (product: any) => void;
  onBuy: (product: any) => void;
  priority?: boolean;
}

const ProductCard = memo(({ product, media, onSelect, onAdd, onBuy, priority = false }: ProductCardProps) => {
  const [currentImage, setCurrentImage] = useState(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const hoverTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);

  useEffect(() => setCurrentImage(0), [product.id]);

  const clearPreviewTimer = useCallback(() => {
    if (hoverTimerRef.current) {
      clearInterval(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  }, []);

  const startPreview = useCallback(async () => {
    clearPreviewTimer();
    setCurrentImage(0);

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

    if (media.length <= 1) return;
    let index = 0;
    hoverTimerRef.current = setInterval(() => {
      index = (index + 1) % media.length;
      setCurrentImage(index);
    }, 900);
  }, [clearPreviewTimer, media.length, product.hoverVideoUrl]);

  const stopPreview = useCallback(() => {
    clearPreviewTimer();
    setCurrentImage(0);
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
    setIsVideoPlaying(false);
  }, [clearPreviewTimer]);

  useEffect(() => () => clearPreviewTimer(), [clearPreviewTimer]);

  return (
    <article
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--showcase-border)] bg-[var(--showcase-surface)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--showcase-shadow-md)]"
      onMouseEnter={() => {
        void startPreview();
      }}
      onMouseLeave={stopPreview}
    >
      {product.tag ? (
        <span className="absolute left-3 top-3 z-10 rounded-full bg-[var(--showcase-primary)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
          {String(product.tag)}
        </span>
      ) : null}
      <button className="absolute right-3 top-3 z-10 text-white/45 transition hover:text-white/90">
        <Heart className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="block h-64 w-full shrink-0 text-left"
      >
        <div className="relative h-64 w-full overflow-hidden bg-[linear-gradient(165deg,#071c16_0%,#0b2f25_55%,#0f1f1a_100%)]">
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
          <OptimizedImage
            src={media[currentImage] || product.image}
            alt={product.name}
            className={`relative z-10 h-full w-full transition duration-500 group-hover:scale-[1.02] ${isVideoPlaying ? "opacity-0" : "opacity-100"}`}
            objectFit="cover"
            skeletonClassName="relative z-10 h-full w-full"
            priority={priority}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
          {media.length > 1 ? (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  clearPreviewTimer();
                  setCurrentImage((prev) => (prev - 1 + media.length) % media.length);
                }}
                className="absolute left-1.5 top-1/2 z-20 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/75 text-base text-white transition-all duration-200 hover:bg-black sm:h-7 sm:w-7 sm:text-lg sm:opacity-0 sm:group-hover:opacity-100"
                aria-label="Imagem anterior"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  clearPreviewTimer();
                  setCurrentImage((prev) => (prev + 1) % media.length);
                }}
                className="absolute right-1.5 top-1/2 z-20 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/75 text-base text-white transition-all duration-200 hover:bg-black sm:h-7 sm:w-7 sm:text-lg sm:opacity-0 sm:group-hover:opacity-100"
                aria-label="Próxima imagem"
              >
                ›
              </button>
            </>
          ) : null}
        </div>
      </button>
      <div className="flex flex-1 flex-col space-y-2.5 p-4">
        <p className="text-[9px] font-mono font-bold uppercase tracking-[0.22em] text-[var(--showcase-text-muted)]">{product.category}</p>
        <h3 className="line-clamp-2 min-h-[40px] text-[18px] leading-tight font-semibold text-[var(--showcase-text-primary)]">{product.name}</h3>
        <div className="flex items-end gap-2">
          <strong className="text-[34px] font-extrabold leading-none text-[var(--showcase-primary)]">R${product.price.toFixed(2).replace(".", ",")}</strong>
          {product.originalPrice ? <span className="pb-1 text-xs text-[var(--showcase-text-muted)] line-through">R${product.originalPrice.toFixed(2).replace(".", ",")}</span> : null}
        </div>
        <div className="mt-auto grid grid-cols-2 gap-2">
          <button
            onClick={(event) => {
              event.preventDefault();
              onAdd(product);
            }}
            className="inline-flex w-full items-center justify-center rounded-lg border border-[var(--showcase-border)] px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--showcase-text-primary)] hover:border-[var(--showcase-primary)] hover:text-[var(--showcase-primary)]"
          >
            <ShoppingCart className="mr-1 h-3.5 w-3.5" />
            Adicionar
          </button>
          <button
            onClick={(event) => {
              event.preventDefault();
              onBuy(product);
            }}
            className="showcase-cta-primary inline-flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs font-bold uppercase tracking-wider"
          >
            Comprar
          </button>
        </div>
      </div>
    </article>
  );
});
ProductCard.displayName = "ProductCard";

interface ShowcaseItem {
  id: string;
  title: string;
  category: string;
  subtitle: string;
  price: number;
  originalPrice?: number;
  badge?: string;
  image: string;
  video?: string;
  product: any;
}

interface TestimonialItem {
  id: string;
  customer: string;
  rating: number;
  product: string;
  text: string;
  photo: string | null;
  productRef: any;
}

const AUTOPLAY_MS = 4200;

const ShowcaseDeck: React.FC<{
  items: ShowcaseItem[];
  onSelect: (product: any) => void;
  onAdd: (product: any) => void;
  onBuy: (product: any) => void;
}> = ({ items, onSelect, onAdd, onBuy }) => {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);
  const [progress, setProgress] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [mobileVideoOpen, setMobileVideoOpen] = useState(false);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const SWIPE_THRESHOLD = 90;

  const total = items.length;
  const current = items[active];
  const prev = items[(active - 1 + total) % total];
  const next = items[(active + 1) % total];

  const nextSlide = useCallback(() => {
    setDirection(1);
    setActive((v) => (v + 1) % total);
    setProgress(0);
  }, [total]);

  const prevSlide = useCallback(() => {
    setDirection(-1);
    setActive((v) => (v - 1 + total) % total);
    setProgress(0);
  }, [total]);

  useEffect(() => {
    if (total <= 1 || isHovering || isVideoPlaying || mobileVideoOpen) return;
    const startedAt = Date.now() - progress * AUTOPLAY_MS;
    const interval = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const ratio = Math.min(1, elapsed / AUTOPLAY_MS);
      setProgress(ratio);
      if (ratio >= 1) nextSlide();
    }, 40);
    return () => clearInterval(interval);
  }, [total, isHovering, isVideoPlaying, mobileVideoOpen, progress, nextSlide]);

  const startVideo = useCallback(async () => {
    if (!current?.video) return;
    setIsHovering(true);
    const video = videoRef.current;
    if (!video) return;
    try {
      video.currentTime = 0;
      await video.play();
      setIsVideoPlaying(true);
    } catch {
      setIsVideoPlaying(false);
      setIsHovering(false);
    }
  }, [current?.video]);

  const stopVideo = useCallback(() => {
    setIsHovering(false);
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
    setIsVideoPlaying(false);
  }, []);

  if (!current) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 72 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.58, ease: [0.22, 1, 0.36, 1] }}
      className="showcase-area relative z-10 mt-10 overflow-hidden pb-16 md:mt-14 md:pb-20"
    >
      <div className="mx-auto max-w-[1500px] px-4 md:px-8">
        <div className="relative overflow-visible px-1 pb-2 pt-1 md:px-2">

          <div className="relative mb-5 flex items-center justify-end">
            <div className="hidden items-center gap-2 md:flex">
              <button aria-label="Produto anterior" onClick={prevSlide} className="group flex h-14 w-14 items-center justify-center rounded-full border border-[var(--showcase-border)] bg-[var(--showcase-surface)] transition hover:scale-110 hover:border-[var(--showcase-primary)] hover:bg-[var(--showcase-primary-soft)]"><ArrowLeft className="text-[var(--showcase-text-primary)] transition-transform group-hover:-translate-x-1 group-hover:text-[var(--showcase-primary)]" /></button>
              <button aria-label="Próximo produto" onClick={nextSlide} className="group flex h-14 w-14 items-center justify-center rounded-full border border-[var(--showcase-border)] bg-[var(--showcase-surface)] transition hover:scale-110 hover:border-[var(--showcase-primary)] hover:bg-[var(--showcase-primary-soft)]"><ArrowRight className="text-[var(--showcase-text-primary)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--showcase-primary)]" /></button>
            </div>
          </div>

          <div className="relative grid grid-cols-1 items-center gap-2 md:grid-cols-[14%_1fr_14%] md:gap-4">
            <button type="button" onClick={prevSlide} className="showcase-side-card group hidden h-[420px] -rotate-1 overflow-hidden rounded-2xl border border-[var(--showcase-border)] bg-[var(--showcase-surface-secondary)] shadow-[var(--showcase-shadow-sm)] transition md:block">
              <OptimizedImage src={prev.image} alt={prev.title} className="h-full w-full transition duration-500 group-hover:scale-105" objectFit="cover" skeletonClassName="h-full w-full" />
            </button>

            <AnimatePresence mode="wait">
              <motion.article
                key={current.id}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: direction > 0 ? 56 : -56, scale: 0.97 }}
                animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: direction > 0 ? -56 : 56, scale: 0.97 }}
                transition={{ type: "spring", stiffness: 280, damping: 28, mass: 0.85 }}
                className="showcase-card relative h-[560px] overflow-hidden rounded-[24px] shadow-[0_24px_56px_rgba(0,0,0,0.28),0_0_0_1px_rgba(26,83,53,0.2)] md:h-[460px]"
                onMouseEnter={startVideo}
                onMouseLeave={stopVideo}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.28}
                dragMomentum={false}
                whileDrag={{ scale: 0.985 }}
                onDragStart={() => {
                  setIsHovering(true);
                }}
                onDragEnd={(_, info) => {
                  setIsHovering(false);
                  if (info.offset.x <= -SWIPE_THRESHOLD) {
                    nextSlide();
                    return;
                  }
                  if (info.offset.x >= SWIPE_THRESHOLD) {
                    prevSlide();
                    return;
                  }
                  setProgress(0);
                }}
                style={{ touchAction: "pan-y" }}
              >
                <div className="grid h-full grid-cols-1 grid-rows-[220px_1fr] md:grid-cols-[56%_44%] md:grid-rows-1">
                  <button
                    type="button"
                    onClick={() => onSelect(current.product)}
                    className="relative h-[220px] w-full cursor-pointer text-left md:h-full"
                    aria-label={`Abrir produto ${current.title}`}
                  >
                    <OptimizedImage src={current.image} alt={current.title} className={`h-full w-full transition-opacity duration-500 ${isVideoPlaying ? "opacity-0" : "opacity-100"}`} objectFit="cover" skeletonClassName="h-full w-full" />
                    {current.video ? (
                      <video
                        ref={videoRef}
                        src={current.video}
                        poster={current.image}
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${isVideoPlaying ? "opacity-100" : "opacity-0"}`}
                      />
                    ) : null}
                    {isVideoPlaying ? <span className="absolute left-3 top-3 rounded bg-[var(--showcase-primary)]/90 px-2 py-1 text-[10px] font-mono uppercase tracking-wider text-white">Reproduzindo demo</span> : null}
                    {current.badge ? <span className="absolute left-3 bottom-3 rounded bg-[var(--showcase-danger)] px-2 py-1 text-[10px] font-bold text-white">{current.badge}</span> : null}
                  </button>

                  <div className="relative flex flex-col justify-between bg-[linear-gradient(180deg,var(--showcase-surface),var(--showcase-surface-secondary))] p-4 md:p-7">
                    <motion.div
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.32, delay: 0.12 }}
                    >
                      <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[var(--showcase-primary)]">VOID DROP / {String(active + 1).padStart(2, "0")}</p>
                      <p className="mt-1 text-[11px] uppercase tracking-[0.12em] text-[var(--showcase-text-secondary)]">{current.category}</p>
                      <h3 className="mt-3 line-clamp-2 min-h-[64px] text-2xl font-extrabold text-[var(--showcase-text-primary)] md:text-3xl">{current.title}</h3>
                      <p className="mt-2 line-clamp-2 min-h-[40px] text-sm text-[var(--showcase-text-secondary)]">{current.subtitle}</p>
                    </motion.div>

                    <motion.div
                      className="mt-4 md:mt-5"
                      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.2 }}
                    >
                      <div className="mb-4 flex items-end gap-2">
                        {current.originalPrice ? <span className="text-sm text-[var(--showcase-text-muted)] line-through">R${current.originalPrice.toFixed(2).replace(".", ",")}</span> : null}
                        <span className="showcase-price">R${current.price.toFixed(2).replace(".", ",")}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => onAdd(current.product)}
                          className="min-w-0 rounded-lg border border-[var(--showcase-border)] px-2 py-2 text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--showcase-text-primary)] whitespace-normal leading-tight break-words hover:border-[var(--showcase-primary)] hover:text-[var(--showcase-primary)] md:px-4 md:text-xs md:tracking-wider"
                        >
                          Adicionar ao carrinho
                        </button>
                        <button
                          onClick={() => onBuy(current.product)}
                          className="showcase-cta-primary min-w-0 rounded-lg px-2 py-2 text-[10px] font-bold uppercase tracking-[0.06em] whitespace-normal leading-tight break-words md:px-4 md:text-xs md:tracking-wider"
                        >
                          Comprar agora
                        </button>
                        {current.video ? (
                          <button
                            type="button"
                            className="col-span-2 rounded-lg border border-[var(--showcase-primary)]/45 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--showcase-primary)] md:hidden"
                            onClick={async () => {
                              setMobileVideoOpen((open) => !open);
                              const video = videoRef.current;
                              if (!video) return;
                              if (!mobileVideoOpen) {
                                try {
                                  video.currentTime = 0;
                                  await video.play();
                                  setIsVideoPlaying(true);
                                } catch {
                                  setIsVideoPlaying(false);
                                }
                              } else {
                                video.pause();
                                video.currentTime = 0;
                                setIsVideoPlaying(false);
                              }
                            }}
                          >
                            {mobileVideoOpen ? "Pausar demo" : "Assistir demo"}
                          </button>
                        ) : null}
                      </div>
                    </motion.div>
                  </div>
                </div>
              </motion.article>
            </AnimatePresence>

            <button type="button" onClick={nextSlide} className="showcase-side-card group hidden h-[420px] rotate-1 overflow-hidden rounded-2xl border border-[var(--showcase-border)] bg-[var(--showcase-surface-secondary)] shadow-[var(--showcase-shadow-sm)] transition md:block">
              <OptimizedImage src={next.image} alt={next.title} className="h-full w-full transition duration-500 group-hover:scale-105" objectFit="cover" skeletonClassName="h-full w-full" />
            </button>
          </div>

          <div className="mt-6 flex w-full justify-center">
            <div className="inline-flex items-center gap-3 rounded-full border border-[var(--showcase-border)] bg-[var(--showcase-surface)] px-4 py-2 shadow-[var(--showcase-shadow-sm)]">
              {items.map((item, index) => (
                <button key={item.id} aria-label={`Ir para produto ${index + 1}`} onClick={() => { setDirection(index > active ? 1 : -1); setActive(index); setProgress(0); }} className="flex items-center gap-2">
                  <span className={`text-[11px] font-mono ${index === active ? "text-[var(--showcase-primary)]" : "text-[var(--showcase-text-muted)]"}`}>{String(index + 1).padStart(2, "0")}</span>
                  <span className="h-2 w-20 overflow-hidden rounded-full bg-[var(--showcase-border)]">
                    <span
                      className={`block h-full rounded-full ${index === active ? "bg-[var(--showcase-primary)]" : "bg-[var(--showcase-border-hover)]"}`}
                      style={{ width: index === active ? `${Math.max(6, progress * 100)}%` : "18%" }}
                    />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};

export const HomeView: React.FC = () => {
  const { products, users, setView, selectProduct, addToCart } = useApp();
  const { config: heroConfig, loading: heroLoading } = useHeroConfig();
  const { config: homeConfig } = useHomeConfig();
  const [featuredImageIndex, setFeaturedImageIndex] = useState(0);
  const [featuredSort, setFeaturedSort] = useState<FeaturedSort>("best");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  useSeoMeta({
    title: "VOID Shop",
    description: SEO_DEFAULTS.defaultDescription,
    canonicalPath: "/",
    type: "website",
  });

  const notifyAdd = useCallback((productName: string) => {
    setToastMessage(`Produto "${productName}" adicionado ao carrinho.`);
    window.setTimeout(() => setToastMessage(null), 2200);
  }, []);

  const handleAdd = useCallback((product: any) => {
    addToCart(product, 1);
    notifyAdd(product.name);
  }, [addToCart, notifyAdd]);

  const handleBuy = useCallback((product: any) => {
    selectProduct(product);
  }, [selectProduct]);

  const [latestReviews, setLatestReviews] = useState<Array<{ id: string; product_id: string; user_id: string; rating: number; text: string; image_url?: string | null; image_urls?: string[] | null }>>([]);

  useEffect(() => {
    const run = async () => {
      if (!supabase) return;
      const { data } = await supabase
        .from("product_reviews")
        .select("id, product_id, user_id, rating, text, image_url, image_urls, created_at")
        .gte("rating", 4.7)
        .order("created_at", { ascending: false })
        .limit(30);
      setLatestReviews((data || []) as Array<{ id: string; product_id: string; user_id: string; rating: number; text: string; image_url?: string | null; image_urls?: string[] | null }>);
    };
    void run();
  }, []);

  const testimonials = useMemo<TestimonialItem[]>(() => {
    const mapped = latestReviews
      .map((review) => {
        const product = products.find((p) => p.id === review.product_id);
        if (!product) return null;
        const customer = users.find((u) => u.id === review.user_id)?.name || "Cliente verificado";
        const photo = (review.image_urls && review.image_urls.find(Boolean)) || review.image_url || null;
        return {
          id: review.id,
          customer,
          rating: Number(review.rating || 5),
          product: product.name,
          text: review.text,
          photo,
          productRef: product,
        };
      })
      .filter(Boolean) as TestimonialItem[];
    return mapped.slice(0, 10);
  }, [latestReviews, products, users]);

  const fallbackTestimonials = useMemo<TestimonialItem[]>(() => {
    const pick = (query: string) =>
      products.find((p) => String(p.name || "").toLowerCase().includes(query) || String(p.category || "").toLowerCase().includes(query))
      || products[0]
      || null;

    const rows = [
      { id: "f1", customer: "Rafa M.", rating: 4.9, product: "Mouse", text: "Pegada perfeita e clique muito preciso no dia a dia.", q: "mouse" },
      { id: "f2", customer: "Lia P.", rating: 4.8, product: "Mousepad", text: "Deslize liso e controle ótimo, melhorou meu setup.", q: "mousepad" },
      { id: "f3", customer: "Caio R.", rating: 5.0, product: "Carregador", text: "Carrega rápido de verdade e não esquenta.", q: "carreg" },
      { id: "f4", customer: "Nina S.", rating: 4.7, product: "Light Bar", text: "Iluminação bonita e fácil de ajustar no monitor.", q: "light" },
      { id: "f5", customer: "Bruno T.", rating: 4.9, product: "Power Bank", text: "Bateria dura muito e salvou em viagem.", q: "power" },
      { id: "f6", customer: "Gabi L.", rating: 4.8, product: "Capinha", text: "Encaixe firme, acabamento premium e boa proteção.", q: "capinha" },
      { id: "f7", customer: "Leo V.", rating: 5.0, product: "Mouse", text: "Sensor estável, zero atraso e construção sólida.", q: "mouse" },
      { id: "f8", customer: "Duda K.", rating: 4.9, product: "Mousepad", text: "Tecido muito bom, fácil de limpar e não enrola.", q: "mousepad" },
      { id: "f9", customer: "Iago F.", rating: 4.8, product: "Carregador", text: "Compacto e potente, virou meu carregador principal.", q: "carreg" },
      { id: "f10", customer: "Mari Q.", rating: 5.0, product: "Power Bank", text: "Leve, portátil e entrega carga rápida certinha.", q: "power" },
    ];

    return rows
      .map((row) => {
        const product = pick(row.q);
        if (!product) return null;
        return {
          id: row.id,
          customer: row.customer,
          rating: row.rating,
          product: product.name || row.product,
          text: row.text,
          photo: null,
          productRef: product,
        } as TestimonialItem;
      })
      .filter(Boolean) as TestimonialItem[];
  }, [products]);

  const effectiveTestimonials = testimonials.length > 0 ? testimonials : fallbackTestimonials;

  const marqueeRowA = useMemo(() => effectiveTestimonials, [effectiveTestimonials]);
  const marqueeRowB = useMemo(() => [...effectiveTestimonials.slice(5), ...effectiveTestimonials.slice(0, 5)], [effectiveTestimonials]);

  const heroLinkedProduct = useMemo(() => products.find((product) => product.id === heroConfig.product_id) || null, [heroConfig.product_id, products]);
  const heroSlides = useMemo(() => {
    const items = (heroConfig.hero_items || []).slice(0, 3);
    if (items.length === 0) return [];
    return items.map((item) => {
      const linked = item.product_id ? products.find((p) => p.id === item.product_id) : null;
      return {
        ...item,
        product_images: [item.product_image_url, ...(item.product_images || []), linked?.image, ...(linked?.gallery || [])].filter((media): media is string => Boolean(media)),
        product_url: item.product_url || (linked ? productPath(linked) : "/"),
      };
    });
  }, [heroConfig.hero_items, products]);
  const showcaseItems = useMemo<ShowcaseItem[]>(() => {
    const productsWithImages = products.filter((product) => Boolean(product.image));
    const featured = productsWithImages.filter((product) => Boolean(product.isFeatured));
    return (featured.length > 0 ? featured : productsWithImages)
      .sort((a, b) => (a.featuredOrder ?? 9999) - (b.featuredOrder ?? 9999))
      .slice(0, 6)
      .map((product, index) => ({
        id: product.id,
        title: product.name,
        category: product.category,
        subtitle: product.showcaseSubtitle || product.subtitle || "Precisão sem distrações.",
        price: product.price,
        originalPrice: product.originalPrice,
        badge: product.showcaseBadge || product.discount || (index % 2 === 0 ? "-8% OFF" : undefined),
        image: product.image,
        video: product.hoverVideoUrl || undefined,
        product,
      }));
  }, [products]);

  const featuredProduct = useMemo(() => {
    if (homeConfig.featured_product.product_id) return products.find((product) => product.id === homeConfig.featured_product.product_id) || null;
    return products[0] || null;
  }, [homeConfig.featured_product.product_id, products]);

  const featuredImages = useMemo(() => {
    const adminImages = [homeConfig.featured_product.main_image, ...(homeConfig.featured_product.secondary_images || [])]
      .filter((item): item is string => Boolean(item?.trim()));
    if (adminImages.length > 0) return Array.from(new Set(adminImages));
    return featuredProduct?.image ? [featuredProduct.image] : [];
  }, [featuredProduct?.image, homeConfig.featured_product.main_image, homeConfig.featured_product.secondary_images]);

  useEffect(() => {
    if (featuredImages.length <= 1) return;
    const timer = setInterval(() => setFeaturedImageIndex((prev) => (prev + 1) % featuredImages.length), 5000);
    return () => clearInterval(timer);
  }, [featuredImages.length]);

  const filteredProducts = useMemo(() => {
    const base = products.filter((product) => Boolean(product.image));
    const getTimestamp = (product: any) => {
      const numericFromId = Number(String(product.id || "").match(/\d+/)?.[0] || 0);
      return Number.isFinite(numericFromId) ? numericFromId : 0;
    };
    const getBestSellerScore = (product: any) => {
      const tag = `${product.tag || ""} ${product.subtitle || ""}`.toLowerCase();
      const tagScore = tag.includes("best") || tag.includes("seller") || tag.includes("mais vendido") ? 100000 : 0;
      return tagScore + (Number(product.reviewsCount) || 0) * 10 + (Number(product.rating) || 0) + Math.max(0, 9999 - (Number(product.featuredOrder) || 9999));
    };

    const sorted = [...base].sort((a, b) => {
      if (featuredSort === "price_desc") return Number(b.price || 0) - Number(a.price || 0);
      if (featuredSort === "price_asc") return Number(a.price || 0) - Number(b.price || 0);
      if (featuredSort === "recent") return getTimestamp(b) - getTimestamp(a);
      return getBestSellerScore(b) - getBestSellerScore(a);
    });

    return sorted.slice(0, 7);
  }, [featuredSort, products]);

  const resolveProductMedia = useCallback((product: any) => {
    return Array.from(new Set([product.image, ...(product.gallery || [])].filter((item): item is string => Boolean(item))));
  }, []);

  return (
    <div className="overflow-x-hidden bg-background pb-20 text-on-surface">
      {toastMessage ? (
        <div className="fixed bottom-5 right-4 z-[120] rounded-xl border border-primary/35 bg-surface px-4 py-2 text-xs font-semibold text-on-surface shadow-xl md:right-6">
          {toastMessage}
        </div>
      ) : null}
      <div>
        {heroLoading ? <section className="relative min-h-[78svh] w-full bg-[#11161b]" /> : (
          <HeroBanner
            bgType={heroConfig.bg_type}
            bgValue={heroConfig.bg_value}
            productImageUrl={heroConfig.product_image_url || heroLinkedProduct?.image || null}
            productImages={[heroConfig.product_image_url, ...(heroConfig.product_images || []), heroLinkedProduct?.image, ...(heroLinkedProduct?.gallery || [])].filter((item): item is string => Boolean(item))}
            slides={heroSlides}
            productUrl={heroConfig.product_url}
            headline={heroConfig.headline}
            subtext={heroConfig.subtext}
            ctaLabel={heroConfig.cta_label}
            ctaSecondaryLabel={heroConfig.cta_secondary_label}
            textColor={heroConfig.text_color}
            ctaBgColor={heroConfig.cta_bg_color}
            ctaTextColor={heroConfig.cta_text_color}
            ctaSecondaryBgColor={heroConfig.cta_secondary_bg_color}
            ctaSecondaryTextColor={heroConfig.cta_secondary_text_color}
            currentPrice={heroLinkedProduct?.price ?? null}
            originalPrice={heroLinkedProduct?.originalPrice ?? null}
            onCtaClick={(url, slide) => {
              const linkedById = slide?.product_id ? products.find((p) => p.id === slide.product_id) : null;
              const linkedByUrl = products.find((p) => url.includes(String(p.id)));
              const targetProduct = linkedById || linkedByUrl || heroLinkedProduct || products[0] || null;
              if (!targetProduct) return;
              selectProduct(targetProduct);
            }}
            onSecondaryCtaClick={(url, slide) => {
              const linkedById = slide?.product_id ? products.find((p) => p.id === slide.product_id) : null;
              const linkedByUrl = products.find((p) => url.includes(String(p.id)));
              const targetProduct = linkedById || linkedByUrl || heroLinkedProduct || products[0] || null;
              if (!targetProduct) return;
              selectProduct(targetProduct);
            }}
          />
        )}
      </div>
      <TruckTextReveal
        subtitle="Entrega nacional · Checkout seguro · Garantia oficial VOIDX"
      />

      {showcaseItems.length > 0 ? (
        <ShowcaseDeck
          items={showcaseItems}
          onSelect={selectProduct}
          onAdd={handleAdd}
          onBuy={handleBuy}
        />
      ) : null}

      <motion.section {...sectionReveal} className="mt-24 flex min-h-[80svh] w-full items-center bg-[radial-gradient(circle_at_60%_50%,#156e63_0%,#0e544d_38%,#0b3f3d_72%,#093634_100%)] py-12 md:py-16">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 md:px-8 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div className="order-2 lg:order-1">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#7dd1c6]">{homeConfig.featured_product.eyebrow}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-[#e9fff6] md:text-5xl">{homeConfig.featured_product.title}</h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#b9ede3] md:text-base">{homeConfig.featured_product.description}</p>
            {featuredProduct ? <button type="button" onClick={() => selectProduct(featuredProduct)} className="mt-7 inline-flex w-fit items-center gap-2 rounded-md bg-[#b7f34b] px-5 py-3 text-sm font-semibold text-[#124233] transition hover:brightness-95">Ver produto <ArrowRight className="h-4 w-4" /></button> : null}
            <ul className="mt-8 space-y-3">
              {homeConfig.featured_product.benefits.map((benefit) => {
                const Icon = benefitIcons[benefit.icon as keyof typeof benefitIcons] || Eye;
                return <li key={benefit.id} className="flex items-start gap-3 border-l-2 border-[#7ce274]/35 pl-3"><Icon className="mt-0.5 h-4 w-4 text-[#b7f34b]" /><div><p className="text-sm font-medium text-[#e9fff6]">{benefit.title}</p><p className="text-xs text-[#b9ede3]">{benefit.description}</p></div></li>;
              })}
            </ul>
          </div>
          <div className="order-1 lg:order-2">
            <div className="aspect-[16/10] overflow-hidden rounded-2xl border border-[#2d7f78]/50 bg-[#0f5f5c] shadow-[0_22px_60px_rgba(0,0,0,0.35)]">
              <OptimizedImage
                src={featuredImages[featuredImageIndex] || featuredProduct?.image || homeConfig.featured_product.main_image}
                alt={featuredProduct?.name || "Produto destaque"}
                className="h-full w-full"
                objectFit="cover"
                skeletonClassName="h-full w-full"
                priority
                sizes="(max-width: 1024px) 100vw, 52vw"
              />
            </div>
          </div>
        </div>
      </motion.section>

      <section className="mx-auto mt-24 max-w-7xl px-6 md:px-8">
        <div className="mb-6 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between md:gap-6">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary md:text-sm md:tracking-wide">Em alta agora</p>
            <h2 className="text-3xl font-semibold leading-tight tracking-tight text-on-surface sm:text-4xl md:text-6xl">Os produtos mais procurados da nossa coleção.</h2>
          </div>
        </div>
        <div className="sticky top-[calc(64px+env(safe-area-inset-top))] z-30 mb-6 border-y border-outline-variant/70 bg-background/92 py-3 backdrop-blur-xl md:top-16 md:rounded-2xl md:border md:bg-surface/90 md:px-6 md:shadow-[var(--showcase-shadow-sm)]">
          <div className="flex items-center gap-2 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <span className="mr-1 shrink-0 text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-on-surface-variant">Filtrar</span>
            {featuredSortOptions.map((option) => (
              <button
                key={option.key}
                type="button"
                onClick={() => setFeaturedSort(option.key)}
                className={`shrink-0 rounded-full border px-4 py-2 text-[11px] font-bold uppercase tracking-[0.08em] transition ${
                  featuredSort === option.key
                    ? "border-primary bg-primary text-on-primary shadow-[0_10px_24px_rgba(26,83,53,0.18)]"
                    : "border-outline-variant bg-surface-container text-on-surface-variant hover:border-primary/50 hover:text-primary"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12">
          {filteredProducts.map((product, index) => (
            <motion.div key={product.id} className={index < 4 ? "lg:col-span-3" : "lg:col-span-4"} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: 0.4, delay: Math.min(index * 0.06, 0.3) }}>
              <ProductCard product={product} media={resolveProductMedia(product)} onSelect={handleBuy} onAdd={handleAdd} onBuy={handleBuy} priority={index < 4} />
            </motion.div>
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <button onClick={() => setView("catalog")} className="inline-flex items-center gap-2 border-b border-primary pb-1 text-primary transition hover:opacity-80">Ver todos os produtos <ArrowRight className="h-4 w-4" /></button>
        </div>
      </section>

      <motion.section {...sectionReveal} className="mx-auto mt-16 max-w-7xl px-6 md:px-8">
        <div className="mb-6">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary md:text-sm md:tracking-wide">Avaliações</p>
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-on-surface sm:text-4xl md:text-5xl">Quem comprou na VOID recomenda</h2>
        </div>
        <div
          className="marquee-wrap min-h-[340px] overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface p-3 md:min-h-[430px] md:p-4"
          style={{ WebkitMaskImage: "linear-gradient(to right, transparent, black 10%, black 90%, transparent)", maskImage: "linear-gradient(to right, transparent, black 10%, black 90%, transparent)" }}
        >
          {[marqueeRowA, marqueeRowB].map((row, rowIndex) => (
            <div key={`row-${rowIndex}`} className={rowIndex === 1 ? "mt-3 hidden md:block" : ""}>
              <div className={`marquee-track flex w-max gap-3 ${rowIndex === 0 ? "marquee-speed-a" : "marquee-speed-b"}`}>
                {[...row, ...row].map((item, idx) => (
                  <button
                    key={`${item.id}-${rowIndex}-${idx}`}
                    type="button"
                    onClick={() => selectProduct(item.productRef)}
                    className="h-[152px] w-[290px] shrink-0 rounded-xl border border-outline-variant bg-surface-container p-3 text-left transition hover:border-primary/40"
                  >
                    <div className="flex h-full gap-3">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-outline-variant/50 bg-surface-container-high">
                        {item.photo ? <img src={item.photo} alt={item.customer} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center text-[10px] font-mono text-outline">SEM FOTO</div>}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <p className="truncate text-xs font-bold text-on-surface">{item.customer}</p>
                        <p className="mt-0.5 text-[11px] font-mono text-primary">{"★".repeat(Math.round(item.rating))} <span className="text-on-surface-variant">({Math.round(item.rating)})</span></p>
                        <p className="mt-1 line-clamp-1 text-xs font-semibold text-on-surface">{item.product}</p>
                        <p className="mt-1 line-clamp-3 text-xs text-on-surface-variant">{item.text}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </motion.section>
    </div>
  );
};
