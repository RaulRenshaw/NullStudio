import React, { useState, useEffect } from "react";
import { useApp } from "../context";
import { Star, ShoppingCart, ShieldCheck, Heart, ArrowLeft, Layers, Sparkles } from "lucide-react";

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

  // Encontra o produto em tempo real na lista dinâmica do context
  const currentId = selectedProduct?.id;
  const product = products.find(p => p.id === currentId) || selectedProduct || products[0];

  // Carousel de imagens na galeria
  const [activeImage, setActiveImage] = useState(product?.image || "");
  const [qty, setQty] = useState(1);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Sincroniza activeImage quando o produto selecionado mudar
  useEffect(() => {
    if (product) {
      setActiveImage(product.image);
      setQty(1);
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

  // Produtos relacionados da mesma categoria na lista dinâmica
  const relatedProducts = products.filter(p => 
    p.category === product.category && p.id !== product.id
  ).slice(0, 4);

  return (
    <div className="bg-background text-on-surface select-none py-10 max-w-7xl mx-auto px-4 md:px-8 leading-relaxed">
      
      {/* Toast alert */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-surface border border-primary text-primary px-5 py-3 rounded-lg shadow-xl flex items-center gap-2 animate-slide-in font-mono text-sm">
          <ShieldCheck className="w-5 h-5 text-primary" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Navegação breadcrumb */}
      <div className="flex items-center gap-2 mb-8">
        <button 
          onClick={() => setView("catalog")}
          className="p-1 px-3 hover:bg-surface-container-high rounded-lg text-outline hover:text-primary border border-outline-variant font-mono text-xs flex items-center gap-1 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> VOLTAR AO CATÁLOGO
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start mb-16">
        
        {/* Coluna da Galeria de Fotos */}
        <div className="space-y-4">
          <div className="aspect-square bg-surface-container border border-outline-variant rounded-xl overflow-hidden relative flex items-center justify-center p-6 bg-[#131212]">
            {product.tag && (
              <span className="absolute top-4 left-4 z-10 bg-primary text-on-primary font-mono text-[10px] font-bold px-2.5 py-1 rounded shadow-lg uppercase tracking-wider">
                {product.tag}
              </span>
            )}
            <img 
              alt={product.name} 
              className="max-w-full max-h-full object-contain" 
              src={activeImage}
            />
          </div>

          {/* Carousel se houver galeria estendida */}
          {product.gallery && product.gallery.length > 0 && (
            <div className="grid grid-cols-5 gap-3.5">
              {product.gallery.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(img)}
                  className={`aspect-square w-full rounded-lg overflow-hidden border bg-surface-container transition-all cursor-pointer p-1 bg-[#131212] ${
                    activeImage === img ? "border-primary ring-1 ring-primary" : "border-outline-variant hover:border-outline"
                  }`}
                >
                  <img src={img} alt={`Gallery ${idx}`} className="w-full h-full object-contain" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Coluna do Painel Informativo */}
        <div className="space-y-6">
          <div className="space-y-2">
            <span className="font-mono text-xs text-primary font-bold tracking-widest block uppercase">Divisão do ecossistema: {product.category}</span>
            <h1 className="font-display-lg text-2xl sm:text-4xl font-extrabold tracking-tight text-on-surface leading-tight">
              {product.name}
            </h1>
            
            {/* Avaliação */}
            <div className="flex items-center gap-2">
              <div className="flex items-center text-secondary">
                {[...Array(5)].map((_, i) => (
                  <Star 
                    key={i} 
                    className={`w-4 h-4 fill-secondary text-transparent ${
                      i < Math.floor(product.rating || 4.8) ? "" : "opacity-35"
                    }`} 
                  />
                ))}
              </div>
              <span className="font-mono text-xs text-on-surface-variant">
                {product.rating?.toFixed(1) || "4.8"} ({product.reviewsCount || 42} Engenheiros especialistas)
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-xs text-outline font-mono uppercase">AVALIAÇÃO DE ESPECIFICAÇÃO</span>
            <div className="flex items-center gap-3">
              <span className="text-white font-mono text-3xl font-bold">${product.price.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
              {product.originalPrice && (
                <span className="text-outline line-through text-lg font-mono">${product.originalPrice.toFixed(2)}</span>
              )}
            </div>
          </div>

          <p className="font-body-lg text-sm text-on-surface-variant leading-relaxed">
            {product.description}
          </p>

          <div className="border-t border-outline-variant my-6"></div>

          {/* Quantidade e Adição ao carrinho */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 bg-surface border border-outline-variant p-2 rounded-lg">
              <button 
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="px-2.5 py-1 hover:bg-surface-container-high rounded text-sm text-outline hover:text-on-surface cursor-pointer"
              >
                -
              </button>
              <span className="font-mono font-bold text-sm w-8 text-center">{qty}</span>
              <button 
                onClick={() => setQty(qty + 1)}
                className="px-2.5 py-1 hover:bg-surface-container-high rounded text-sm text-outline hover:text-on-surface cursor-pointer"
              >
                +
              </button>
            </div>

            <button 
              onClick={() => {
                addToCart(product, qty);
                triggerToast(`🛒 Adicionado com sucesso: ${qty}x ${product.name} ao seu carrinho!`);
              }}
              className="px-8 py-3.5 bg-primary text-on-primary border border-transparent font-bold text-xs rounded-lg cursor-pointer hover:bg-opacity-95 active:scale-95 transition-all font-mono uppercase tracking-wider flex items-center gap-2"
            >
              <ShoppingCart className="w-4 h-4" /> ADICIONAR AO TOTAL
            </button>

            <button 
              onClick={() => {
                toggleFavorite(product.id);
                triggerToast(isFavorite ? "Removido de favoritos" : "Adicionado aos favoritos");
              }}
              className={`p-3 border rounded-lg transition-all cursor-pointer ${
                isFavorite 
                  ? "border-secondary text-secondary bg-secondary/10" 
                  : "border-outline-variant text-outline hover:text-secondary"
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? "fill-current" : ""}`} />
            </button>
          </div>

          {/* Ficha técnica de especificidades */}
          {product.specs && Object.keys(product.specs).length > 0 && (
            <div className="space-y-3 bg-surface-container-low border border-outline-variant/60 p-5 rounded-lg mt-6">
              <span className="font-mono text-xs text-primary font-bold tracking-wider block flex items-center gap-1 uppercase">
                <Layers className="w-3.5 h-3.5" /> Ficha de Arquitetura Técnica
              </span>
              <div className="grid grid-cols-2 gap-x-6 gap-y-3 pt-2 text-xs">
                {Object.entries(product.specs).map(([key, val]) => (
                  val ? (
                    <div key={key} className="flex justify-between border-b border-outline-variant/30 pb-2">
                      <span className="text-outline uppercase font-mono text-[10px]">{key}</span>
                      <span className="text-on-surface font-semibold text-right">{val}</span>
                    </div>
                  ) : null
                ))}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Trilho de relacionados */}
      {relatedProducts.length > 0 && (
        <section className="border-t border-outline-variant pt-16 mt-16">
          <span className="font-mono text-xs text-outline block mb-1 uppercase tracking-widest">Acompanhamentos recomendados</span>
          <h2 className="font-headline text-xl font-bold mb-8 uppercase text-white tracking-tight">Outros Modelos Relevantes</h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {relatedProducts.map(rel => (
              <div 
                key={rel.id}
                onClick={() => selectProduct(rel)}
                className="bg-surface border border-outline-variant/60 rounded-xl p-4 cursor-pointer group hover:border-primary transition-all flex flex-col justify-between"
              >
                <div className="aspect-square bg-surface-container p-4 rounded-lg overflow-hidden mb-3 relative flex items-center justify-center bg-[#131212]">
                  <img src={rel.image} alt={rel.name} className="max-w-full max-h-full object-contain group-hover:scale-103 transition-transform duration-300" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors truncate">{rel.name}</h4>
                  <p className="text-xs text-primary font-mono font-bold">${rel.price.toFixed(2)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
};
