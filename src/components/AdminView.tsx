import React, { useState } from "react";
import { useApp } from "../context";
import { Product, Category } from "../types";
import { Plus, Edit2, Trash2, ArrowLeft, Settings, Database, FolderPlus, Package, CheckCircle2, AlertTriangle, PlusCircle, Trash, Upload, ShoppingBag, Sparkles } from "lucide-react";
import { supabase, supabaseDb, isSupabaseConfigured } from "../lib/supabase";

export const AdminView: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    categories,
    addCategory,
    updateCategory,
    deleteCategory,
    orders,
    updateOrderStatus,
    heroProductsIds,
    setHeroProductsIds,
    setView,
    isSupabaseConnected
  } = useApp();

  const [activeTab, setActiveTab] = useState<"products" | "categories" | "orders" | "carousel" | "settings">("products");
  const [supportEmail, setSupportEmail] = React.useState("");
  const [supportEmailInput, setSupportEmailInput] = React.useState("");
  const [settingsMsg, setSettingsMsg] = React.useState<{type:"success"|"error";text:string}|null>(null);
  const [loadingEmail, setLoadingEmail] = React.useState(false);

  // Load support email on mount
  React.useEffect(() => {
    (async () => {
      const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null as any } };
      const accessToken = data?.session?.access_token;
      fetch("/api/send-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "get-support-email", accessToken }) })
        .then(r => r.json()).then(d => { if (d.supportEmail) { setSupportEmail(d.supportEmail); setSupportEmailInput(d.supportEmail); } }).catch(() => {});
    })();
  }, []);

  const handleSaveSupportEmail = async () => {
    if (!supportEmailInput.trim() || !supportEmailInput.includes("@")) { setSettingsMsg({ type: "error", text: "Insira um email valido." }); return; }
    setLoadingEmail(true); setSettingsMsg(null);
    try {
      const { data: sessionData } = supabase ? await supabase.auth.getSession() : { data: { session: null as any } };
      const accessToken = sessionData?.session?.access_token;
      const res = await fetch("/api/send-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "set-support-email", email: supportEmailInput.trim(), accessToken }) });
      const responseData = await res.json();
      if (!res.ok) throw new Error(responseData.error || "Falha.");
      setSupportEmail(responseData.supportEmail);
      setSettingsMsg({ type: "success", text: "Email atualizado: " + responseData.supportEmail });
    } catch (err: any) { setSettingsMsg({ type: "error", text: err.message || "Erro." }); }
    finally { setLoadingEmail(false); }
  };

  // Hero Carousel State
  const [slide1, setSlide1] = useState(heroProductsIds[0] || "");
  const [slide2, setSlide2] = useState(heroProductsIds[1] || "");
  const [slide3, setSlide3] = useState(heroProductsIds[2] || "");

  // Edit Forms state
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);

  // Form Fields - Products
  const [prodName, setProdName] = useState("");
  const [prodPrice, setProdPrice] = useState(0);
  const [prodStock, setProdStock] = useState(0);
  const [prodOrigPrice, setProdOrigPrice] = useState(0);
  const [prodCategory, setProdCategory] = useState("");
  const [prodTag, setProdTag] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodImage, setProdImage] = useState("");
  const [uploading, setUploading] = useState(false);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // 1. If Supabase is active, execute upload wrapped inside a 6-second safety timeout gate
      if (isSupabaseConfigured) {
        const uploadPromise = supabaseDb.uploadProductImage(file);
        const timeoutPromise = new Promise<null>((_, reject) => 
          setTimeout(() => reject(new Error("Timeout")), 6000)
        );

        const publicUrl = await Promise.race([uploadPromise, timeoutPromise])
          .catch((err) => {
            console.warn("Supabase upload timed out or failed:", err);
            return null;
          });

        if (publicUrl) {
          setProdImage(publicUrl);
          triggerAlert("Imagem enviada com sucesso para o Supabase Storage!");
          setUploading(false);
          return;
        }
      }

      // 2. Local Base64 FileReader fallback - instantaneous & 100% reliable
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          setProdImage(reader.result);
          triggerAlert("Imagem carregada localmente com sucesso! (Modo sandbox)");
        } else {
          triggerAlert("Falha ao analisar arquivo da imagem.", "error");
        }
        setUploading(false);
      };
      reader.onerror = () => {
        triggerAlert("Erro de leitura do arquivo local.", "error");
        setUploading(false);
      };
      reader.readAsDataURL(file);

    } catch (err) {
      console.error("Image upload exception route:", err);
      // Ensure uploading keeps reset
      setUploading(false);
      triggerAlert("Falha no envio. Insira uma URL manual na especificação.", "error");
    }
  };

  // Dynamic Specifications State
  const [specPairs, setSpecPairs] = useState<{ id: string; name: string; value: string }[]>([]);

  // Form Fields - Categories
  const [catName, setCatName] = useState("");

  // Notifications
  const [alertMsg, setAlertMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  
  const triggerAlert = (text: string, type: "success" | "error" = "success") => {
    setAlertMsg({ text, type });
    setTimeout(() => setAlertMsg(null), 3500);
  };

  const handleOpenProductForm = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setProdName(product.name);
      setProdPrice(product.price);
      setProdStock(Math.max(0, Math.floor(Number(product.stock) || 0)));
      setProdOrigPrice(product.originalPrice || 0);
      setProdCategory(product.category);
      setProdTag(product.tag || "");
      setProdDesc(product.description);
      setProdImage(product.image);
      
      // Parse current specs into array list
      if (product.specs && typeof product.specs === "object") {
        const parsed = Object.entries(product.specs).map(([key, value]) => ({
          id: "spec-" + Math.random().toString(36).substr(2, 9),
          name: key,
          value: String(value)
        }));
        setSpecPairs(parsed);
      } else {
        setSpecPairs([]);
      }
    } else {
      setEditingProduct(null);
      setProdName("");
      setProdPrice(0);
      setProdStock(0);
      setProdOrigPrice(0);
      setProdCategory(categories[0]?.name || "Computadores");
      setProdTag("NOVO");
      setProdDesc("");
      setProdImage("https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=1470&auto=format&fit=crop");
      
      // Default specs for custom hardware guidance
      setSpecPairs([
        { id: "1", name: "Garantia", value: "2 Anos Oficial" },
        { id: "2", name: "Disponibilidade", value: "Pronta Entrega" }
      ]);
      setIsAddingProduct(true);
    }
  };

  const handleAddSpecification = () => {
    setSpecPairs(prev => [
      ...prev,
      { id: "spec-" + Math.random().toString(36).substr(2, 9), name: "", value: "" }
    ]);
  };

  const handleRemoveSpecification = (id: string) => {
    setSpecPairs(prev => prev.filter(spec => spec.id !== id));
  };

  const handleUpdateSpecName = (id: string, newName: string) => {
    setSpecPairs(prev => prev.map(s => s.id === id ? { ...s, name: newName } : s));
  };

  const handleUpdateSpecValue = (id: string, newVal: string) => {
    setSpecPairs(prev => prev.map(s => s.id === id ? { ...s, value: newVal } : s));
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName || !prodPrice || !prodCategory || !prodDesc || !prodImage) {
      triggerAlert("Por favor, preencha todos os campos obrigatórios.", "error");
      return;
    }

    // Convert specs array list to object dictionary
    const finalSpecs: Record<string, string> = {};
    specPairs.forEach(spec => {
      if (spec.name.trim()) {
        finalSpecs[spec.name.trim()] = spec.value.trim();
      }
    });

    const payload = {
      name: prodName,
      price: Number(prodPrice),
      stock: Math.max(0, Math.floor(Number(prodStock) || 0)),
      originalPrice: prodOrigPrice > 0 ? Number(prodOrigPrice) : undefined,
      discount: prodOrigPrice > prodPrice ? `-${Math.round((1 - (prodPrice / prodOrigPrice)) * 100)}%` : undefined,
      category: prodCategory,
      tag: prodTag || undefined,
      description: prodDesc,
      image: prodImage,
      specs: finalSpecs
    };

    if (editingProduct) {
      updateProduct({ ...payload, id: editingProduct.id });
      triggerAlert(`Produto "${prodName}" atualizado com sucesso!`);
      setEditingProduct(null);
    } else {
      addProduct(payload);
      triggerAlert(`Produto "${prodName}" adicionado com sucesso!`);
      setIsAddingProduct(false);
    }
  };

  const handleDeleteProductClick = (id: string, name: string) => {
    if (confirm(`Tem certeza que deseja excluir o produto "${name}"?`)) {
      deleteProduct(id);
      triggerAlert(`Produto "${name}" excluído.`);
    }
  };

  // Categories CRUD
  const handleOpenCategoryForm = (category?: Category) => {
    if (category) {
      setEditingCategory(category);
      setCatName(category.name);
    } else {
      setEditingCategory(null);
      setCatName("");
      setIsAddingCategory(true);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) {
      triggerAlert("O nome da categoria é obrigatório.", "error");
      return;
    }

    const modeSuf = isSupabaseConnected 
      ? "Sincronizado na nuvem do Supabase!" 
      : "Salvo localmente (Modo Sandbox Offline).";

    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, catName.trim());
        triggerAlert(`Categoria atualizada para "${catName.trim()}"! ${modeSuf}`);
        setEditingCategory(null);
      } else {
        await addCategory(catName.trim());
        triggerAlert(`Categoria "${catName.trim()}" adicionada! ${modeSuf}`);
        setIsAddingCategory(false);
      }
    } catch (err) {
      console.error("Error saving category:", err);
      triggerAlert("Erro ao salvar categoria.", "error");
    }
    setCatName("");
  };

  const handleDeleteCategoryClick = (id: string, name: string) => {
    if (confirm(`Excluir a categoria "${name}" pode afetar a exibição de produtos associados. Prosseguir?`)) {
      deleteCategory(id);
      triggerAlert(`Categoria "${name}" removida.`);
    }
  };

  return (
    <div className="bg-background text-on-surface py-8 max-w-7xl mx-auto px-4 md:px-8 min-h-[75vh]">
      
      {/* Alert toast notifications */}
      {alertMsg && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-lg shadow-xl flex items-center gap-3 border font-mono text-xs max-w-sm animate-slide-in ${
          alertMsg.type === "success" 
            ? "bg-surface border-primary/40 text-primary" 
            : "bg-surface border-error/40 text-error"
        }`}>
          {alertMsg.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0 animate-bounce" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-error shrink-0 animate-pulse" />
          )}
          <span>{alertMsg.text}</span>
        </div>
      )}

      {/* Header controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setView("home")}
              className="p-1 px-3 hover:bg-surface-container-high rounded-lg text-outline hover:text-primary border border-outline-variant font-mono text-xs flex items-center gap-1 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> VOLTAR AO ECOSSISTEMA
            </button>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight pt-2 uppercase">PAINEL ADMINISTRATIVO</h1>
          <p className="font-body text-xs sm:text-sm text-on-surface-variant font-mono">
            Gerenciamento geral da plataforma • Catálogo e categorizações de alta performance.
          </p>
        </div>

        {/* Action button trigger for currently active tab */}
        <div>
          {activeTab === "products" && !editingProduct && !isAddingProduct && (
            <button 
              onClick={() => handleOpenProductForm()}
              className="px-4 py-2.5 bg-primary text-on-primary font-mono text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1.5 transition-all hover:bg-primary/95 active:scale-95 text-center justify-center w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" /> NOVO PRODUTO
            </button>
          )}
          {activeTab === "categories" && !editingCategory && !isAddingCategory && (
            <button 
              onClick={() => handleOpenCategoryForm()}
              className="px-4 py-2.5 bg-primary text-on-primary font-mono text-xs font-bold rounded-lg cursor-pointer flex items-center gap-1.5 transition-all hover:bg-primary/95 active:scale-95 text-center justify-center w-full sm:w-auto"
            >
              <Plus className="w-4 h-4" /> NOVA CATEGORIA
            </button>
          )}
        </div>
      </div>

      {/* Tab Switcher Grid - Products, Categories & Orders */}
      <div className="flex border-b border-outline-variant/60 mb-6 overflow-x-auto gap-2">
        <button 
          onClick={() => { setActiveTab("products"); setEditingProduct(null); setIsAddingProduct(false); }}
          className={`px-5 py-3 font-mono text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "products" ? "text-primary border-primary bg-primary/5" : "text-outline border-transparent hover:text-on-surface"
          }`}
        >
          <Package className="w-4 h-4" /> CATÁLOGO ({products.length})
        </button>
        <button 
          onClick={() => { setActiveTab("categories"); setEditingCategory(null); setIsAddingCategory(false); }}
          className={`px-5 py-3 font-mono text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "categories" ? "text-primary border-primary bg-primary/5" : "text-outline border-transparent hover:text-on-surface"
          }`}
        >
          <Database className="w-4 h-4" /> CATEGORIAS ({categories.length})
        </button>
        <button 
          onClick={() => { setActiveTab("orders"); }}
          className={`px-5 py-3 font-mono text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "orders" ? "text-primary border-primary bg-primary/5" : "text-outline border-transparent hover:text-on-surface"
          }`}
        >
          <ShoppingBag className="w-4 h-4" /> PEDIDOS ({orders.length})
        </button>
        <button 
          onClick={() => { setActiveTab("carousel"); }}
          className={`px-5 py-3 font-mono text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "carousel" ? "text-primary border-primary bg-primary/5" : "text-outline border-transparent hover:text-on-surface"
          }`}
        >
          <Sparkles className="w-4 h-4" /> HERÓIS CARROSSEL (3)
        </button>
          <button
          onClick={() => { setActiveTab("settings"); }}
            className={
            "border-b-2 px-4 py-3 text-xs font-mono font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 " +
            (activeTab === "settings" ? "text-primary border-primary bg-primary/5" : "text-outline border-transparent hover:text-on-surface")
          }>
          <Settings className="w-4 h-4" /> CONFIGURACOES
          </button>
      </div>

      {/* PRODUCT SUB-CONSOLE (CRUD) */}
      {activeTab === "products" && (
        <div className="space-y-6">
          {(editingProduct || isAddingProduct) ? (
            <div className="bg-surface-container border border-outline-variant p-4 sm:p-6 rounded-xl space-y-6 max-w-3xl mx-auto shadow-2xl">
              <div className="flex justify-between items-center border-b border-outline-variant/60 pb-3">
                <h3 className="text-base sm:text-lg font-bold flex items-center gap-2 text-primary font-mono">
                  <Settings className="w-4 h-4 animate-spin text-primary" />
                  {editingProduct ? "EDITAR PRODUTO" : "CADASTRAR NOVO PRODUTO"}
                </h3>
                <button 
                  onClick={() => { setEditingProduct(null); setIsAddingProduct(false); }}
                  className="px-3 py-1 font-mono text-xs text-outline hover:text-white border border-outline-variant/60 rounded"
                >
                  CANCELAR
                </button>
              </div>

              <form onSubmit={handleSaveProduct} className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 leading-relaxed">
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-mono text-outline block font-bold">NOME DO HARDWARE *</label>
                  <input 
                    type="text" 
                    value={prodName} 
                    required
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="Ex: Teclado Mecânico Hyper X-1"
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block font-bold">PREÇO DE VENDA (USD) *</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    required
                    value={prodPrice} 
                    onChange={(e) => setProdPrice(Number(e.target.value))}
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block">PREÇO ORIGINAL (OPCIONAL)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    value={prodOrigPrice} 
                    onChange={(e) => setProdOrigPrice(Number(e.target.value))}
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block font-bold">ESTOQUE *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={prodStock}
                    onChange={(e) => setProdStock(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block font-bold">CATEGORIA *</label>
                  <select 
                    value={prodCategory} 
                    required
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block">BADGE / TAG VISUAL</label>
                  <input 
                    type="text" 
                    value={prodTag} 
                    onChange={(e) => setProdTag(e.target.value)}
                    placeholder="Ex: LANÇAMENTO, OFERTA"
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-mono text-outline block font-bold">IMAGEM DO PRODUTO (URL OU UPLOAD DE FOTO) *</label>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1">
                      <input 
                        type="text" 
                        required
                        value={prodImage} 
                        onChange={(e) => setProdImage(e.target.value)}
                        placeholder="Insira o link https://images..."
                        className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono text-xs"
                      />
                    </div>
                    <div className="shrink-0 flex items-stretch">
                      <label className="flex items-center justify-center gap-2 px-4 py-2.5 border border-outline-variant hover:border-primary/60 hover:bg-primary/5 rounded-lg cursor-pointer bg-surface-container-low transition-all text-xs font-mono font-bold text-center w-full">
                        <Upload className={`w-4 h-4 ${uploading ? 'animate-bounce text-primary' : 'text-outline-variant'}`} />
                        <span className={uploading ? "animate-pulse text-primary" : "text-outline hover:text-white"}>
                          {uploading ? "ENVIANDO..." : "ENVIAR FOTO"}
                        </span>
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={handleImageUpload} 
                          className="hidden" 
                          disabled={uploading}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-mono text-outline block font-bold">DESCRIÇÃO DETALHADA *</label>
                  <textarea 
                    rows={3}
                    required
                    value={prodDesc} 
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Especificações promocionais e descrições do hardware..."
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                {/* DYNAMIC TECH SPECS BLOCK */}
                <div className="md:col-span-2 border-t border-outline-variant/50 pt-4 mt-2">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-xs font-mono text-primary font-bold uppercase tracking-wider">Especificações Dinâmicas</span>
                    <button
                      type="button"
                      onClick={handleAddSpecification}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-primary/10 border border-primary/20 hover:bg-primary/20 hover:border-primary/40 text-primary transition-all text-[11px] font-mono font-bold rounded"
                    >
                      <PlusCircle className="w-3.5 h-3.5" /> ADD ESPECIFICAÇÃO
                    </button>
                  </div>

                  {specPairs.length === 0 ? (
                    <div className="p-3 text-center bg-surface-container-low/50 border border-dashed border-outline-variant/60 rounded-xl">
                      <p className="text-xs text-outline font-mono">Nenhuma especificação definida. Adicione propriedades personalizadas!</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                      {specPairs.map((spec) => (
                        <div key={spec.id} className="flex gap-2 items-center bg-surface-container-low/60 border border-outline-variant/30 p-2 rounded-xl">
                          <input 
                            type="text" 
                            required
                            placeholder="Nome (Ex: CPU, Cor)" 
                            value={spec.name}
                            onChange={(e) => handleUpdateSpecName(spec.id, e.target.value)}
                            className="bg-background border border-outline-variant/55 rounded px-2.5 py-1.5 text-xs text-on-surface w-1/3 focus:outline-none focus:border-primary"
                          />
                          <input 
                            type="text" 
                            required
                            placeholder="Valor (Ex: AMD Ryzen 9, Cinza)" 
                            value={spec.value}
                            onChange={(e) => handleUpdateSpecValue(spec.id, e.target.value)}
                            className="bg-background border border-outline-variant/55 rounded px-2.5 py-1.5 text-xs text-on-surface flex-1 focus:outline-none focus:border-primary"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveSpecification(spec.id)}
                            className="p-1 px-2 border border-outline-variant hover:border-danger hover:text-danger rounded text-outline transition-colors cursor-pointer"
                            title="Remover especificação"
                          >
                            <Trash className="w-3.5 h-3.5 text-red-500 hover:text-red-400" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="md:col-span-2 pt-4 border-t border-outline-variant/50">
                  <button 
                    type="submit" 
                    className="w-full py-3 bg-primary text-on-primary border border-transparent font-bold text-xs rounded-lg cursor-pointer hover:bg-opacity-95 font-mono uppercase tracking-wider"
                  >
                    CONCLUIR E SALVAR PRODUTO
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="border border-outline-variant bg-surface-container rounded-xl overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-surface-container-high border-b border-outline-variant text-[11px] font-mono text-outline tracking-wider">
                    <tr>
                      <th className="p-4 pl-6">PRODUTO</th>
                      <th className="p-4">CATEGORIA</th>
                      <th className="p-4">PREÇO</th>
                      <th className="p-4">TAGS</th>
                      <th className="p-4 pr-6 text-right">AÇÕES</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/40">
                    {products.map(product => (
                      <tr key={product.id} className="hover:bg-surface-container-low/40 transition-colors">
                        <td className="p-4 pl-6 flex items-center gap-3">
                          <img 
                            src={product.image} 
                            alt={product.name} 
                            className="w-10 h-10 object-cover rounded bg-black/40 border border-outline-variant/50 shrink-0" 
                          />
                          <div className="max-w-xs sm:max-w-md">
                            <h4 className="font-bold text-on-surface leading-tight line-clamp-1">{product.name}</h4>
                            <span className="text-[10px] text-outline font-mono block">ID: {product.id}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 bg-surface-container-high rounded border border-outline-variant/40 text-[11px] font-bold text-primary font-mono uppercase">
                            {product.category}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold text-on-surface text-sm">
                          ${product.price ? product.price.toFixed(2) : "0.00"}
                        </td>
                        <td className="p-4">
                          {product.tag ? (
                            <span className="px-1.5 py-0.5 bg-secondary-container/10 border border-secondary/30 rounded text-[10px] font-bold text-secondary font-mono">
                              {product.tag}
                            </span>
                          ) : (
                            <span className="text-xs text-outline">-</span>
                          )}
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="flex gap-2 justify-end">
                            <button 
                              onClick={() => handleOpenProductForm(product)}
                              className="p-1 px-2 border border-outline-variant hover:border-primary hover:text-primary rounded text-xs transition-colors cursor-pointer flex items-center gap-1 font-mono hover:bg-primary/5"
                            >
                              <Edit2 className="w-3.5 h-3.5" /> Editar
                            </button>
                            <button 
                              onClick={() => handleDeleteProductClick(product.id, product.name)}
                              className="p-1 px-2 border border-outline-variant hover:border-error hover:text-error rounded text-xs transition-colors cursor-pointer flex items-center gap-1 font-mono hover:bg-error-container/5"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* CATEGORY SUB-CONSOLE (CRUD) */}
      {activeTab === "categories" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 leading-relaxed">
          {/* Form left */}
          <div className="bg-surface-container border border-outline-variant p-5 rounded-xl h-fit">
            <h3 className="font-bold text-xs text-primary font-mono mb-4 flex items-center gap-2 uppercase tracking-wider">
              <FolderPlus className="w-4 h-4" />
              {editingCategory ? "EDITAR CATEGORIA" : "NOVA CATEGORIA"}
            </h3>
            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-mono text-outline block">NOME DA CATEGORIA *</label>
                <input 
                  type="text" 
                  value={catName} 
                  required
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Ex: Armazenamento, Celulares"
                  className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button 
                  type="submit"
                  className="w-full py-2.5 bg-primary text-on-primary text-xs font-mono font-bold rounded-lg hover:bg-primary/95 transition-all cursor-pointer"
                >
                  SALVAR CATEGORIA
                </button>
                {editingCategory && (
                  <button 
                    type="button"
                    onClick={() => { setEditingCategory(null); setCatName(""); }}
                    className="px-3 bg-surface-container border border-outline-variant rounded-lg text-xs font-mono"
                  >
                    CANCELAR
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Table right */}
          <div className="lg:col-span-2 border border-outline-variant bg-surface-container rounded-xl overflow-hidden shadow-2xl h-fit">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-surface-container-high border-b border-outline-variant text-[11px] font-mono text-outline tracking-wider">
                <tr>
                  <th className="p-4 pl-6">ID</th>
                  <th className="p-4">NOME</th>
                  <th className="p-4">SLUG</th>
                  <th className="p-4 pr-6 text-right">AÇÕES</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40">
                {categories.map(cat => (
                  <tr key={cat.id} className="hover:bg-surface-container-low/40 transition-colors">
                    <td className="p-4 pl-6 font-mono text-outline text-xs">
                      {cat.id}
                    </td>
                    <td className="p-4 font-bold text-on-surface">
                      {cat.name}
                    </td>
                    <td className="p-4 font-mono text-xs text-on-surface-variant">
                      {cat.slug}
                    </td>
                    <td className="p-4 pr-6 text-right">
                      <div className="flex gap-2 justify-end">
                        <button 
                          onClick={() => handleOpenCategoryForm(cat)}
                          className="p-1 px-2 border border-outline-variant hover:border-primary hover:text-primary rounded text-xs transition-colors cursor-pointer flex items-center gap-1 font-mono hover:bg-primary/5"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => handleDeleteCategoryClick(cat.id, cat.name)}
                          className="p-1 px-2 border border-outline-variant hover:border-error hover:text-error rounded text-xs transition-colors cursor-pointer flex items-center gap-1 font-mono hover:bg-error-container/5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDERS SUB-CONSOLE */}
      {activeTab === "orders" && (
        <div className="space-y-6 leading-relaxed">
          <div className="border border-outline-variant bg-surface-container rounded-xl overflow-hidden shadow-2xl">
            <div className="p-4 bg-surface-container-high border-b border-outline-variant flex items-center justify-between">
              <h3 className="font-mono text-xs text-primary font-bold uppercase tracking-wider">
                Controle de Pedidos Ativos ({orders.length})
              </h3>
              <p className="text-[10px] text-outline font-mono">
                Altere o status para atualizar em tempo real a sessão do cliente
              </p>
            </div>

            {orders.length === 0 ? (
              <div className="p-12 text-center space-y-3">
                <ShoppingBag className="w-12 h-12 text-outline/30 mx-auto animate-pulse" />
                <h4 className="font-bold text-white text-base">Nenhum Pedido Registrado</h4>
                <p className="text-xs text-outline max-w-sm mx-auto font-mono">
                  Sempre que um usuário finalizar uma compra no carrinho, o pedido aparecerá aqui automaticamente.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-surface-container-high border-b border-outline-variant text-[11px] font-mono text-outline tracking-wider">
                    <tr>
                      <th className="p-4 pl-6">ID DO PEDIDO</th>
                      <th className="p-4">DATA</th>
                      <th className="p-4">ITENS</th>
                      <th className="p-4">TOTAL (USD)</th>
                      <th className="p-4">STATUS ATUAL</th>
                      <th className="p-4 pr-6 text-right">ALTERAR STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/40">
                    {orders.map((order) => {
                      // Status colors helper
                      let statusBadgeClass = "bg-primary/10 text-primary border-primary/20";
                      if (order.status === "Recebido") {
                        statusBadgeClass = "bg-cyan-500/10 text-cyan-400 border-cyan-500/20";
                      } else if (order.status === "Preparando") {
                        statusBadgeClass = "bg-amber-500/15 text-amber-400 border-amber-500/20";
                      } else if (order.status === "A caminho") {
                        statusBadgeClass = "bg-purple-500/15 text-purple-400 border-purple-500/20";
                      } else if (order.status === "Entregue") {
                        statusBadgeClass = "bg-green-500/15 text-green-400 border-green-500/20";
                      }

                      return (
                        <tr key={order.id} className="hover:bg-surface-container-low/40 transition-colors">
                          <td className="p-4 pl-6 font-mono font-bold text-white">
                            {order.id}
                          </td>
                          <td className="p-4 text-xs text-outline font-mono">
                            {order.date}
                          </td>
                          <td className="p-4 max-w-xs">
                            <div className="space-y-1">
                              {order.items.map((it, idx) => (
                                <div key={idx} className="text-xs text-on-surface flex items-center gap-1">
                                  <span className="font-bold text-primary shrink-0">[{it.quantity}x]</span>
                                  <span className="truncate">{it.name}</span>
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="p-4 font-mono font-bold text-white">
                            ${order.grandTotal.toFixed(2)}
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${statusBadgeClass}`}>
                              ● {order.status}
                            </span>
                          </td>
                          <td className="p-4 pr-6 text-right">
                            <select
                              value={order.status}
                              onChange={(e) => {
                                updateOrderStatus(order.id, e.target.value);
                                triggerAlert(`Pedido ${order.id} atualizado para "${e.target.value}"!`);
                              }}
                              className="bg-surface-container-high border border-outline-variant/80 hover:border-primary rounded px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-primary cursor-pointer transition-colors"
                            >
                              <option value="Recebido">Recebido</option>
                              <option value="Preparando">Preparando</option>
                              <option value="A caminho">A caminho</option>
                              <option value="Entregue">Entregue</option>
                              <option value="Pendente">Pendente</option>
                              <option value="Confirmado">Confirmado</option>
                              <option value="Despachado">Despachado</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* HERO CAROUSEL SUB-CONSOLE */}
      {activeTab === "carousel" && (
        <div className="space-y-6 max-w-xl mx-auto leading-relaxed">
          <div className="border border-outline-variant bg-surface-container rounded-xl overflow-hidden shadow-2xl">
            <div className="p-5 bg-surface-container-high border-b border-outline-variant flex flex-col gap-1 text-left">
              <h3 className="font-mono text-xs text-primary font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 animate-pulse text-primary" /> Curadoria do Carrossel (Hero)
              </h3>
              <p className="text-[11px] text-outline font-mono">
                Selecione os 3 produtos que aparecerão na página inicial operacional do site.
              </p>
            </div>

            <form 
              onSubmit={(e) => {
                e.preventDefault();
                if (!slide1 || !slide2 || !slide3) {
                  triggerAlert("Selecione os 3 slides para prosseguir.", "error");
                  return;
                }
                setHeroProductsIds([slide1, slide2, slide3]);
                triggerAlert("Carrossel atualizado com sucesso na página inicial!");
              }}
              className="p-5 sm:p-6 space-y-5 text-left"
            >
              {/* Slide 1 */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-outline block font-bold uppercase tracking-wide">
                  Slide de Destaque 1 *
                </label>
                <select
                  required
                  value={slide1}
                  onChange={(e) => setSlide1(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant/85 rounded-lg p-3 text-sm text-white font-mono focus:outline-none focus:border-primary cursor-pointer transition-colors"
                >
                  <option value="">-- Escolha o Primeiro Produto --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>[{p.category}] - {p.name}</option>
                  ))}
                </select>
              </div>

              {/* Slide 2 */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-outline block font-bold uppercase tracking-wide">
                  Slide de Destaque 2 *
                </label>
                <select
                  required
                  value={slide2}
                  onChange={(e) => setSlide2(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant/85 rounded-lg p-3 text-sm text-white font-mono focus:outline-none focus:border-primary cursor-pointer transition-colors"
                >
                  <option value="">-- Escolha o Segundo Produto --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>[{p.category}] - {p.name}</option>
                  ))}
                </select>
              </div>

              {/* Slide 3 */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-outline block font-bold uppercase tracking-wide">
                  Slide de Destaque 3 *
                </label>
                <select
                  required
                  value={slide3}
                  onChange={(e) => setSlide3(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant/85 rounded-lg p-3 text-sm text-white font-mono focus:outline-none focus:border-primary cursor-pointer transition-colors"
                >
                  <option value="">-- Escolha o Terceiro Produto --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>[{p.category}] - {p.name}</option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-outline-variant/40 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-3 bg-primary text-on-primary font-mono text-xs font-bold rounded-lg cursor-pointer hover:opacity-95 transition-all text-center uppercase tracking-wide flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" /> SALVAR CARROSSEL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* CONFIGURACOES */}
      {activeTab === "settings" && (
        <div className="space-y-6 max-w-xl mx-auto leading-relaxed">
          <div className="border border-outline-variant bg-surface-container rounded-xl overflow-hidden shadow-2xl">
            <div className="p-5 bg-surface-container-high border-b border-outline-variant flex flex-col gap-1 text-left">
              <h3 className="font-mono text-xs text-primary font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-primary" /> Email de Destino do Suporte
              </h3>
              <p className="text-[11px] text-outline font-mono">
                Mensagens enviadas pelo formulario de suporte chegam neste email.
              </p>
            </div>
            <div className="p-5 sm:p-6 space-y-4 text-left">
              <div className="p-3 bg-surface-container-low border border-outline-variant/30 rounded-lg">
                <p className="text-[11px] font-mono text-outline">Email atual: <strong className="text-white">{supportEmail || "nao configurado"}</strong></p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-mono text-outline block font-bold uppercase tracking-wide">Novo email *</label>
                <input
                  type="email"
                  value={supportEmailInput}
                  onChange={e => setSupportEmailInput(e.target.value)}
                  placeholder="admin@voidstore.com"
                  className="w-full bg-surface-container-low border border-outline-variant/85 rounded-lg p-3 text-sm text-white font-mono focus:outline-none focus:border-primary transition-colors placeholder:text-outline/40"
                />
              </div>
              {settingsMsg && (
                <div className={"flex items-center gap-2 p-3 rounded-lg border text-xs font-mono " + (settingsMsg.type === "success" ? "bg-green-500/10 border-green-500/20 text-green-400" : "bg-red-500/10 border-red-500/20 text-red-400")}>
                  {settingsMsg.type === "success" ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                  {settingsMsg.text}
                </div>
              )}
              <div className="pt-3 border-t border-outline-variant/40 flex justify-end">
                <button
                  onClick={handleSaveSupportEmail}
                  disabled={loadingEmail}
                  className="px-6 py-3 bg-primary text-on-primary font-mono text-xs font-bold rounded-lg cursor-pointer hover:opacity-95 disabled:opacity-50 transition-all uppercase tracking-wide flex items-center gap-2"
                >
                  <Save className="w-4 h-4" /> {loadingEmail ? "Salvando..." : "SALVAR EMAIL"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};





