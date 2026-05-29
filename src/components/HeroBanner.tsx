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
    : { backgroundColor: bgValue || "#2d32f0" };
  const overlayClass = bgType === "image"
    ? "absolute inset-0 bg-black/20"
    : "absolute inset-0 bg-gradient-to-r from-[#2f33f6]/95 via-[#342df3]/90 to-[#2d2adf]/85";

  const hasPromotion = typeof currentPrice === "number" && typeof originalPrice === "number" && originalPrice > currentPrice;
  const discountPercent = hasPromotion ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0;
  const imageTransform = isMobile
    ? "translate3d(0,0,0)"
    : `translate3d(${parallax.x}px, ${parallax.y}px, 0) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`;
  const imagePool = Array.from(
    new Set([productImageUrl, ...(productImages || [])].filter((item): item is string => Boolean(item)))
  );
  const primaryImage = imagePool[0] || null;
  const secondaryImage = imagePool.find((image) => image !== primaryImage) || null;
  const [secondaryLoaded, setSecondaryLoaded] = useState(false);
  const [isHoveringProduct, setIsHoveringProduct] = useState(false);
  const [secondaryFailed, setSecondaryFailed] = useState(false);

  useEffect(() => {
    setIsHoveringProduct(false);
    setSecondaryFailed(false);
    if (!secondaryImage) {
      setSecondaryLoaded(false);
      return;
    }
    const probe = new Image();
    probe.onload = () => setSecondaryLoaded(true);
    probe.onerror = () => {
      setSecondaryLoaded(false);
      setSecondaryFailed(true);
    };
    probe.src = secondaryImage;
    return () => {
      probe.onload = null;
      probe.onerror = null;
    };
  }, [secondaryImage]);
  const canSwap = Boolean(secondaryImage && secondaryLoaded && !secondaryFailed);

  return (
    <section className="relative w-full overflow-hidden min-h-[78svh] md:min-h-[75svh]" style={backgroundStyle}>
      <div className={overlayClass} />
      <div className="hero-tech-grid" aria-hidden />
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
            {primaryImage ? (
              canSwap ? (
                <div
                  className="relative w-full max-w-[320px] h-[34svh] md:h-[62svh] md:max-h-[620px] md:max-w-[520px] cursor-pointer"
                  onMouseEnter={() => setIsHoveringProduct(true)}
                  onMouseLeave={() => setIsHoveringProduct(false)}
                >
                  <img
                    src={primaryImage}
                    alt={headline}
                    className={`absolute inset-0 h-full w-full object-contain hero-product-image drop-shadow-[0_28px_35px_rgba(0,0,0,0.5)] transition-all duration-500 ease-in-out ${
                      isHoveringProduct ? "opacity-0 scale-95" : "opacity-100 scale-100"
                    }`}
                    style={{ transform: imageTransform }}
                  />
                  <img
                    src={secondaryImage!}
                    alt={`${headline} - alternativa`}
                    className={`absolute inset-0 h-full w-full object-contain hero-product-image drop-shadow-[0_28px_35px_rgba(0,0,0,0.5)] transition-all duration-500 ease-in-out ${
                      isHoveringProduct ? "opacity-100 scale-100" : "opacity-0 scale-105"
                    }`}
                    style={{ transform: imageTransform }}
                    onError={() => {
                      setSecondaryFailed(true);
                      setIsHoveringProduct(false);
                    }}
                  />
                </div>
              ) : (
                <>
                  <img
                    src={primaryImage}
                    alt={headline}
                    className="hero-product-image w-full max-w-[320px] max-h-[34svh] md:max-h-none md:max-w-[520px] object-contain drop-shadow-[0_28px_35px_rgba(0,0,0,0.5)]"
                    style={{ transform: imageTransform }}
                  />
                </>
              )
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
              className="order-1 cta-btn cta-btn-secondary inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wide border"
              style={{ backgroundColor: ctaSecondaryBgColor || "transparent", color: ctaSecondaryTextColor || "#ffffff", borderColor: ctaSecondaryTextColor || "#ffffff" }}
            >
              {ctaSecondaryLabel || "Learn more"}
            </button>
            <button
              type="button"
              onClick={() => onCtaClick?.(productUrl)}
              className="order-2 cta-btn cta-btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wide transition-colors"
              style={{ backgroundColor: ctaBgColor || "#ffffff", color: ctaTextColor || "#000000" }}
            >
              {ctaLabel || "Shop now"}
              <ArrowRight className="w-3.5 h-3.5" />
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
