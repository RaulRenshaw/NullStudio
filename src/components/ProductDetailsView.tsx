import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Heart, Star } from "lucide-react";
import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";
import { useApp } from "../context";
import { supabase, supabaseDb } from "../lib/supabase";
import { useSeoMeta } from "../lib/seo";
import { getProductConversionCopy } from "../lib/conversionCopy";
import { getBlogCategoryHref, getBlogPostBySlug, getBlogPostHref } from "../lib/blog";
import { buildBreadcrumbSchema, buildProductSchema, useJsonLd } from "../lib/schema";
import { categoryPath } from "../lib/routes";
import { buildProductSeoDescription, buildProductSeoTitle, inferProductBrand } from "../lib/productSeo";
import { normalizeCatalogCategorySlug } from "../lib/blog";

interface ProductReview {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  text: string;
  image_url?: string | null;
  image_urls?: string[] | null;
  video_url?: string | null;
  created_at: string;
}

interface AccordionItem {
  key: string;
  title: string;
  content: string;
}

interface MediaItem {
  type: "image" | "video";
  src: string;
  thumb: string;
}

const FractionalStars: React.FC<{ rating: number; size?: string }> = ({ rating, size = "h-4 w-4" }) => {
  const safe = Math.max(0, Math.min(5, Number(rating) || 0));
  const rounded = Math.round(safe * 2) / 2;
  return (
    <div className="flex items-center text-primary">
      {[0, 1, 2, 3, 4].map((idx) => {
        const fillPct = Math.max(0, Math.min(100, (rounded - idx) * 100));
        return (
          <span key={idx} className="relative inline-flex">
            <Star className={`${size} text-primary/25`} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fillPct}%` }}>
              <Star className={`${size} fill-current text-primary`} />
            </span>
          </span>
        );
      })}
    </div>
  );
};

const ReviewStars: React.FC<{ rating: number; size?: string }> = ({ rating, size = "h-4 w-4" }) => {
  const safe = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return (
    <div className="flex items-center text-primary">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star key={value} className={`${size} ${value <= safe ? "fill-current text-primary" : "text-primary/25"}`} />
      ))}
    </div>
  );
};

export const ProductDetailsView: React.FC = () => {
  const location = useLocation();
  const { products, users, selectedProduct, addToCart, selectProduct, setView, favorites, toggleFavorite, currentUser } = useApp();
  const product = products.find((p) => p.id === selectedProduct?.id) || selectedProduct || products[0];
  useSeoMeta({
    title: product ? buildProductSeoTitle(product) : "Produto",
    description: product ? buildProductSeoDescription(product) : "Detalhes do produto da VOID Shop.",
    canonicalPath: location.pathname,
    image: product?.image || null,
    type: "product",
  });
  const categorySlug = useMemo(() => product ? normalizeCatalogCategorySlug(product.category.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")) : "", [product]);
  const blogLeadPost = useMemo(
    () => getBlogPostBySlug(categorySlug === "carregadores" || categorySlug === "power-banks" ? "como-escolher-power-bank" : categorySlug === "gamer" ? "melhor-mouse-home-office" : categorySlug === "setup" ? "melhor-iluminacao-para-setup" : null),
    [categorySlug],
  );
  const productCopy = useMemo(() => getProductConversionCopy(product), [product]);
  const mediaItems = useMemo<MediaItem[]>(() => {
    if (!product) return [];
    const imageItems = [product.image, ...(product.gallery || [])]
      .filter(Boolean)
      .map((src) => ({ type: "image" as const, src, thumb: src }));
    const videoItems = product.hoverVideoUrl
      ? [{ type: "video" as const, src: product.hoverVideoUrl, thumb: product.image }]
      : [];
    return [...imageItems, ...videoItems];
  }, [product]);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewImages, setReviewImages] = useState<File[]>([]);
  const [reviewVideo, setReviewVideo] = useState<File | null>(null);
  const [savingReview, setSavingReview] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);
  const [reviewsVisibleCount, setReviewsVisibleCount] = useState(5);
  const [recommendationIds, setRecommendationIds] = useState<string[]>([]);
  const [upsellSelectedIds, setUpsellSelectedIds] = useState<string[]>([]);
  const [openAccordion, setOpenAccordion] = useState<string>("specs");
  const [zoomOrigin, setZoomOrigin] = useState("50% 50%");
  const [videoPaused, setVideoPaused] = useState(false);

  useEffect(() => {
    setActiveMediaIndex(0);
    setQty(1);
    setReviewsVisibleCount(5);
  }, [mediaItems.length]);

  useEffect(() => {
    const run = async () => {
      if (!supabase || !product?.id) {
        setRecommendationIds([]);
        return;
      }
      const ids = await supabaseDb.fetchProductRecommendationIds(product.id);
      setRecommendationIds(ids || []);
    };
    run();
  }, [product?.id]);

  useEffect(() => {
    if (!mediaItems.length) return;
    const current = mediaItems[activeMediaIndex];
    if (current?.type === "video") return;
    const timer = setTimeout(() => {
      setActiveMediaIndex((prev) => (prev + 1) % mediaItems.length);
    }, 3500);
    return () => clearTimeout(timer);
  }, [activeMediaIndex, mediaItems]);

  useEffect(() => {
    setVideoPaused(false);
  }, [activeMediaIndex]);

  useEffect(() => {
    const run = async () => {
      if (!supabase || !product?.id) return;
      const { data } = await supabase
        .from("product_reviews")
        .select("id, product_id, user_id, rating, text, image_url, image_urls, video_url, created_at")
        .eq("product_id", product.id)
        .order("created_at", { ascending: false });
      setReviews((data || []) as ProductReview[]);
    };
    run();
  }, [product?.id]);

  if (!product) {
    return (
      <div className="py-20 text-center">
        <button onClick={() => setView("catalog")} className="rounded bg-primary px-4 py-2 text-on-primary">Voltar ao catalogo</button>
      </div>
    );
  }

  const avgRating = reviews.length ? reviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / reviews.length : Number(product.rating || 0);
  const ratingDisplay = avgRating ? avgRating.toFixed(1) : "4.9";
  const installments = (product.price / 12).toFixed(2).replace(".", ",");
  const urgencyStock = typeof product.stock === "number" ? Math.max(0, product.stock) : 8;
  const activeViewers = 11 + (Number(product.id?.slice(-1)) || 0);
  const recommendedProducts = products.filter((p) => recommendationIds.includes(p.id)).slice(0, 4);
  const setupProducts = recommendedProducts.slice(0, 4);

  useEffect(() => {
    setUpsellSelectedIds(setupProducts.slice(0, 3).map((item) => item.id));
  }, [product?.id, recommendationIds.join("|"), setupProducts.length]);

  const hasSetupKit = setupProducts.length >= 2;
  const upsellItems = [product, ...setupProducts.filter((item) => upsellSelectedIds.includes(item.id))];
  const upsellTotal = upsellItems.reduce((sum, item) => sum + Number(item.price || 0), 0);
  const selectedRecommendedProducts = setupProducts.filter((item) => upsellSelectedIds.includes(item.id));
  const hasSelectedRecommendedProduct = selectedRecommendedProducts.length > 0;
  useJsonLd(
    `product-breadcrumb-${product.id}`,
    buildBreadcrumbSchema([
      { name: "Home", url: "/" },
      { name: product.category, url: categoryPath(categorySlug) },
      { name: product.name, url: location.pathname },
    ]),
  );
  useJsonLd(
    `product-schema-${product.id}`,
    buildProductSchema({
      name: product.name,
      description: product.description,
      url: location.pathname,
      image: product.image,
      brand: inferProductBrand(product),
      sku: product.sku || product.id,
      gtin: product.gtin || product.ean || null,
      price: product.price,
      availability: product.stock === 0 ? "OutOfStock" : "InStock",
      aggregateRating: reviews.length > 0
        ? {
            ratingValue: avgRating,
            reviewCount: reviews.length,
          }
        : product.rating
          ? {
              ratingValue: Number(product.rating),
              reviewCount: Number(product.reviewsCount || 1),
            }
          : null,
      reviews: reviews.slice(0, 3).map((review) => ({
        author: "Cliente verificado",
        ratingValue: Number(review.rating || 0),
        body: review.text,
      })),
    }),
  );
  const whyChooseItems = useMemo(() => {
    return Array.isArray(product?.whyChoose)
      ? product.whyChoose
          .map((item) => String(item || "").trim())
          .filter(Boolean)
          .slice(0, 4)
      : [];
  }, [product?.whyChoose]);

  const accordionItems: AccordionItem[] = [
    {
      key: "specs",
      title: "Especificacoes",
      content: product.specs && Object.keys(product.specs).length > 0
        ? Object.entries(product.specs).filter(([, v]) => v).map(([k, v]) => `${k}: ${String(v)}`).join("\n")
        : "Especificacoes detalhadas serao atualizadas em breve.",
    },
    {
      key: "compat",
      title: "Compatibilidade",
      content: "Compativel com Windows, macOS e Linux. Funciona via USB/Bluetooth conforme o modelo.",
    },
    {
      key: "box",
      title: "Conteudo da caixa",
      content: `${product.name}\nCabo/Adaptador (quando aplicavel)\nGuia rapido e garantia`,
    },
    {
      key: "warranty",
      title: "Garantia",
      content: "Garantia nacional de 90 dias com suporte VOID.",
    },
  ];

  const submitReview = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !currentUser || !product?.id || !reviewText.trim()) return;

    setSavingReview(true);
    setReviewFeedback("Otimizando e enviando midias...");
    const uploadedImages = await Promise.all(reviewImages.map((file) => supabaseDb.uploadReviewImage(file)));
    const imageUrls = uploadedImages.filter((url): url is string => Boolean(url));
    const imageUrl = imageUrls[0] || null;
    const videoUrl = reviewVideo ? await supabaseDb.uploadReviewVideo(reviewVideo) : null;

    const { error } = await supabase.from("product_reviews").insert({
      product_id: product.id,
      user_id: currentUser.id,
      rating,
      text: reviewText.trim(),
      image_url: imageUrl,
      image_urls: imageUrls,
      video_url: videoUrl,
    });

    setSavingReview(false);

    if (!error) {
      setReviewText("");
      setReviewImages([]);
      setReviewVideo(null);
      setReviewFeedback("Avaliacao enviada com sucesso.");
      const { data } = await supabase
        .from("product_reviews")
        .select("id, product_id, user_id, rating, text, image_url, image_urls, video_url, created_at")
        .eq("product_id", product.id)
        .order("created_at", { ascending: false });
      setReviews((data || []) as ProductReview[]);
    } else {
      setReviewFeedback("Erro ao enviar avaliacao. Tente novamente.");
    }
  };

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden bg-background px-4 pb-24 pt-6 text-on-surface md:px-8">
      <button onClick={() => setView("catalog")} className="mb-6 inline-flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1 text-xs font-mono hover:border-primary hover:text-primary">
        <ArrowLeft className="h-3.5 w-3.5" /> VOLTAR AO CATALOGO
      </button>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-[90px_1.05fr_0.95fr]">
        <div className="hidden flex-col gap-2 lg:flex">
          {mediaItems.map((item, idx) => (
            <button
              key={`${item.type}-${idx}`}
              onClick={() => setActiveMediaIndex(idx)}
              className={`relative h-[72px] w-[72px] overflow-hidden rounded-lg border bg-surface-container p-1.5 ${activeMediaIndex === idx ? "border-primary" : "border-outline-variant"}`}
            >
              <img src={item.thumb} alt="thumb" className="h-full w-full object-cover" />
              {item.type === "video" ? <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white/95">VIDEO</span> : null}
            </button>
          ))}
        </div>

        <div
          className="relative aspect-square w-full overflow-hidden rounded-2xl border border-outline-variant bg-surface-container"
          onMouseMove={(e) => {
            if (window.innerWidth < 1024) return;
            const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            setZoomOrigin(`${x}% ${y}%`);
          }}
          onMouseLeave={() => setZoomOrigin("50% 50%")}
        >
          {mediaItems[activeMediaIndex]?.type === "video" ? (
            <video
              key={mediaItems[activeMediaIndex].src}
              src={mediaItems[activeMediaIndex].src}
              autoPlay
              muted
              playsInline
              disablePictureInPicture
              controlsList="nodownload nofullscreen noremoteplayback noplaybackrate"
              className="block h-full w-full object-cover"
              onContextMenu={(e) => e.preventDefault()}
              onClick={(e) => {
                const video = e.currentTarget;
                if (video.paused) {
                  void video.play();
                  setVideoPaused(false);
                } else {
                  video.pause();
                  setVideoPaused(true);
                }
              }}
              onEnded={() => setActiveMediaIndex((prev) => (prev + 1) % mediaItems.length)}
            />
          ) : (
            <img
              src={mediaItems[activeMediaIndex]?.src || product.image}
              alt={product.name}
              className="block h-full w-full object-cover transition duration-200 lg:hover:scale-[1.08]"
              style={{ transformOrigin: zoomOrigin }}
            />
          )}
          {mediaItems.length > 1 ? (
            <>
              <button
                type="button"
                onClick={() => setActiveMediaIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length)}
                className="absolute left-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white lg:hidden"
                aria-label="Mídia anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveMediaIndex((prev) => (prev + 1) % mediaItems.length)}
                className="absolute right-2 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/40 text-white lg:hidden"
                aria-label="Próxima mídia"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </>
          ) : null}
          {mediaItems[activeMediaIndex]?.type === "video" && videoPaused ? (
            <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm font-bold text-white">
              Pausado
            </span>
          ) : null}
        </div>

        <div className="flex w-full gap-2 overflow-x-auto pb-1 lg:hidden">
          {mediaItems.map((item, idx) => (
            <button
              key={`mobile-${item.type}-${idx}`}
              onClick={() => setActiveMediaIndex(idx)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-surface-container p-1 ${activeMediaIndex === idx ? "border-primary" : "border-outline-variant"}`}
            >
              <img src={item.thumb} alt="thumb mobile" className="h-full w-full object-cover" />
              {item.type === "video" ? <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white/95">VIDEO</span> : null}
            </button>
          ))}
        </div>

        <div className="space-y-5">
          <p className="text-xs uppercase tracking-[0.18em] text-primary">{product.category}</p>
          <h1 className="text-4xl font-extrabold leading-tight">{product.name}</h1>

          <div className="flex items-center gap-2 text-sm text-on-surface-variant">
            <span className="font-bold text-on-surface">{ratingDisplay}</span>
            <FractionalStars rating={avgRating || 0} size="h-4 w-4" />
            <span>({reviews.length || product.reviewsCount || 248} avaliações)</span>
          </div>

          <div className="rounded-xl border border-outline-variant bg-surface p-4">
            {product.originalPrice ? <p className="text-sm text-on-surface-variant line-through">R${product.originalPrice.toFixed(2).replace(".", ",")}</p> : null}
            <p className="text-4xl font-extrabold text-primary">R${product.price.toFixed(2).replace(".", ",")}</p>
            <p className="mt-2 inline-flex rounded-full bg-primary/10 px-2 py-1 text-xs font-bold text-primary">Mais vendido da categoria</p>
          </div>

          {hasSetupKit ? (
            <div className="rounded-xl border border-outline-variant/70 bg-surface-container p-3">
              <h3 className="mb-2 text-sm font-bold uppercase tracking-wide">Complete seu Setup</h3>
              <div className="space-y-2">
                {setupProducts.map((item) => {
                  const checked = upsellSelectedIds.includes(item.id);
                  return (
                    <motion.button
                      key={`setup-kit-${item.id}`}
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      animate={{ scale: checked ? 1.03 : 1 }}
                      transition={{ duration: 0.2 }}
                      onClick={() => {
                        if (checked) setUpsellSelectedIds((prev) => prev.filter((id) => id !== item.id));
                        else setUpsellSelectedIds((prev) => [...prev, item.id]);
                      }}
                      className={`w-full rounded-lg border p-2 text-left transition-all duration-200 ${
                        checked ? "border-[#22c55e] bg-[#22c55e]/10" : "border-outline-variant/60 bg-surface"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <img src={item.image} alt={item.name} className="h-12 w-12 shrink-0 rounded-md object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-sm font-semibold">{item.name}</p>
                          <div className="mt-0.5 flex items-center gap-2">
                            <p className="text-sm font-bold text-primary">R${item.price.toFixed(2).replace(".", ",")}</p>
                            {item.originalPrice && item.originalPrice > item.price ? (
                              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                                Economize R${(item.originalPrice - item.price).toFixed(2).replace(".", ",")}
                              </span>
                            ) : null}
                          </div>
                        </div>
                        <div className={`flex h-6 w-6 items-center justify-center rounded-full border transition-all ${
                          checked ? "border-[#22c55e] bg-[#22c55e] text-white" : "border-outline-variant/70 text-transparent"
                        }`}>
                          <motion.span
                            initial={false}
                            animate={{ scale: checked ? 1 : 0.6, opacity: checked ? 1 : 0 }}
                            transition={{ duration: 0.2 }}
                          >
                            <Check className="h-4 w-4" />
                          </motion.span>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              <div className="mt-3 rounded-lg border border-outline-variant/60 bg-surface p-3 text-sm">
                <div className="mb-1 flex items-center justify-between"><span className="line-clamp-1">{product.name}</span><span className="font-bold">R${product.price.toFixed(2).replace(".", ",")}</span></div>
                {setupProducts.filter((item) => upsellSelectedIds.includes(item.id)).map((item) => (
                  <div key={`setup-summary-${item.id}`} className="mb-1 flex items-center justify-between text-on-surface-variant">
                    <span className="line-clamp-1">{item.name}</span><span>R${item.price.toFixed(2).replace(".", ",")}</span>
                  </div>
                ))}
                <div className="mt-2 flex items-center justify-between border-t border-outline-variant/50 pt-2">
                  <span className="font-bold uppercase tracking-wide">Total</span>
                  <span className="text-lg font-extrabold text-primary">R${upsellTotal.toFixed(2).replace(".", ",")}</span>
                </div>
              </div>
            </div>
          ) : null}
          <div className="flex gap-2">
            <button
              onClick={() => {
                addToCart(product, qty);
              }}
              className="flex-1 rounded-lg border border-outline-variant bg-surface px-4 py-3 text-sm font-bold uppercase tracking-wide"
            >
              {hasSelectedRecommendedProduct ? "Comprar Apenas Este Produto" : "Adicionar ao carrinho"}
            </button>
            <button
              onClick={(event) => {
                addToCart(product, qty);
                if (hasSelectedRecommendedProduct) {
                  selectedRecommendedProducts.forEach((item) => addToCart(item, 1));
                }
                setView("cart");
              }}
              className="flex-1 rounded-lg bg-primary px-4 py-3 text-sm font-bold uppercase tracking-wide text-on-primary"
            >
              Comprar agora
            </button>
            <button onClick={() => toggleFavorite(product.id)} className={`rounded-lg border px-3 py-3 ${favorites.includes(product.id) ? "border-primary text-primary" : "border-outline-variant text-on-surface-variant"}`}>
              <Heart className={`h-4 w-4 ${favorites.includes(product.id) ? "fill-current" : ""}`} />
            </button>
          </div>

          <div className="grid gap-2 rounded-2xl border border-outline-variant bg-surface-container p-4 text-sm text-on-surface-variant md:grid-cols-3">
            {productCopy.trustPoints.map((point) => (
              <div key={point} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{point}</span>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
            <p className="font-semibold text-primary">Alta procura</p>
            <p className="text-on-surface-variant">Restam {urgencyStock} unidades â€¢ {activeViewers} pessoas visualizando agora</p>
          </div>
        </div>
      </section>

      <section className="mt-12">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-primary">Por que escolher</p>
        {whyChooseItems.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-4">
            {whyChooseItems.map((item, index) => (
              <div key={`${item}-${index}`} className="rounded-xl border border-outline-variant bg-surface p-4 text-sm font-semibold text-on-surface">
                {item}
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-outline-variant bg-surface p-4 text-sm text-on-surface-variant">
            Essa seção ainda não foi configurada no admin.
          </div>
        )}
      </section>

      <section className="mt-10 rounded-xl border border-outline-variant bg-surface">
        {accordionItems.map((item) => {
          const open = openAccordion === item.key;
          return (
            <div key={item.key} className="border-b border-outline-variant last:border-none">
              <button
                type="button"
                onClick={() => setOpenAccordion(open ? "" : item.key)}
                className="flex w-full items-center justify-between px-5 py-4 text-left"
              >
                <span className="text-sm font-bold uppercase tracking-wide">{item.title}</span>
                <ChevronDown className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} />
              </button>
              {open ? <pre className="whitespace-pre-wrap px-5 pb-5 text-sm text-on-surface-variant">{item.content}</pre> : null}
            </div>
          );
        })}
      </section>

      <section className="mt-12 rounded-xl border border-outline-variant bg-surface p-6">
        <h2 className="text-xl font-bold">Enviar avaliação</h2>
        <p className="mt-1 text-sm text-on-surface-variant">Compartilhe sua experiência com este produto.</p>
        {currentUser ? (
          <form onSubmit={submitReview} className="mt-6 space-y-3">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  type="button"
                  key={value}
                  onClick={() => setRating(value)}
                  className="rounded p-1"
                  aria-label={`${value} estrela${value > 1 ? "s" : ""}`}
                >
                  <Star className={`h-6 w-6 ${value <= rating ? "fill-yellow-400 text-yellow-400" : "text-outline-variant"}`} />
                </button>
              ))}
            </div>
            <textarea value={reviewText} onChange={(e) => setReviewText(e.target.value)} required rows={4} className="w-full rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm" placeholder="Conte sua experiencia com o produto" />
            <div className="grid gap-3 md:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
                Fotos (WebP automatico, pode selecionar varias)
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setReviewImages(Array.from(e.target.files || []))}
                  className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm"
                />
                {reviewImages.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {reviewImages.map((file, index) => (
                      <button
                        type="button"
                        key={`${file.name}-${index}`}
                        onClick={() => setReviewImages((prev) => prev.filter((_, i) => i !== index))}
                        className="rounded border border-outline-variant px-2 py-1 text-[10px]"
                      >
                        {file.name} ×
                      </button>
                    ))}
                  </div>
                ) : null}
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-on-surface-variant">
                Video (apenas 1)
                <input type="file" accept="video/*" onChange={(e) => setReviewVideo(e.target.files?.[0] || null)} className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm" />
              </label>
            </div>
            {reviewFeedback ? <p className="text-xs text-primary">{reviewFeedback}</p> : null}
            <button disabled={savingReview} className="rounded-lg bg-primary px-4 py-2 text-sm font-bold text-on-primary disabled:opacity-70">{savingReview ? "Enviando..." : "Enviar avaliação"}</button>
          </form>
        ) : (
          <p className="mt-6 text-sm text-on-surface-variant">Faça login para deixar sua avaliação.</p>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-outline-variant bg-surface p-6">
        <h2 className="text-xl font-bold">Avaliações de clientes</h2>
        <p className="mt-1 text-sm text-on-surface-variant">Baseado em {reviews.length || product.reviewsCount || 248} avaliações</p>
        <div className="mt-6 space-y-4">
          {reviews.length === 0 ? <p className="text-sm text-on-surface-variant">Este produto ainda não recebeu avaliações.</p> : reviews.slice(0, reviewsVisibleCount).map((review) => (
            <article key={review.id} className="rounded-lg border border-outline-variant/60 bg-surface-container p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">{(users.find((user) => user.id === review.user_id)?.name || "U").slice(0, 1).toUpperCase()}</span><span className="text-sm font-semibold">{users.find((user) => user.id === review.user_id)?.name || "Cliente verificado"}</span></div>
                <span className="text-xs text-on-surface-variant">{new Date(review.created_at).toLocaleDateString("pt-BR")}</span>
              </div>
              <div className="mb-2">
                <ReviewStars rating={Number(review.rating || 0)} size="h-4 w-4" />
              </div>
              <p className="text-sm text-on-surface-variant">{review.text}</p>
              {((review.image_urls && review.image_urls.length > 0) || review.image_url) ? (
                <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3">
                  {((review.image_urls && review.image_urls.length > 0) ? review.image_urls : [review.image_url]).filter(Boolean).map((img, i) => (
                    <img key={`${review.id}-img-${i}`} src={img as string} alt="Foto da avaliação" className="h-28 w-full rounded-lg border border-outline-variant object-cover" />
                  ))}
                </div>
              ) : null}
              {review.video_url ? <video src={review.video_url} controls className="mt-3 max-h-72 w-full rounded-lg border border-outline-variant bg-black" /> : null}
            </article>
          ))}
        </div>
        {reviewsVisibleCount < reviews.length ? (
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() => setReviewsVisibleCount((prev) => prev + 5)}
              className="rounded-lg border border-outline-variant bg-surface px-4 py-2 text-xs font-mono font-bold uppercase tracking-wider text-on-surface hover:border-primary hover:text-primary"
            >
              Carregar mais comentários
            </button>
          </div>
        ) : null}
      </section>

      <section className="mt-6 rounded-xl border border-outline-variant bg-surface p-6">
        <h2 className="text-xl font-bold">{productCopy.relatedTitle}</h2>
        <p className="mt-1 text-sm text-on-surface-variant">{productCopy.relatedSubtitle}</p>
        {recommendedProducts.length > 0 ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {recommendedProducts.map((item) => (
              <article key={item.id} className="overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container">
                <button type="button" onClick={() => selectProduct(item)} className="block w-full text-left">
                  <img src={item.image} alt={item.name} className="h-40 w-full object-cover" />
                  <div className="space-y-1 p-4">
                    <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-primary">{item.category}</p>
                    <h3 className="line-clamp-2 text-sm font-semibold text-on-surface">{item.name}</h3>
                    <p className="text-sm font-bold text-primary">R${item.price.toFixed(2).replace(".", ",")}</p>
                  </div>
                </button>
                <div className="flex gap-2 border-t border-outline-variant/40 p-4">
                  <button type="button" onClick={() => selectProduct(item)} className="flex-1 rounded-lg border border-outline-variant px-3 py-2 text-xs font-bold uppercase tracking-wide text-on-surface">
                    Ver
                  </button>
                  <button type="button" onClick={() => addToCart(item, 1)} className="flex-1 rounded-lg bg-primary px-3 py-2 text-xs font-bold uppercase tracking-wide text-on-primary">
                    Comprar
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-on-surface-variant">Ainda estamos configurando recomendações para este produto.</p>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-outline-variant bg-surface p-6">
        <h2 className="text-xl font-bold">Perguntas frequentes</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {productCopy.faq.map((item) => (
            <article key={item.question} className="rounded-lg border border-outline-variant/60 bg-surface-container p-4">
              <h3 className="text-sm font-bold text-on-surface">{item.question}</h3>
              <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{item.answer}</p>
            </article>
          ))}
        </div>
      </section>

      {blogLeadPost ? (
        <section className="mt-6 rounded-xl border border-primary/20 bg-primary/10 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">Conteúdo relacionado</p>
              <h2 className="mt-2 text-xl font-bold text-white">{blogLeadPost.title}</h2>
              <p className="mt-2 text-sm text-on-surface-variant">{blogLeadPost.excerpt}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to={getBlogPostHref(blogLeadPost.slug)} className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-xs font-bold uppercase tracking-wide text-white">
                Abrir artigo <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link to={getBlogCategoryHref(blogLeadPost.categorySlug)} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wide text-on-primary">
                Ir para categoria
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      <div className="fixed inset-x-0 top-0 z-40 border-b border-outline-variant bg-surface/95 px-4 py-2 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div>
            <p className="line-clamp-1 text-sm font-semibold">{product.name}</p>
            <p className="text-sm font-bold text-primary">R${product.price.toFixed(2).replace(".", ",")}</p>
          </div>
          <button onClick={() => { addToCart(product, 1); setView("cart"); }} className="rounded-lg bg-primary px-4 py-2 text-xs font-bold uppercase tracking-wide text-on-primary">Comprar agora</button>
        </div>
      </div>
    </div>
  );
};




