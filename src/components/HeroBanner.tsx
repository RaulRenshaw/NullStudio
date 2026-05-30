import React, { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";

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
  onCtaClick?: (url: string) => void;
  onSecondaryCtaClick?: (url: string) => void;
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
  onCtaClick,
  onSecondaryCtaClick,
}) => {
  const isMobile = useMemo(() => {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(max-width: 767px)").matches;
  }, []);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (isMobile) {
      setTilt({ x: 0, y: 0 });
      setParallax({ x: 0, y: 0 });
    }
  }, [isMobile]);

  const backgroundStyle = bgType === "image"
    ? { backgroundImage: `url(${bgValue})`, backgroundSize: "cover", backgroundPosition: "center" as const }
    : { backgroundColor: bgValue || "#11161b" };
  const overlayClass = bgType === "image"
    ? "absolute inset-0 bg-black/20"
    : "absolute inset-0 bg-gradient-to-r from-[#11161b]/95 via-[#182028]/90 to-[#101720]/88";

  const hasPromotion = typeof currentPrice === "number" && typeof originalPrice === "number" && originalPrice > currentPrice;
  const discountPercent = hasPromotion ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0;
  const imageTransform = isMobile
    ? "translate3d(0,0,0)"
    : `translate3d(${parallax.x}px, ${parallax.y}px, 0) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`;
  const heroImage = productImageUrl || productImages?.find(Boolean) || null;

  return (
    <section className="relative w-full overflow-hidden min-h-[78svh] md:min-h-[75svh]" style={backgroundStyle}>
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
      <div className="relative z-10 min-h-[78svh] md:min-h-[75svh] max-w-7xl mx-auto px-6 md:px-10 grid md:grid-cols-2 items-center gap-5 md:gap-8 py-5 md:py-0">
        <div className="order-1 md:order-2 flex justify-center md:justify-end items-end">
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
                alt={headline}
                className="hero-product-image w-full max-w-[320px] max-h-[34svh] md:max-h-none md:max-w-[520px] object-contain drop-shadow-[0_28px_35px_rgba(0,0,0,0.5)]"
                style={{ transform: imageTransform }}
              />
            ) : (
              <div className="w-[240px] h-[240px] bg-transparent" />
            )}
            {!isMobile && <div className="hero-product-reflection" />}
          </div>
        </div>
        <div className="order-2 md:order-1 space-y-3 md:space-y-5" style={{ color: textColor || "#ffffff" }}>
          <h1 className="text-3xl md:text-6xl font-black leading-[0.95] uppercase tracking-tight">{headline}</h1>
          {subtext ? <p className="text-xs md:text-sm opacity-90 max-w-md">{subtext}</p> : null}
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
          <div className="flex items-center justify-between md:justify-start gap-2">
            <button
              type="button"
              onClick={() => onSecondaryCtaClick?.(productUrl)}
              className="order-1 cta-btn cta-btn-secondary h-12 md:h-14 min-w-[150px] md:min-w-[180px] inline-flex items-center justify-center gap-2 px-5 md:px-6 rounded-2xl font-bold text-[11px] md:text-xs uppercase tracking-[0.1em] border"
              style={{ backgroundColor: ctaSecondaryBgColor || "rgba(255,255,255,0.06)", color: ctaSecondaryTextColor || "rgba(255,255,255,0.84)", borderColor: "rgba(255,255,255,0.22)" }}
            >
              {ctaSecondaryLabel || "Learn more"}
            </button>
            <button
              type="button"
              onClick={() => onCtaClick?.(productUrl)}
              className="order-2 cta-btn cta-btn-primary h-14 md:h-14 min-w-[220px] md:min-w-[252px] inline-flex items-center justify-center gap-2 px-7 md:px-8 rounded-2xl font-bold text-xs md:text-sm uppercase tracking-[0.11em]"
              style={{ backgroundColor: ctaBgColor || "#1A5335", color: ctaTextColor || "#ffffff" }}
            >
              {ctaLabel || "Shop now"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => onSecondaryCtaClick?.(productUrl)}
            className="hero-inline-link text-left text-xs md:text-sm font-semibold tracking-wide"
          >
            Explorar coleção
          </button>
          </div>
      </div>
    </section>
  );
};
