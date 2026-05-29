import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Eye, Heart, Rows3, ShoppingCart, SunMedium } from "lucide-react";
import { motion } from "motion/react";
import { useApp } from "../context";
import { useHeroConfig } from "../hooks/useHeroConfig";
import { useHomeConfig } from "../hooks/useHomeConfig";
import { HeroBanner } from "./HeroBanner";
import { OptimizedImage } from "./OptimizedImage";

const sectionReveal = {
  initial: { opacity: 0, y: 14 },
  whileInView: { opacity: 1, y: 0 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  viewport: { once: false, amount: 0.2 },
} as const;

const itemReveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: false, amount: 0.2 },
} as const;

const benefitIcons = {
  Eye,
  SunMedium,
  Rows3,
} as const;

interface ProductCardProps {
  product: any;
  media: string[];
  onSelect: (product: any) => void;
  onAdd: (product: any) => void;
}

const ProductCard = memo(({ product, media, onSelect, onAdd }: ProductCardProps) => {
  const [currentImage, setCurrentImage] = useState(0);

  useEffect(() => {
    setCurrentImage(0);
  }, [product.id]);

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#0f1115] transition-all duration-300 hover:-translate-y-1 hover:border-white/20">
      {product.tag ? (
        <span className="absolute left-4 top-4 z-10 rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white">
          {String(product.tag)}
        </span>
      ) : null}
      <button
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        className="absolute right-4 top-4 z-10 text-white/60 transition hover:text-white"
      >
        <Heart className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => onSelect(product)}
        className="block w-full text-left"
        onMouseEnter={() => media.length > 1 && setCurrentImage(1)}
        onMouseLeave={() => setCurrentImage(0)}
      >
        <div className="flex h-64 items-center justify-center bg-gradient-to-b from-white/[0.04] to-transparent p-8">
          <OptimizedImage
            src={media[currentImage] || product.image}
            alt={product.name}
            className="h-full w-full transition duration-500 group-hover:scale-105"
            objectFit="contain"
            sizes="(max-width: 768px) 48vw, 24vw"
          />
        </div>
      </button>
      <div className="space-y-3 p-5">
        <p className="text-xs font-medium uppercase tracking-wide text-white/45">{product.category}</p>
        <h3 className="line-clamp-2 min-h-[48px] text-base font-medium text-white">{product.name}</h3>
        <div className="flex items-end gap-3">
          <strong className="text-xl font-semibold text-white">R${product.price.toFixed(2).replace(".", ",")}</strong>
          {product.originalPrice ? (
            <span className="text-sm text-white/35 line-through">
              R${product.originalPrice.toFixed(2).replace(".", ",")}
            </span>
          ) : null}
        </div>
        <button
          onClick={(event) => {
            event.preventDefault();
            onAdd(product);
          }}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 active:scale-[0.98]"
        >
          <ShoppingCart className="h-4 w-4" />
          Comprar agora
        </button>
      </div>
    </article>
  );
});
ProductCard.displayName = "ProductCard";

const editorialBlockStyle = (position: number) => {
  const slot = position % 3;
  if (slot === 0) {
    return {
      wrapper: "lg:col-span-6",
      image: "aspect-[4/3]",
      text: "max-w-[92%]",
      title: "text-3xl md:text-5xl",
    };
  }
  if (slot === 1) {
    return {
      wrapper: "lg:col-span-3 lg:pt-8",
      image: "aspect-[3/4]",
      text: "max-w-full",
      title: "text-2xl md:text-3xl",
    };
  }
  return {
    wrapper: "lg:col-span-3 lg:pt-20",
    image: "aspect-[3/4]",
    text: "max-w-full",
    title: "text-3xl md:text-4xl",
  };
};

export const HomeView: React.FC = () => {
  const { products, setView, selectProduct, addToCart } = useApp();
  const { config: heroConfig, loading: heroLoading } = useHeroConfig();
  const { config: homeConfig } = useHomeConfig();
  const [featuredImageIndex, setFeaturedImageIndex] = useState(0);
  const [activeFilter, setActiveFilter] = useState<"best" | "new" | "kits">("best");
  const [toast, setToast] = useState<string | null>(null);

  const heroLinkedProduct = useMemo(
    () => products.find((product) => product.id === heroConfig.product_id) || null,
    [heroConfig.product_id, products]
  );

  const editorialSections = useMemo(
    () => [...homeConfig.editorial_sections].sort((a, b) => a.displayOrder - b.displayOrder),
    [homeConfig.editorial_sections]
  );

  const featuredProduct = useMemo(() => {
    if (homeConfig.featured_product.product_id) {
      return products.find((product) => product.id === homeConfig.featured_product.product_id) || null;
    }
    return products[0] || null;
  }, [homeConfig.featured_product.product_id, products]);

  const featuredImages = useMemo(() => {
    const hasCustomMain = Boolean(homeConfig.featured_product.main_image?.trim());
    const images = hasCustomMain
      ? [
          homeConfig.featured_product.main_image,
          ...(homeConfig.featured_product.secondary_images || []),
          featuredProduct?.image,
          ...(featuredProduct?.gallery || []),
        ].filter((item): item is string => Boolean(item))
      : [featuredProduct?.image, ...(featuredProduct?.gallery || [])].filter((item): item is string => Boolean(item));
    return Array.from(new Set(images));
  }, [featuredProduct, homeConfig.featured_product.main_image, homeConfig.featured_product.secondary_images]);

  useEffect(() => {
    if (featuredImages.length <= 1) return;
    const timer = setInterval(() => {
      setFeaturedImageIndex((prev) => (prev + 1) % featuredImages.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [featuredImages.length]);

  const filteredProducts = useMemo(() => {
    const byTag = (keywords: string[]) =>
      products.filter((product) =>
        keywords.some((keyword) => `${product.tag || ""} ${product.subtitle || ""}`.toLowerCase().includes(keyword))
      );

    if (activeFilter === "best") {
      const matches = byTag(["best", "mais vendido", "seller"]);
      return (matches.length ? matches : products).slice(0, 7);
    }
    if (activeFilter === "new") {
      const matches = byTag(["new", "lançamento", "arrival", "release"]);
      return (matches.length ? matches : products.slice(2)).slice(0, 7);
    }
    const matches = byTag(["kit", "combo", "bundle"]);
    return (matches.length ? matches : products.slice(4)).slice(0, 7);
  }, [activeFilter, products]);

  const resolveProductMedia = useCallback(
    (product: any) => {
      const override = homeConfig.product_gallery?.[product.id];
      const media = [
        product.image,
        override?.hover_image,
        override?.setup_image,
        ...(override?.images || []),
        ...(product.gallery || []),
      ].filter((item): item is string => Boolean(item));
      return Array.from(new Set(media));
    },
    [homeConfig.product_gallery]
  );

  const handleAddToCart = useCallback(
    (product: any) => {
      addToCart(product, 1);
      setToast(`${product.name} adicionado ao carrinho`);
    },
    [addToCart]
  );

  const handleEditorialClick = useCallback(
    (ctaLink: string) => {
      if (!ctaLink) return;
      if (ctaLink.startsWith("http")) {
        window.open(ctaLink, "_blank", "noopener,noreferrer");
        return;
      }
      setView("catalog");
    },
    [setView]
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div
      className="pb-20 text-[#e8eef6]"
      style={{ background: "radial-gradient(circle, #0A2540 0%, #003b73 100%)" }}
    >
      <div className="border-b border-[#1a2632] bg-[#0a1118] px-4 py-2 text-center text-[11px] text-[#b9c8d8]">
        Entrega nacional · Checkout seguro · Garantia oficial VOID
      </div>

      {heroLoading ? (
        <section className="relative min-h-[78svh] w-full bg-[#0b0e14]" />
      ) : (
        <HeroBanner
          bgType={heroConfig.bg_type}
          bgValue={heroConfig.bg_value}
          productImageUrl={heroConfig.product_image_url || heroLinkedProduct?.image || null}
          productImages={[
            heroConfig.product_image_url,
            ...(heroConfig.product_images || []),
            heroLinkedProduct?.image,
            ...(heroLinkedProduct?.gallery || []),
          ].filter((item): item is string => Boolean(item))}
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
          onCtaClick={() => {
            if (heroLinkedProduct) selectProduct(heroLinkedProduct);
            setView(heroLinkedProduct ? "details" : "catalog");
          }}
          onSecondaryCtaClick={() => {
            if (heroLinkedProduct) selectProduct(heroLinkedProduct);
            setView(heroLinkedProduct ? "details" : "catalog");
          }}
        />
      )}

      {toast ? (
        <div className="fixed bottom-6 right-6 z-50 rounded-lg bg-[#0f1a24] px-4 py-2 text-xs text-[#deebf8]">
          {toast}
        </div>
      ) : null}


      <motion.section {...sectionReveal} className="mx-auto mt-14 max-w-7xl px-6 md:px-8">
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 lg:grid-cols-12">
          {editorialSections.map((section, index) => {
            const style = editorialBlockStyle(index);
            return (
              <motion.article
                key={section.id}
                className={style.wrapper}
                {...itemReveal} 
                transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1], delay: Math.min(index * 0.12, 0.36) }}
              >
                <button
                  type="button"
                  onClick={() => handleEditorialClick(section.ctaLink)}
                  className="group block w-full text-left"
                >
                  <div className={`${style.image} overflow-hidden rounded-2xl`}>
                    <OptimizedImage
                      src={section.image}
                      alt={section.title}
                      className="h-full w-full transition duration-300 group-hover:scale-[1.02]"
                      objectFit="cover"
                      sizes="(max-width: 1024px) 100vw, 33vw"
                    />
                  </div>
                  <h2 className={`mt-5 ${style.text} font-medium leading-[1.08] text-white ${style.title}`}>
                    {section.title}
                  </h2>
                  <p className={`mt-3 ${style.text} text-base leading-relaxed text-[#95a7ba] line-clamp-3 md:text-lg`}>
                    {section.description}
                  </p>
                  <span className="mt-5 inline-block text-sm font-medium text-[#d8e7f7]">
                    {section.ctaText || "Descobrir →"}
                  </span>
                </button>
              </motion.article>
            );
          })}
        </div>
      </motion.section>

      <motion.section {...sectionReveal} className="mt-24 flex min-h-[80svh] w-full items-center bg-[#0f5458] py-12 md:py-16">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-6 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div className="order-2 lg:order-1">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#c6f0f2]">{homeConfig.featured_product.eyebrow}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white md:text-5xl">
              {homeConfig.featured_product.title}
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#daf7f8] md:text-base">
              {homeConfig.featured_product.description}
            </p>
            {featuredProduct ? (
              <button
                type="button"
                onClick={() => selectProduct(featuredProduct)}
                className="mt-7 inline-flex w-fit items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-semibold text-[#0b3437] transition hover:bg-[#f1f7f7]"
              >
                Ver produto
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : null}
            <ul className="mt-8 space-y-3">
              {homeConfig.featured_product.benefits.map((benefit) => {
                const Icon = benefitIcons[benefit.icon as keyof typeof benefitIcons] || Eye;
                return (
                  <li key={benefit.id} className="flex items-start gap-3 border-l-2 border-[#a8e2e3]/40 pl-3">
                    <Icon className="mt-0.5 h-4 w-4 text-[#d9fcfd]" />
                    <div>
                      <p className="text-sm font-medium text-white">{benefit.title}</p>
                      <p className="text-xs text-[#d4f0f2]">{benefit.description}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="order-1 lg:order-2">
            <div className="aspect-[16/11] overflow-hidden rounded-xl">
              <OptimizedImage
                src={featuredImages[featuredImageIndex] || featuredProduct?.image || homeConfig.featured_product.main_image}
                alt={featuredProduct?.name || "Produto destaque"}
                className="h-full w-full"
                objectFit="cover"
                priority
                sizes="(max-width: 1024px) 100vw, 45vw"
              />
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section {...sectionReveal} className="mx-auto mt-24 max-w-7xl px-6 md:px-8">
        <div className="mb-6 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between md:gap-6">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-blue-500 md:text-sm md:tracking-wide">
              Destaques
            </p>
            <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl md:text-6xl">
              Produtos em destaque
            </h2>
            <p className="mt-3 max-w-xl text-sm text-white/60 md:mt-4 md:text-base">
              Tecnologia premium para elevar o seu setup.
            </p>
          </div>
          <div className="hidden md:flex md:gap-3">
            <button
              onClick={() => setActiveFilter("best")}
              className={`whitespace-nowrap rounded-xl border px-5 py-3 text-sm transition ${
                activeFilter === "best"
                  ? "border-white/30 text-white"
                  : "border-white/10 text-white/70 hover:border-white/25 hover:text-white"
              }`}
            >
              Mais vendidos
            </button>
            <button
              onClick={() => setActiveFilter("new")}
              className={`whitespace-nowrap rounded-xl border px-5 py-3 text-sm transition ${
                activeFilter === "new"
                  ? "border-white/30 text-white"
                  : "border-white/10 text-white/70 hover:border-white/25 hover:text-white"
              }`}
            >
              Lançamentos
            </button>
            <button
              onClick={() => setActiveFilter("kits")}
              className={`whitespace-nowrap rounded-xl border px-5 py-3 text-sm transition ${
                activeFilter === "kits"
                  ? "border-white/30 text-white"
                  : "border-white/10 text-white/70 hover:border-white/25 hover:text-white"
              }`}
            >
              Combos/Kits
            </button>
          </div>
        </div>
        <div className="sticky top-[64px] z-30 -mx-6 mb-6 flex gap-2 overflow-x-auto bg-[#12171f]/95 px-6 py-3 backdrop-blur-md md:hidden">
          <button
            onClick={() => setActiveFilter("best")}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-mono font-bold uppercase transition-all border ${
              activeFilter === "best"
                ? "bg-primary text-on-primary border-primary shadow-lg shadow-primary/20"
                : "bg-surface-container border-outline-variant/60 text-on-surface-variant hover:text-white"
            }`}
          >
            Mais vendidos
          </button>
          <button
            onClick={() => setActiveFilter("new")}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-mono font-bold uppercase transition-all border ${
              activeFilter === "new"
                ? "bg-primary text-on-primary border-primary shadow-lg shadow-primary/20"
                : "bg-surface-container border-outline-variant/60 text-on-surface-variant hover:text-white"
            }`}
          >
            Lançamentos
          </button>
          <button
            onClick={() => setActiveFilter("kits")}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-mono font-bold uppercase transition-all border ${
              activeFilter === "kits"
                ? "bg-primary text-on-primary border-primary shadow-lg shadow-primary/20"
                : "bg-surface-container border-outline-variant/60 text-on-surface-variant hover:text-white"
            }`}
          >
            Combos/Kits
          </button>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12">
          {filteredProducts.map((product, index) => {
            const spanClass = index < 4 ? "lg:col-span-3" : "lg:col-span-4";
            return (
              <motion.div
                key={product.id}
                className={spanClass}
                {...itemReveal}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1], delay: Math.min(index * 0.06, 0.3) }}
              >
                <ProductCard
                  product={product}
                  media={resolveProductMedia(product)}
                  onSelect={selectProduct}
                  onAdd={handleAddToCart}
                />
              </motion.div>
            );
          })}
        </div>
        <div className="mt-8 flex justify-center">
          <button
            onClick={() => setView("catalog")}
            className="inline-flex items-center gap-2 border-b border-[#2f6cff] pb-1 text-[#8ac0ff] transition hover:text-[#b8dbff]"
          >
            Ver todos os produtos <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </motion.section>

      <motion.section {...sectionReveal} className="mx-auto mt-28 max-w-7xl px-6 md:px-8">
        <div className="mb-8">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#88a8c9]">Community</p>
          <h2 className="text-3xl font-semibold tracking-tight text-white">
            Quem usa, aprova. Entre para o clube do Setup Perfeito.
          </h2>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {homeConfig.social_gallery.map((item, index) => (
            <motion.figure
              key={item.id}
              className={`group overflow-hidden rounded-xl ${index % 5 === 0 ? "md:col-span-2 md:row-span-2" : ""}`}
              {...itemReveal}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1], delay: Math.min(index * 0.06, 0.3) }}
            >
              <div className={index % 5 === 0 ? "aspect-[16/11]" : "aspect-square"}>
                <OptimizedImage
                  src={item.image}
                  alt={item.caption || "Setup community VOID"}
                  className="h-full w-full transition duration-300 group-hover:scale-[1.02]"
                  objectFit="cover"
                  sizes="(max-width: 768px) 50vw, 25vw"
                />
              </div>
            </motion.figure>
          ))}
        </div>
      </motion.section>
    </div>
  );
};
