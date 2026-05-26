import React, { useState, useEffect, useRef, useCallback } from "react";
import { useApp } from "../context";
import { Star, ShoppingCart, ShieldCheck, Heart, ArrowLeft, Layers, ChevronDown, ChevronUp, ZoomIn, ArrowRight } from "lucide-react";

// ─── RelatedProductCard com carousel automático ────────────────────────────────
interface RelatedProductCardProps {
  product: any;
  idx: number;
  onSelect: (p: any) => void;
}

const RelatedProductCard: React.FC<RelatedProductCardProps> = ({ product, idx, onSelect }) => {
  const images = [product.image, ...(product.gallery || [])].filter(Boolean);
  const [activeImg, setActiveImg] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCycle = useCallback(() => {
    if (images.length <= 1) return;
    let i = 0;
    timerRef.current = setInterval(() => {
      i = (i + 1) % images.length;
      setActiveImg(i);
    }, 3000);
  }, [images.length]);

  const stopCycle = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setActiveImg(0);
  }, []);

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  const prevImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (timerRef.current) clearInterval(timerRef.current);
    setActiveImg(prev => (prev - 1 + images.length) % images.length);
  };

  const nextImg = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (timerRef.current) clearInterval(timerRef.current);
    setActiveImg(prev => (prev + 1) % images.length);
  };

  return (
    <div
      onClick={() => onSelect(product)}
      onMouseEnter={startCycle}
      onMouseLeave={stopCycle}
      className="bg-surface border border-outline-variant/60 rounded-xl overflow-hidden cursor-pointer group hover:border-primary transition-all flex flex-col justify-between"
    >
      <div className="aspect-square bg-surface-container p-4 rounded-lg overflow-hidden relative flex items-center justify-center bg-[#131212]">
        <img src={images[activeImg] || product.image} alt={product.name} className="max-w-full max-h-full object-contain group-hover:scale-103 transition-transform duration-300" />
        
        {/* Setas — sempre visíveis no mobile, hover no desktop */}
        {images.length > 1 && (
          <>
            <button
              onClick={prevImg}
              className="absolute left-1 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-black/75 border border-white/10 text-white text-sm flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black transition-all duration-200 z-20"
            >‹</button>
            <button
              onClick={nextImg}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-black/75 border border-white/10 text-white text-sm flex items-center justify-center sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black transition-all duration-200 z-20"
            >›</button>
          </>
        )}
      </div>
      <div className="p-4 space-y-2">
        <h4 className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors line-clamp-2 leading-tight">{product.name}</h4>
        <p className="text-xs text-primary font-mono font-bold">R${product.price.toFixed(2).replace(".", ",")}</p>
        <button
          onClick={(e) => { e.stopPropagation(); onSelect(product); }}
          className="w-full px-3 py-2 bg-primary/20 text-primary border border-primary/50 text-[10px] font-bold font-mono rounded-lg hover:bg-primary/30 transition-all flex items-center justify-center gap-1"
        >
          <ArrowRight className="w-3 h-3" /> VER PRODUTO
        </button>
      </div>
    </div>
  );
};

export const ProductDetailsView: React.FC = () => {
  const {
    products,
    selectedProduct,
    addToCart,
    selectProduct,
    setView,
    favorites,
    toggleFavorite
  } = useApp();

  const currentId = selectedProduct?.id;
  const product = products.find(p => p.id === currentId) || selectedProduct || products[0];

  const allImages = product ? [product.image, ...(product.gallery || [])].filter(Boolean) : [];
  const [activeImage, setActiveImage] = useState(allImages[0] || "");
  const [qty, setQty] = useState(1);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [descExpanded, setDescExpanded] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [mobileImgIdx, setMobileImgIdx] = useState(0);

  useEffect(() => {
    if (product) {
      const imgs = [product.image, ...(product.gallery || [])].filter(Boolean);
      setActiveImage(imgs[0] || "");
      setQty(1);
      setDescExpanded(false);
      setMobileImgIdx(0);
    }
  }, [product]);

  if (!product) {
    return (
      <div className="bg-background text-on-surface py-20 text-center space-y-4">
        <h2 className="text-xl font-bold">Produto não encontrado</h2>
        <button onClick={() => setView("catalog")} className="px-4 py-2 bg-primary text-on-primary rounded font-mono text-xs">
          Voltar ao Catálogo
        </button>
      </div>
    );
  }

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const isFavorite = favorites.includes(product.id);
  const relatedProducts = products.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
  const currentImages = [product.image, ...(product.gallery || [])].filter(Boolean);

  // Mobile swipe
  const handleMobileSwipe = (dir: "next" | "prev") => {
    setMobileImgIdx(prev => {
      if (dir === "next") return (prev + 1) % currentImages.length;
      return (prev - 1 + currentImages.length) % currentImages.length;
    });
    setActiveImage(currentImages[dir === "next" ? (mobileImgIdx + 1) % currentImages.length : (mobileImgIdx - 1 + currentImages.length) % currentImages.length]);
  };

  const descIsLong = product.description.length > 220;

  return (
    <div className="bg-background text-on-surface select-none pb-16 max-w-7xl mx-auto px-4 md:px-8 leading-relaxed">

      {/* Toast alert */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-surface border border-primary text-primary px-5 py-3 rounded-lg shadow-xl flex items-center gap-2 animate-slide-in font-mono text-sm">
          <ShieldCheck className="w-5 h-5 text-primary" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <img src={activeImage} alt={product.name} className="max-w-full max-h-full object-contain rounded-xl" />
          <button className="absolute top-4 right-4 text-white text-2xl font-bold" onClick={() => setLightboxOpen(false)}>✕</button>
        </div>
      )}

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 py-6">
        <button
          onClick={() => setView("catalog")}
          className="p-1 px-3 hover:bg-surface-container-high rounded-lg text-outline hover:text-primary border border-outline-variant font-mono text-xs flex items-center gap-1 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> VOLTAR AO CATÁLOGO
        </button>
        <span className="text-outline text-xs font-mono">/</span>
        <span className="text-xs font-mono text-outline truncate">{product.category}</span>
        <span className="text-outline text-xs font-mono">/</span>
        <span className="text-xs font-mono text-on-surface-variant truncate max-w-[180px]">{product.name}</span>
      </div>

      {/* === GRID PRINCIPAL ALTERADA ===
          Mudamos o gap de 6/10 para 4/6 e definimos proporções explícitas de colunas:
          No desktop (lg), a imagem ocupa 1.3 partes do espaço e o texto ocupa 1 parte. 
      */}
      <div className="grid grid-cols-1 md:grid-cols-[auto_1.2fr_1fr] lg:grid-cols-[auto_1.3fr_1fr] gap-4 lg:gap-6 items-start mb-16">

        {/* === VERTICAL THUMBNAIL RAIL (desktop) === */}
        <div className="hidden md:flex flex-col gap-2 w-[72px] shrink-0">
          {currentImages.slice(0, 5).map((img, idx) => (
            <button
              key={idx}
              onClick={() => { setActiveImage(img); setMobileImgIdx(idx); }}
              className={`w-[72px] h-[72px] rounded-lg border overflow-hidden bg-[#131212] flex items-center justify-center p-1.5 transition-all cursor-pointer ${
                activeImage === img
                  ? "border-primary ring-1 ring-primary shadow-lg shadow-primary/20"
                  : "border-outline-variant hover:border-outline"
              }`}
            >
              <img src={img} alt={`thumb-${idx}`} className="max-w-full max-h-full object-contain" />
            </button>
          ))}
          {currentImages.length > 5 && (
            <button
              onClick={() => { setActiveImage(currentImages[5]); setMobileImgIdx(5); }}
              className="w-[72px] h-[72px] rounded-lg border border-outline-variant overflow-hidden bg-[#131212] flex items-center justify-center relative cursor-pointer hover:border-outline transition-all"
            >
              <img src={currentImages[5]} alt="more" className="max-w-full max-h-full object-contain opacity-40" />
              <span className="absolute inset-0 flex items-center justify-center font-mono font-bold text-xs text-white">+{currentImages.length - 5}</span>
            </button>
          )}
        </div>

        {/* === MAIN IMAGE (Aumentada) === */}
        <div className="md:col-span-1 relative w-full">
          {/* Desktop main image - Removido o max-w-[480px] para deixar crescer na coluna maior */}
          <div
            className="hidden md:flex aspect-square w-full bg-[#131212] rounded-xl overflow-hidden relative items-center justify-center p-8 border border-outline-variant cursor-zoom-in group"
            onClick={() => setLightboxOpen(true)}
          >
            {product.tag && (
              <span className="absolute top-4 left-4 z-10 bg-primary text-on-primary font-mono text-[10px] font-bold px-2.5 py-1 rounded shadow-lg uppercase tracking-wider">
                {product.tag}
              </span>
            )}
            <img
              alt={product.name}
              className="max-w-full max-h-full object-contain transition-transform duration-300 group-hover:scale-105"
              src={activeImage}
            />
            <div className="absolute bottom-3 right-3 bg-black/50 rounded-lg p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <ZoomIn className="w-4 h-4 text-white" />
            </div>
          </div>

          {/* Mobile carousel */}
          <div className="md:hidden relative">
            <div className="aspect-square bg-[#131212] rounded-xl overflow-hidden relative flex items-center justify-center p-6 border border-outline-variant">
              {product.tag && (
                <span className="absolute top-4 left-4 z-10 bg-primary text-on-primary font-mono text-[10px] font-bold px-2.5 py-1 rounded shadow-lg uppercase tracking-wider">
                  {product.tag}
                </span>
              )}
              <img
                alt={product.name}
                className="max-w-full max-h-full object-contain"
                src={currentImages[mobileImgIdx] || product.image}
              />
              {currentImages.length > 1 && (
                <>
                  <button
                    onClick={() => handleMobileSwipe("prev")}
                    className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 rounded-full w-8 h-8 flex items-center justify-center text-white text-lg font-bold cursor-pointer"
                  >‹</button>
                  <button
                    onClick={() => handleMobileSwipe("next")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 rounded-full w-8 h-8 flex items-center justify-center text-white text-lg font-bold cursor-pointer"
                  >›</button>
                </>
              )}
            </div>
            {currentImages.length > 1 && (
              <div className="flex justify-center gap-1.5 mt-3">
                {currentImages.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => { setMobileImgIdx(i); setActiveImage(currentImages[i]); }}
                    className={`rounded-full transition-all cursor-pointer ${i === mobileImgIdx ? 'w-5 h-1.5 bg-primary' : 'w-1.5 h-1.5 bg-outline'}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* === INFO PANEL (Aproximado com espaçamentos otimizados) === */}
        <div className="space-y-4 lg:pl-2">
          <div className="space-y-1.5">
            <span className="font-mono text-xs text-primary font-bold tracking-widest block uppercase">{product.category}</span>
            <h1 className="font-display-lg text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-on-surface leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-2">
              <div className="flex items-center text-secondary">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 fill-secondary text-transparent ${i < Math.floor(product.rating || 4.8) ? "" : "opacity-35"}`}
                  />
                ))}
              </div>
              <span className="font-mono text-xs text-on-surface-variant">
                {product.rating?.toFixed(1) || "4.8"} ({product.reviewsCount || 42} avaliações)
              </span>
            </div>
          </div>

          {/* Price */}
          <div className="bg-surface-container-low border border-outline-variant/50 rounded-xl p-3.5 space-y-0.5">
            {product.originalPrice && (
              <div className="flex items-center gap-2">
                <span className="text-outline line-through text-sm font-mono">${product.originalPrice.toFixed(2)}</span>
                {product.discount && (
                  <span className="bg-red-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded font-mono">{product.discount}</span>
                )}
              </div>
            )}
            <span className="text-white font-mono text-2xl lg:text-3xl font-bold">R${product.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
            <p className="text-[10px] font-mono text-outline">em até 12x sem juros no cartão</p>
          </div>

          {/* Description with ver mais */}
          <div className="space-y-1.5">
            <span className="text-xs font-mono text-outline uppercase tracking-wider block">Descrição</span>
            <div className={`relative overflow-hidden transition-all duration-300 ${!descExpanded && descIsLong ? 'max-h-[70px]' : 'max-h-[800px]'}`}>
              <p className="font-body-lg text-xs lg:text-sm text-on-surface-variant leading-relaxed">
                {product.description}
              </p>
              {!descExpanded && descIsLong && (
                <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-background to-transparent" />
              )}
            </div>
            {descIsLong && (
              <button
                onClick={() => setDescExpanded(!descExpanded)}
                className="flex items-center gap-1 text-primary text-xs font-mono font-bold cursor-pointer hover:underline"
              >
                {descExpanded ? <><ChevronUp className="w-3 h-3" /> VER MENOS</> : <><ChevronDown className="w-3 h-3" /> VER MAIS</>}
              </button>
            )}
          </div>

          {/* Qty and add to cart - Cores vibrantes com efeito de Glow */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              {/* Qty */}
              <div className="flex items-center gap-1.5 bg-surface border border-outline-variant p-1.5 rounded-lg">
                <button 
                  onClick={() => setQty(Math.max(1, qty - 1))} 
                  className="px-3 py-1 hover:bg-surface-container-high rounded text-sm text-outline hover:text-on-surface cursor-pointer transition-colors"
                >-</button>
                <span className="font-mono font-bold text-sm w-8 text-center">{qty}</span>
                <button 
                  onClick={() => setQty(qty + 1)} 
                  className="px-3 py-1 hover:bg-surface-container-high rounded text-sm text-outline hover:text-on-surface cursor-pointer transition-colors"
                >+</button>
              </div>

              {/* Botão ADICIONAR - Azul Elétrico */}
              <button
                onClick={() => {
                  addToCart(product, qty);
                  triggerToast(`🛒 Adicionado: ${qty}x ${product.name}!`);
                }}
                className="flex-1 px-4 py-3 bg-blue-500 text-white border border-blue-500 font-bold text-xs rounded-lg cursor-pointer hover:bg-blue-500 hover:shadow-[0_0_15px_rgba(37,99,235,0.5)] active:scale-[0.98] transition-all duration-300 font-mono uppercase tracking-wider flex items-center justify-center gap-2 group"
              >
                <ShoppingCart className="w-4 h-4" /> ADICIONAR AO CARRINHO
              </button>
              
              {/* Favoritos */}
              <button
                onClick={() => {
                  toggleFavorite(product.id);
                  triggerToast(isFavorite ? "Removido de favoritos" : "Adicionado aos favoritos");
                }}
                className={`p-3 border rounded-lg transition-all ${isFavorite ? "border-secondary text-secondary bg-secondary/10" : "border-outline-variant text-outline hover:text-secondary hover:border-secondary"}`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? "fill-current" : ""}`} />
              </button>
            </div>

            {/* Botão COMPRAR AGORA - Rosa/Vermelho Neon */}
            <button
              onClick={() => {
                addToCart(product, qty);
                triggerToast(`🚀 Indo para o checkout: ${product.name}!`);
                setView("cart");
              }}
              className="w-full px-4 py-4 bg-red-500 text-white font-bold text-sm rounded-lg cursor-pointer hover:bg-rose-500 hover:shadow-[0_0_20px_rgba(225,29,72,0.6)] active:scale-[0.98] transition-all duration-300 font-mono uppercase tracking-wider flex items-center justify-center"
            >
              COMPRAR AGORA
            </button>
          </div>
        </div>
      </div>

       "{product.specs && Object.keys(product.specs).length > 0 && (
          <section className="mb-12">
            <div className="flex items-center gap-2 mb-4">
              <Layers className="w-4 h-4 text-primary" />
              <h2 className="font-mono text-sm font-bold text-primary uppercase tracking-wider">
                Especificações Técnicas
              </h2>
            </div>

            {/* Container com borda contínua para um look mais profissional */}
            <div className="border border-outline-variant/30 rounded-lg overflow-hidden">
              {Object.entries(product.specs).filter(([, v]) => v).map(([key, val], index, arr) => (
                <div
                  key={key}
                  className={`flex justify-between items-center px-5 py-3.5 bg-surface-container-low ${
                    index !== arr.length - 1 ? "border-b border-outline-variant/30" : ""
                  }`}
                >
                  <span className="text-outline uppercase font-mono text-[10px] tracking-wider">
                    {key}
                  </span>
                  <span className="text-on-surface font-semibold text-xs text-right">
                    {val}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}"

      {/* === Related products with carousel === */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-outline-variant pt-12">
          <span className="font-mono text-xs text-outline block mb-1 uppercase tracking-widest">Acompanhamentos recomendados</span>
          <h2 className="font-headline text-xl font-bold mb-8 uppercase text-white tracking-tight">Outros Modelos Relevantes</h2>

          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {relatedProducts.map((rel, idx) => (
              <RelatedProductCard key={rel.id} product={rel} idx={idx} onSelect={selectProduct} />
            ))}
          </div>
        </section>
      )}

    </div>
  );
};
