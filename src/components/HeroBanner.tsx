import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { HeroSlide } from "../types";

interface HeroBannerProps {
  bgType: "image" | "color";
  bgValue: string;
  productImageUrl: string | null;
  productUrl: string;
  headline: string;
  subtext?: string | null;
  ctaLabel?: string | null;
  ctaSecondaryLabel?: string | null;
  textColor?: string;
  ctaBgColor?: string;
  ctaTextColor?: string;
  ctaSecondaryBgColor?: string;
  ctaSecondaryTextColor?: string;
  currentPrice?: number | null;
  originalPrice?: number | null;
  productImages?: string[];
  bottomFadeColor?: string;
  slides?: HeroSlide[];
  onCtaClick?: (url: string, slide?: HeroSlide) => void;
  onSecondaryCtaClick?: (url: string, slide?: HeroSlide) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  bgType,
  bgValue,
  productImageUrl,
  productUrl,
  headline,
  subtext,
  ctaLabel,
  ctaSecondaryLabel,
  textColor,
  ctaBgColor,
  ctaTextColor,
  ctaSecondaryBgColor,
  ctaSecondaryTextColor,
  currentPrice,
  originalPrice,
  productImages,
  bottomFadeColor,
  slides,
  onCtaClick,
  onSecondaryCtaClick,
}) => {
  const isMobile = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(max-width: 767px)").matches;
  }, []);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (isMobile) {
      setTilt({ x: 0, y: 0 });
      setParallax({ x: 0, y: 0 });
    }
  }, [isMobile]);

  const fallbackSlide: HeroSlide = {
    id: "fallback-1",
    bg_type: bgType,
    bg_value: bgValue,
    product_id: null,
    product_name: null,
    product_url: productUrl,
    product_image_url: productImageUrl || null,
    product_images: productImages || [],
    headline,
    subtext: subtext || null,
    cta_label: ctaLabel || "Shop now",
    cta_secondary_label: ctaSecondaryLabel || "Learn more",
    text_color: textColor || "#ffffff",
    cta_bg_color: ctaBgColor || "#1A5335",
    cta_text_color: ctaTextColor || "#ffffff",
    cta_secondary_bg_color: ctaSecondaryBgColor || "rgba(255,255,255,0.06)",
    cta_secondary_text_color: ctaSecondaryTextColor || "rgba(255,255,255,0.84)",
  };

  const normalizedSlides = useMemo<HeroSlide[]>(() => {
    const fromProps = (slides || []).filter(Boolean).slice(0, 3);
    return fromProps.length > 0 ? fromProps : [fallbackSlide];
  }, [slides, fallbackSlide]);

  const total = normalizedSlides.length;
  const activeSlide = normalizedSlides[Math.max(0, Math.min(current, total - 1))];

  useEffect(() => {
    setCurrent((prev) => Math.min(prev, Math.max(0, total - 1)));
  }, [total]);

  useEffect(() => {
    if (total <= 1) return;
    const timer = setInterval(() => {
      setDirection(1);
      setCurrent((prev) => (prev + 1) % total);
    }, 6000);
    return () => clearInterval(timer);
  }, [total]);

  const goTo = (next: number) => {
    if (next === current || next < 0 || next >= total) return;
    setDirection(next > current ? 1 : -1);
    setCurrent(next);
  };

  const backgroundStyle = activeSlide.bg_type === "image"
    ? { backgroundImage: `url(${activeSlide.bg_value})`, backgroundSize: "cover", backgroundPosition: "center" as const }
    : { backgroundColor: activeSlide.bg_value || "#11161b" };

  const overlayClass = activeSlide.bg_type === "image"
    ? "absolute inset-0 bg-black/20"
    : "absolute inset-0 bg-gradient-to-r from-[#11161b]/95 via-[#182028]/90 to-[#101720]/88";

  const hasPromotion = typeof currentPrice === "number" && typeof originalPrice === "number" && originalPrice > currentPrice;
  const discountPercent = hasPromotion ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0;
  const imageTransform = isMobile
    ? "translate3d(0,0,0)"
    : `translate3d(${parallax.x}px, ${parallax.y}px, 0) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`;
  const heroImage = activeSlide.product_image_url || activeSlide.product_images?.find(Boolean) || null;
  const easeOut = [0, 0, 0.2, 1] as const;
  const easeIn = [0.4, 0, 1, 1] as const;
  const easeExpo = [0.77, 0, 0.18, 1] as const;

  const contentVariants: Variants = {
    enter: (dir: number) => ({ x: shouldReduceMotion ? 0 : dir * 60, opacity: 0, scale: shouldReduceMotion ? 1 : 0.97 }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.65, ease: easeOut, when: "beforeChildren", staggerChildren: 0.07, delayChildren: 0.08 },
    },
    exit: (dir: number) => ({
      x: shouldReduceMotion ? 0 : dir * -60,
      opacity: 0,
      scale: shouldReduceMotion ? 1 : 0.96,
      transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.45, ease: easeIn },
    }),
  };

  const imageVariants: Variants = {
    enter: (dir: number) => ({ x: shouldReduceMotion ? 0 : dir * 80, scale: shouldReduceMotion ? 1 : 1.08, rotate: shouldReduceMotion ? 0 : dir * -3, opacity: 0 }),
    center: {
      x: 0,
      scale: 1,
      rotate: 0,
      opacity: 1,
      transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.85, ease: easeExpo },
    },
    exit: (dir: number) => ({
      x: shouldReduceMotion ? 0 : dir * -80,
      scale: shouldReduceMotion ? 1 : 0.88,
      rotate: shouldReduceMotion ? 0 : dir * 4,
      opacity: 0,
      transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.5, ease: easeIn },
    }),
  };

  const lineVariants: Variants = {
    enter: { opacity: 0, y: shouldReduceMotion ? 0 : 14 },
    center: { opacity: 1, y: 0, transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.5, ease: easeOut } },
    exit: { opacity: 0, y: shouldReduceMotion ? 0 : -8 },
  };

  return (
    <section className="relative w-full overflow-hidden min-h-[78svh] md:min-h-[75svh]" style={backgroundStyle}>
      <motion.div
        key={`wipe-${activeSlide.id}-${current}`}
        className="absolute inset-0 z-[1]"
        style={activeSlide.bg_type === "image"
          ? { backgroundImage: `url(${activeSlide.bg_value})`, backgroundSize: "cover", backgroundPosition: "center" }
          : { backgroundColor: activeSlide.bg_value || "#11161b" }}
        initial={{ clipPath: "polygon(110% 0, 110% 0, 110% 100%, 110% 100%)" }}
        animate={{ clipPath: "polygon(-10% 0, 100% 0, 120% 100%, 10% 100%)" }}
        transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.85, ease: easeExpo }}
        aria-hidden
      />
      <div className={overlayClass} />
      <div className="hero-tech-grid" aria-hidden />
      <div
        className="pointer-events-none absolute bottom-0 left-0 z-[2] h-32 w-full"
        style={{ background: `linear-gradient(to bottom, transparent, ${bottomFadeColor || "#0f5458"})` }}
        aria-hidden
      />
      {!isMobile && (
        <div className="hero-particles" aria-hidden>
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
      )}

      <div className="relative z-10 min-h-[78svh] md:min-h-[75svh] max-w-7xl mx-auto px-3 sm:px-5 md:px-10 grid md:grid-cols-2 items-center gap-5 md:gap-8 py-5 md:py-0">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={`img-${activeSlide.id}-${current}`}
            custom={direction}
            variants={imageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="order-1 md:order-2 flex justify-center md:justify-end items-end"
          >
            <div
              className="hero-product-wrap"
              onMouseMove={(event) => {
                if (isMobile) return;
                const rect = (event.currentTarget as HTMLDivElement).getBoundingClientRect();
                const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
                const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
                setTilt({ x: ny * -3, y: nx * 4 });
                setParallax({ x: nx * 8, y: ny * 6 });
              }}
              onMouseLeave={() => {
                setTilt({ x: 0, y: 0 });
                setParallax({ x: 0, y: 0 });
              }}
            >
              {heroImage ? (
                <img
                  src={heroImage}
                  alt={activeSlide.headline}
                  className="hero-product-image w-full max-w-[320px] max-h-[34svh] md:max-h-none md:max-w-[520px] object-contain drop-shadow-[0_28px_35px_rgba(0,0,0,0.5)]"
                  style={{ transform: imageTransform }}
                />
              ) : (
                <div className="w-[240px] h-[240px] bg-transparent" />
              )}
              {!isMobile && <div className="hero-product-reflection" />}
            </div>
          </motion.div>
        </AnimatePresence>

        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={`content-${activeSlide.id}-${current}`}
            custom={direction}
            variants={contentVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="order-2 md:order-1 space-y-3 md:space-y-5"
            style={{ color: activeSlide.text_color || "#ffffff" }}
          >
            <motion.h1 variants={lineVariants} className="text-[2rem] md:text-6xl font-black leading-[0.95] uppercase tracking-tight break-words">{activeSlide.headline}</motion.h1>
            {activeSlide.subtext ? <motion.p variants={lineVariants} className="text-sm md:text-sm opacity-90 max-w-md break-words">{activeSlide.subtext}</motion.p> : null}
            {typeof currentPrice === "number" && (
              <div className="space-y-1">
                {hasPromotion && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm opacity-70 line-through">R${originalPrice!.toFixed(2)}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-red-600 text-white font-bold">-{discountPercent}%</span>
                  </div>
                )}
                <div className="text-2xl md:text-3xl font-black">R${currentPrice.toFixed(2)}</div>
              </div>
            )}

            <motion.div variants={lineVariants} className="flex w-full items-center justify-between md:justify-start gap-2">
              <button
                type="button"
                onClick={() => onSecondaryCtaClick?.(activeSlide.product_url || productUrl, activeSlide)}
                className="order-1 cta-btn cta-btn-secondary h-12 md:h-14 min-w-0 w-[42%] md:w-auto md:min-w-[180px] inline-flex items-center justify-center gap-2 px-2 md:px-6 rounded-2xl font-bold text-[10px] md:text-xs uppercase tracking-[0.08em] border"
                style={{ backgroundColor: activeSlide.cta_secondary_bg_color || "rgba(255,255,255,0.06)", color: activeSlide.cta_secondary_text_color || "rgba(255,255,255,0.84)", borderColor: "rgba(255,255,255,0.22)" }}
              >
                {activeSlide.cta_secondary_label || "Learn more"}
              </button>
              <button
                type="button"
                onClick={() => onCtaClick?.(activeSlide.product_url || productUrl, activeSlide)}
                className="order-2 cta-btn cta-btn-primary h-14 md:h-14 min-w-0 w-[58%] md:w-auto md:min-w-[252px] inline-flex items-center justify-center gap-2 px-3 md:px-8 rounded-2xl font-bold text-[11px] md:text-sm uppercase tracking-[0.1em]"
                style={{ backgroundColor: activeSlide.cta_bg_color || "#1A5335", color: activeSlide.cta_text_color || "#ffffff" }}
              >
                {activeSlide.cta_label || "Shop now"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>

            <button
              type="button"
              onClick={() => onSecondaryCtaClick?.(activeSlide.product_url || productUrl, activeSlide)}
              className="hero-inline-link text-left text-xs md:text-sm font-semibold tracking-wide"
            >
              Explorar colecao
            </button>

            {total > 1 && (
              <motion.div variants={lineVariants} className="pt-1 flex items-center gap-2">
                {normalizedSlides.map((slide, index) => (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => goTo(index)}
                    className={`h-2.5 rounded-full transition-all ${index === current ? "w-10 bg-white" : "w-5 bg-white/35 hover:bg-white/60"}`}
                    aria-label={`Ir para slide ${index + 1}`}
                  />
                ))}
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
};
