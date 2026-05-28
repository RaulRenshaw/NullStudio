import React from "react";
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
  onCtaClick,
  onSecondaryCtaClick,
}) => {
  const backgroundStyle = bgType === "image"
    ? { backgroundImage: `url(${bgValue})`, backgroundSize: "cover", backgroundPosition: "center" as const }
    : { backgroundColor: bgValue || "#2d32f0" };
  const overlayClass = bgType === "image"
    ? "absolute inset-0 bg-black/20"
    : "absolute inset-0 bg-gradient-to-r from-[#2f33f6]/95 via-[#342df3]/90 to-[#2d2adf]/85";

  const hasPromotion = typeof currentPrice === "number" && typeof originalPrice === "number" && originalPrice > currentPrice;
  const discountPercent = hasPromotion ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0;

  return (
    <section className="relative w-full overflow-hidden min-h-[78svh] md:min-h-[75svh]" style={backgroundStyle}>
      <div className={overlayClass} />
      <div className="relative z-10 min-h-[78svh] md:min-h-[75svh] max-w-7xl mx-auto px-6 md:px-10 grid md:grid-cols-2 items-center gap-5 md:gap-8 py-5 md:py-0">
        <div className="order-1 md:order-2 flex justify-center md:justify-end items-end">
          {productImageUrl ? (
            <img
              src={productImageUrl}
              alt={headline}
              className="w-full max-w-[320px] max-h-[34svh] md:max-h-none md:max-w-[520px] object-contain drop-shadow-[0_28px_35px_rgba(0,0,0,0.5)]"
            />
          ) : (
            <div className="w-[240px] h-[240px] bg-transparent" />
          )}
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
              className="order-1 inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wide border"
              style={{ backgroundColor: ctaSecondaryBgColor || "transparent", color: ctaSecondaryTextColor || "#ffffff", borderColor: ctaSecondaryTextColor || "#ffffff" }}
            >
              {ctaSecondaryLabel || "Learn more"}
            </button>
            <button
              type="button"
              onClick={() => onCtaClick?.(productUrl)}
              className="order-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wide transition-colors"
              style={{ backgroundColor: ctaBgColor || "#ffffff", color: ctaTextColor || "#000000" }}
            >
              {ctaLabel || "Shop now"}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          </div>
      </div>
    </section>
  );
};
