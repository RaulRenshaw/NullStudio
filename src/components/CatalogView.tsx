import React, { useState, useMemo, useRef, useEffect } from "react";
import { useApp } from "../context";
import { Star, SlidersHorizontal, ShoppingCart, Tag, RotateCcw, X, Grid, List } from "lucide-react";

export const CatalogView: React.FC = () => {
  const {
    products,
    categories,
    cart,
    addToCart,
    selectProduct,
    categoryFilter,
    setCategoryFilter,
    searchQuery,
    setSearchQuery,
    priceRange,
    setPriceRange,
    manufacturers,
    toggleManufacturer,
    resetFilters,
    activeFilterCount
  } = useApp();

  const [sortOption, setSortOption] = useState("Featured");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Fabricantes no catálogo de tecnologia
  const availableManufacturers = ["AeroSystems", "Titan Labs", "Vertex Core", "Sonic Acoustic", "LogiTech"];

  // Filtra os produtos com base na busca, categoria selecionada, faixa de preço e fabricante
  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      // 1. Filtro por Busca Secundária
      if (searchQuery.trim() !== "") {
        const query = searchQuery.toLowerCase();
        const matchesName = product.name.toLowerCase().includes(query);
        const matchesDesc = product.description.toLowerCase().includes(query);
        const matchesCategory = product.category.toLowerCase().includes(query);
        const matchesTag = product.tag?.toLowerCase().includes(query) || false;
        if (!matchesName && !matchesDesc && !matchesCategory && !matchesTag) {
          return false;
        }
      }

      // 2. Filtro de Categorias Dinâmicas
      if (categoryFilter && product.category !== categoryFilter) {
        return false;
      }

      // 3. Slider de Faixa de Preço
      if (product.price > priceRange) {
        return false;
      }

      // 4. Checkbox de Fabricantes
      if (manufacturers.length > 0) {
        const matched = manufacturers.some(m => {
          const mLower = m.toLowerCase();
          if (mLower === "berosystems" || mLower === "aerosystems") {
            return product.name.toLowerCase().includes("aero") || product.name.toLowerCase().includes("zenith");
          }
          if (mLower === "titan labs") {
            return product.name.toLowerCase().includes("titan") || product.name.toLowerCase().includes("phantom");
          }
          if (mLower === "vertex core") {
            return product.name.toLowerCase().includes("vertex") || product.name.toLowerCase().includes("quantum");
          }
          if (mLower === "sonic acoustic") {
            return product.name.toLowerCase().includes("sonic") || product.name.toLowerCase().includes("master");
          }
          if (mLower === "logitech") {
            return product.name.toLowerCase().includes("logi") || product.name.toLowerCase().includes("glide") || product.name.toLowerCase().includes("core");
          }
          return true;
        });
        if (!matched) return false;
      }

      return true;
    });
  }, [products, searchQuery, categoryFilter, priceRange, manufacturers]);

  // Ordenação de produtos
  const sortedProducts = useMemo(() => {
    const list = [...filteredProducts];
    if (sortOption === "Price_Asc") {
      return list.sort((a, b) => a.price - b.price);
    }
    if (sortOption === "Price_Desc") {
      return list.sort((a, b) => b.price - a.price);
    }
    if (sortOption === "Ratings") {
      return list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }
    return list; // Destaque por padrão
  }, [filteredProducts, sortOption]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [hoverImageMap, setHoverImageMap] = useState<Record<string, number>>({});
  const hoverTimerRef = React.useRef<Record<string, ReturnType<typeof setInterval>>>({});

  const startImageCycle = (productId: string, images: string[]) => {
    if (images.length <= 1) return;
    let idx = 0;
    hoverTimerRef.current[productId] = setInterval(() => {
      idx = (idx + 1) % images.length;
      setHoverImageMap(prev => ({ ...prev, [productId]: idx }));
    }, 700);
  };

  const stopImageCycle = (productId: string) => {
    if (hoverTimerRef.current[productId]) {
      clearInterval(hoverTimerRef.current[productId]);
      delete hoverTimerRef.current[productId];
    }
    setHoverImageMap(prev => ({ ...prev, [productId]: 0 }));
  };

  const handleCardTapImage = (e: React.MouseEvent, productId: string, allImages: string[]) => {
    if (allImages.length <= 1) return;
    e.stopPropagation();
    setHoverImageMap(prev => {
      const cur = prev[productId] || 0;
      return { ...prev, [productId]: (cur + 1) % allImages.length };
    });
  };
  const triggerAddedToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  return (
    <div className="bg-background text-on-surface select-none py-10 max-w-7xl mx-auto px-4 md:px-8 leading-relaxed">
      
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-surface border border-primary px-5 py-3 rounded-lg shadow-2xl flex items-center gap-2 animate-slide-in font-mono text-xs">
          <span className="h-2 w-2 bg-primary rounded-full animate-ping"></span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Cabeçalho do Catálogo */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display-lg text-2xl sm:text-3xl font-extrabold tracking-tight">CATÁLOGO DE HARDWARE</h1>
          <p className="font-body-md text-sm text-on-surface-variant">
            Exibindo {sortedProducts.length} itens premium {categoryFilter ? `na categoria ${categoryFilter}` : ""}
          </p>
        </div>
        
        {/* Filtros e Modos de Exibição */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex border border-outline-variant rounded-lg p-0.5 bg-surface-container-low mr-2">
            <button 
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded cursor-pointer ${viewMode === "grid" ? "bg-primary text-on-primary" : "text-outline hover:text-on-surface"}`}
              title="Formato em Grade"
            >
              <Grid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode("list")}
              className={`p-1.5 rounded cursor-pointer ${viewMode === "list" ? "bg-primary text-on-primary" : "text-outline hover:text-on-surface"}`}
              title="Formato em Lista"
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <label className="text-xs uppercase font-mono text-outline">Ordenar Por:</label>
          <select 
            value={sortOption}
            onChange={(e) => setSortOption(e.target.value)}
            className="bg-surface-container border border-outline-variant text-[13px] text-on-surface px-3 py-1.5 rounded-lg focus:outline-none focus:border-primary font-mono cursor-pointer"
          >
            <option value="Featured">Blueprints em Destaque</option>
            <option value="Price_Asc">Preço: Menor para Maior</option>
            <option value="Price_Desc">Preço: Maior para Menor</option>
            <option value="Ratings">Melhores Avaliações</option>
          </select>
        </div>
      </div>

      {/* Horizontal Category Scroller for Mobile & Tablet */}
      <div className="lg:hidden mb-6 -mx-4 px-4 overflow-x-auto scrollbar-none flex items-center gap-2 pb-2">
        <button 
          onClick={() => setCategoryFilter(null)}
          className={`shrink-0 px-4 py-2 rounded-full text-xs font-mono font-bold uppercase transition-all border ${
            categoryFilter === null 
              ? "bg-primary text-on-primary border-primary shadow-lg shadow-primary/20" 
              : "bg-surface-container border-outline-variant/60 text-on-surface-variant hover:text-white"
          }`}
        >
          Todas
        </button>
        {categories.map(cat => (
          <button 
            key={cat.id}
            onClick={() => setCategoryFilter(cat.name)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-mono font-bold uppercase transition-all border ${
              categoryFilter === cat.name 
                ? "bg-primary text-on-primary border-primary shadow-lg shadow-primary/20" 
                : "bg-surface-container border-outline-variant/60 text-on-surface-variant hover:text-white"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Mobile Filter & Sort Bar */}
      <div className="sticky top-[64px] z-30 lg:hidden flex items-center justify-between gap-3 mb-6 bg-surface-container-low/95 backdrop-blur-md p-3 rounded-xl border border-outline-variant/60 shadow-xl">
        <button
          onClick={() => setMobileFiltersOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-surface-container-high border border-outline-variant/50 rounded-lg text-xs font-mono font-bold text-white cursor-pointer hover:bg-surface-container-highest transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
          FILTROS {activeFilterCount > 0 && `(${activeFilterCount})`}
        </button>

        <select 
          value={sortOption}
          onChange={(e) => setSortOption(e.target.value)}
          className="bg-surface-container-high border border-outline-variant text-xs text-on-surface px-3 py-2.5 rounded-lg focus:outline-none focus:border-primary font-mono cursor-pointer"
        >
          <option value="Featured">Destaques</option>
          <option value="Price_Asc">Menor Preço</option>
          <option value="Price_Desc">Maior Preço</option>
          <option value="Ratings">Avaliações</option>
        </select>
      </div>

      {/* Mobile Filter Sheet/Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-[110] lg:hidden flex flex-col justify-end">
          {/* Backdrop click to close */}
          <div 
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 bg-black/85 backdrop-blur-xs"
          />
          {/* Sheet */}
          <div className="relative bg-[#1e1e1e] border-t border-outline-variant rounded-t-2xl p-6 space-y-6 max-h-[80vh] overflow-y-auto z-20">
            <div className="flex justify-between items-center border-b border-outline-variant/50 pb-3">
              <span className="font-mono text-xs font-bold uppercase text-white flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-primary" /> Filtros Avançados
              </span>
              <div className="flex items-center gap-3">
                {activeFilterCount > 0 && (
                  <button 
                    onClick={resetFilters} 
                    className="text-[10px] font-mono text-error font-bold flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Limpar
                  </button>
                )}
                <button 
                  onClick={() => setMobileFiltersOpen(false)}
                  className="p-1 hover:bg-[#2e2e2e] rounded-full text-outline hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Price Filter */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-xs font-mono text-outline uppercase tracking-wider block">PREÇO MÁXIMO</label>
                <span className="font-mono text-xs font-bold text-primary">${priceRange.toFixed(2).replace('.', ',')}</span>
              </div>
              <input 
                type="range" 
                min="50" 
                max="5000" 
                step="50"
                value={priceRange} 
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="w-full accent-primary bg-background border border-outline-variant rounded-lg h-2 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-outline">
                <span>$50.00</span>
                <span>$5,000.00</span>
              </div>
            </div>

            {/* Manufacturers Checkboxes */}
            <div className="space-y-3">
              <label className="text-xs font-mono text-outline uppercase tracking-wider block">FABRICANTES</label>
              <div className="grid grid-cols-2 gap-3 pb-2">
                {availableManufacturers.map((m, idx) => (
                  <label key={idx} className="flex items-center gap-2.5 text-xs text-on-surface hover:text-white cursor-pointer select-none py-1.5">
                    <input 
                      type="checkbox" 
                      checked={manufacturers.includes(m)}
                      onChange={() => toggleManufacturer(m)}
                      className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary focus:ring-offset-0 bg-background cursor-pointer"
                    />
                    <span className="font-medium font-sans">{m}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Action button */}
            <button
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full py-3 bg-primary text-on-primary font-mono text-xs font-bold rounded-xl uppercase tracking-wider text-center"
            >
              Aplicar Filtros ({sortedProducts.length} itens)
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Painel Lateral de Filtros */}
        <div className="hidden lg:block space-y-6">
          <div className="bg-surface-container-low border border-outline-variant p-6 rounded-lg space-y-6">
            <div className="flex items-center justify-between border-b border-outline-variant/50 pb-3">
              <span className="font-mono text-xs font-bold uppercase text-white flex items-center gap-1.5">
                <SlidersHorizontal className="w-4 h-4 text-primary" /> FILTROS ATIVOS
              </span>
              {activeFilterCount > 0 && (
                <button 
                  onClick={resetFilters} 
                  className="text-[10px] font-mono text-error font-bold flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> LIMPAR ({activeFilterCount})
                </button>
              )}
            </div>

            {/* Categorias Dinâmicas */}
            <div className="space-y-2">
              <label className="text-xs font-mono text-outline uppercase tracking-wider block">CATEGORIAS</label>
              <div className="flex flex-col gap-1.5">
                <button 
                  onClick={() => setCategoryFilter(null)}
                  className={`text-left py-1.5 px-3 rounded text-xs font-medium font-sans flex justify-between items-center transition-all ${
                    categoryFilter === null 
                      ? "bg-primary/20 text-primary border border-primary/25" 
                      : "text-on-surface hover:bg-surface-container-high hover:text-white border border-transparent"
                  }`}
                >
                  <span>Todas</span>
                  <span className="text-[10px] bg-background border border-outline-variant rounded px-1 text-outline">{products.length}</span>
                </button>
                {categories.map(cat => {
                  const pCount = products.filter(p => p.category === cat.name).length;
                  return (
                    <button 
                      key={cat.id}
                      onClick={() => setCategoryFilter(cat.name)}
                      className={`text-left py-1.5 px-3 rounded text-xs font-medium font-sans flex justify-between items-center transition-all ${
                        categoryFilter === cat.name 
                          ? "bg-primary/20 text-primary border border-primary/25" 
                          : "text-on-surface hover:bg-surface-container-high hover:text-white border border-transparent"
                      }`}
                    >
                      <span>{cat.name}</span>
                      <span className="text-[10px] bg-background border border-outline-variant rounded px-1 text-outline">{pCount}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Slider de Faixa de Preço */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-xs font-mono text-outline uppercase tracking-wider block">PREÇO MÁXIMO</label>
                <span className="font-mono text-xs font-bold text-primary">${priceRange.toFixed(2).replace('.', ',')}</span>
              </div>
              <input 
                type="range" 
                min="50" 
                max="5000" 
                step="50"
                value={priceRange} 
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="w-full accent-primary bg-background border border-outline-variant rounded-lg h-2 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-outline">
                <span>R$50,00</span>
                <span>R$5.000,00</span>
              </div>
            </div>

            {/* Checkbox de Fabricantes de Hardware */}
            <div className="space-y-3">
              <label className="text-xs font-mono text-outline uppercase tracking-wider block">FABRICANTES</label>
              <div className="space-y-2">
                {availableManufacturers.map((m, idx) => (
                  <label key={idx} className="flex items-center gap-2.5 text-xs text-on-surface hover:text-white cursor-pointer select-none">
                    <input 
                      type="checkbox" 
                      checked={manufacturers.includes(m)}
                      onChange={() => toggleManufacturer(m)}
                      className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary focus:ring-offset-0 bg-background cursor-pointer"
                    />
                    <span className="font-medium font-sans">{m}</span>
                  </label>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Grade/Lista de Produtos resultante */}
        <div className="lg:col-span-3">
          {sortedProducts.length === 0 ? (
            <div className="bg-surface-container border border-outline-variant rounded-lg p-16 text-center space-y-4">
              <X className="w-12 h-12 text-outline mx-auto stroke-1" />
              <h2 className="text-xl font-bold">Nenhum hardware encontrado</h2>
              <p className="font-body-md text-xs sm:text-sm text-on-surface-variant max-w-sm mx-auto">
                Não localizamos dispositivos com as especificações ou busca indicadas. Tente ajustar os filtros dinâmicos de hardware.
              </p>
              <button 
                onClick={resetFilters} 
                className="px-5 py-2.5 bg-primary text-on-primary text-xs font-mono font-bold rounded-lg hover:opacity-90 transition-all cursor-pointer"
              >
                LIMPAR FILTROS
              </button>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {sortedProducts.map(product => {
                const allImages = [product.image, ...(product.gallery || [])].filter(Boolean);
                const activeIdx = hoverImageMap[product.id] || 0;
                return (
                <div 
                  key={product.id}
                  onClick={() => selectProduct(product)}
                  onMouseEnter={() => startImageCycle(product.id, allImages)}
                  onMouseLeave={() => stopImageCycle(product.id)}
                  className="group relative flex flex-col justify-between bg-surface-container border border-outline-variant/60 rounded-[var(--radius-xl)] overflow-hidden transition-all hover:border-outline hover:shadow-[0_8px_24px_rgba(0,0,0,0.5)] cursor-pointer"
                >
                  <div>
                    {/* Imagem do Produto */}
                    <div 
                      className="aspect-square overflow-hidden relative"
                      onClick={(e) => handleCardTapImage(e, product.id, allImages)}
                    >
                      <img 
                        alt={product.name} 
                        className="w-full h-full object-cover transition-all duration-300" 
                        src={allImages[activeIdx] || product.image} 
                      />
                      {product.discount && (
                        <span className="absolute left-3 top-3 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">
                          {product.discount}
                        </span>
                      )}
                      {allImages.length > 1 && (
                        <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
                          {allImages.map((_, i) => (
                            <span key={i} className={`w-1 h-1 rounded-full transition-all ${i === activeIdx ? 'bg-primary w-3' : 'bg-white/30'}`} />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-1 px-3 pt-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold text-primary uppercase tracking-wider">
                          {product.category}
                        </span>
                        {product.rating && (
                          <span className="text-[9px] bg-primary/10 text-primary border border-primary/20 rounded font-mono font-bold px-1 py-0.5 select-none flex items-center gap-0.5"><Star className="w-2.5 h-2.5 fill-current" /> {product.rating}</span>
                        )}
                      </div>
                      <h3 className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors leading-tight line-clamp-2 min-h-[2.5rem]">
                        {product.name}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center justify-between px-3 pb-3 pt-2 mt-1 border-t border-outline-variant/20">
                    <div className="font-mono">
                      {product.originalPrice && (
                        <span className="text-[10px] text-outline line-through block">${product.originalPrice.toFixed(2).replace('.', ',')}</span>
                      )}
                      <span className="font-bold text-base text-white">${product.price.toFixed(2).replace('.', ',')}</span>
                    </div>

                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product, 1);
                        triggerAddedToast(`🛒 ${product.name} adicionado ao carrinho!`);
                      }}
                      className="flex items-center gap-1.5 px-3 py-2 bg-primary text-on-primary rounded-xl cursor-pointer hover:bg-opacity-90 active:scale-95 transition-all text-[11px] font-bold font-mono"
                      title="Adicionar ao carrinho"
                    >
                      <ShoppingCart className="w-3.5 h-3.5" /> ADD
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {sortedProducts.map(product => (
                <div 
                  key={product.id}
                  onClick={() => selectProduct(product)}
                  className="group bg-surface-container border border-outline-variant/60 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-all hover:border-outline cursor-pointer"
                >
                  <div className="flex gap-4 items-center">
                    <div className="w-20 h-20 bg-surface-low rounded-lg p-2 overflow-hidden shrink-0 flex items-center justify-center relative">
                      <img 
                        alt={product.name} 
                        className="max-w-full max-h-full object-contain shrink-0" 
                        src={product.image} 
                      />
                      {product.discount && (
                        <span className="absolute left-1 top-1 bg-red-600 text-white text-[8px] font-bold px-1 rounded font-mono">
                          {product.discount}
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold text-primary uppercase">{product.category}</span>
                        {product.rating && (
                          <span className="text-[9px] bg-primary/10 text-primary rounded font-mono font-bold px-1 select-none flex items-center gap-0.5"><Star className="w-2.5 h-2.5 fill-current" /> {product.rating}</span>
                        )}
                      </div>
                      <h3 className="font-bold text-sm text-on-surface group-hover:text-primary transition-colors leading-tight">{product.name}</h3>
                      <p className="text-xs text-on-surface-variant font-mono line-clamp-1">{product.subtitle || product.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-outline-variant/30">
                    <div className="text-right font-mono">
                      {product.originalPrice && (
                        <span className="text-[10px] text-outline line-through block">${product.originalPrice.toFixed(2).replace('.', ',')}</span>
                      )}
                      <span className="font-bold text-base text-white">${product.price.toFixed(2).replace('.', ',')}</span>
                    </div>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product, 1);
                        triggerAddedToast(`🛒 ${product.name} adicionado ao carrinho!`);
                      }}
                      className="px-4 py-2 bg-white hover:bg-white/90 text-black text-xs font-bold font-mono rounded-lg transition-all"
                    >
                      Adicionar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
