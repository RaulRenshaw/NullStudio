import React, { useState } from "react";
import { useApp } from "../context";
import { Product, Category } from "../types";
import { Plus, Edit2, Trash2, ArrowLeft, Settings, Database, FolderPlus, Package, CheckCircle2, AlertTriangle, PlusCircle, Trash, Upload, ShoppingBag, Sparkles, Save, Mail } from "lucide-react";
import { getAccessTokenWithRetry, supabaseDb, isSupabaseConfigured } from "../lib/supabase";
import { HeroEditor } from "./admin/HeroEditor";
import { HomeContentEditor } from "./admin/HomeContentEditor";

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
    users,
    updateOrderStatus,
    setView,
    isSupabaseConnected
  } = useApp();

  const [activeTab, setActiveTab] = useState<"products" | "categories" | "orders" | "hero" | "home-media" | "settings">("products");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [supportEmail, setSupportEmail] = React.useState("");
  const [supportEmailInput, setSupportEmailInput] = React.useState("");
  const [settingsMsg, setSettingsMsg] = React.useState<{type:"success"|"error";text:string}|null>(null);
  const [loadingEmail, setLoadingEmail] = React.useState(false);

  // Load support email on mount
  React.useEffect(() => {
    (async () => {
      const accessToken = await getAccessTokenWithRetry(3000);
      fetch("/api/send-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "get-support-email", accessToken }) })
        .then(r => r.json()).then(d => { if (d.supportEmail) { setSupportEmail(d.supportEmail); setSupportEmailInput(d.supportEmail); } }).catch(() => {});
    })();
  }, []);

  const handleSaveSupportEmail = async () => {
    if (!supportEmailInput.trim() || !supportEmailInput.includes("@")) { setSettingsMsg({ type: "error", text: "Insira um email valido." }); return; }
    setLoadingEmail(true); setSettingsMsg(null);
    try {
      const accessToken = await getAccessTokenWithRetry(4000);
      const res = await fetch("/api/send-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "set-support-email", email: supportEmailInput.trim(), accessToken }) });
      const responseData = await res.json();
      if (!res.ok) throw new Error(responseData.error || "Falha.");
      setSupportEmail(responseData.supportEmail);
      setSettingsMsg({ type: "success", text: "Email atualizado: " + responseData.supportEmail });
    } catch (_err: any) { setSettingsMsg({ type: "error", text: "Nao foi possivel salvar as configuracoes." }); }
    finally { setLoadingEmail(false); }
  };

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
  const [prodRating, setProdRating] = useState(0);
  const [prodReviewsCount, setProdReviewsCount] = useState(0);
  const [prodSoldCount, setProdSoldCount] = useState(0);
  const [prodCategory, setProdCategory] = useState("");
  const [prodTag, setProdTag] = useState("");
  const [prodDesc, setProdDesc] = useState("");
  const [prodWhyChoose, setProdWhyChoose] = useState<string[]>([]);
  const [prodImage, setProdImage] = useState("");
  const [prodGallery, setProdGallery] = useState<string[]>([]);
  const [prodHoverVideoUrl, setProdHoverVideoUrl] = useState("");
  const [prodMobileImageUrl, setProdMobileImageUrl] = useState("");
  const [prodShowcaseSubtitle, setProdShowcaseSubtitle] = useState("");
  const [prodShowcaseBadge, setProdShowcaseBadge] = useState("");
  const [prodFeaturedOrder, setProdFeaturedOrder] = useState<number | "">("");
  const [prodIsFeatured, setProdIsFeatured] = useState(false);
  const [prodRecommendationIds, setProdRecommendationIds] = useState<string[]>([]);
  const [recommendationSearch, setRecommendationSearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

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
    setTimeout(() => setAlertMsg(null), 3000);
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const publicUrl = isSupabaseConfigured ? await supabaseDb.uploadReviewVideo(file) : null;
      if (publicUrl) {
        setProdHoverVideoUrl(publicUrl);
        triggerAlert("Video enviado com sucesso para o Supabase Storage!");
      } else {
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === "string") {
            setProdHoverVideoUrl(reader.result);
            triggerAlert("Video carregado localmente com sucesso! (Modo sandbox)");
          } else {
            triggerAlert("Falha ao analisar arquivo do video.", "error");
          }
          setUploading(false);
        };
        reader.onerror = () => {
          triggerAlert("Erro de leitura do arquivo de video.", "error");
          setUploading(false);
        };
        reader.readAsDataURL(file);
        return;
      }
    } catch {
      triggerAlert("Falha no envio do video.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleGalleryImageUpload = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      if (isSupabaseConfigured) {
        const publicUrl = await supabaseDb.uploadProductImage(file);
        if (publicUrl) {
          setProdGallery((prev) => prev.map((item, idx) => (idx === index ? publicUrl : item)));
          triggerAlert("Foto da galeria enviada com sucesso!");
          return;
        }
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          setProdGallery((prev) => prev.map((item, idx) => (idx === index ? reader.result as string : item)));
          triggerAlert("Foto da galeria carregada localmente com sucesso! (Modo sandbox)");
        } else {
          triggerAlert("Falha ao analisar arquivo da galeria.", "error");
        }
      };
      reader.onerror = () => {
        triggerAlert("Erro de leitura do arquivo da galeria.", "error");
      };
      reader.readAsDataURL(file);
    } catch {
      triggerAlert("Falha no envio da foto da galeria.", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleMobileImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      if (isSupabaseConfigured) {
        const publicUrl = await supabaseDb.uploadProductImage(file);
        if (publicUrl) {
          setProdMobileImageUrl(publicUrl);
          triggerAlert("Imagem mobile enviada com sucesso!");
          return;
        }
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === "string") {
          setProdMobileImageUrl(reader.result);
          triggerAlert("Imagem mobile carregada localmente com sucesso! (Modo sandbox)");
        } else {
          triggerAlert("Falha ao analisar imagem mobile.", "error");
        }
      };
      reader.onerror = () => {
        triggerAlert("Erro de leitura da imagem mobile.", "error");
      };
      reader.readAsDataURL(file);
    } catch {
      triggerAlert("Falha no envio da imagem mobile.", "error");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleOpenProductForm = async (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setProdName(product.name);
      setProdPrice(product.price);
      setProdStock(Math.max(0, Math.floor(Number(product.stock) || 0)));
      setProdOrigPrice(product.originalPrice || 0);
      setProdRating(Number(product.rating) || 0);
      setProdReviewsCount(Math.max(0, Math.floor(Number(product.reviewsCount) || 0)));
      setProdSoldCount(Math.max(0, Math.floor(Number(product.soldCount) || 0)));
      setProdCategory(product.category);
      setProdTag(product.tag || "");
      setProdDesc(product.description);
      setProdWhyChoose(Array.isArray(product.whyChoose) ? product.whyChoose.slice(0, 4) : []);
      setProdImage(product.image);
      setProdGallery(product.gallery || []);
      setProdHoverVideoUrl(product.hoverVideoUrl || "");
      setProdMobileImageUrl(product.mobileImageUrl || "");
      setProdShowcaseSubtitle(product.showcaseSubtitle || "");
      setProdShowcaseBadge(product.showcaseBadge || "");
      setProdFeaturedOrder(typeof product.featuredOrder === "number" ? product.featuredOrder : "");
      setProdIsFeatured(Boolean(product.isFeatured));
      setRecommendationSearch("");
      if (isSupabaseConfigured) {
        const ids = await supabaseDb.fetchProductRecommendationIds(product.id);
        setProdRecommendationIds(ids || []);
      } else {
        setProdRecommendationIds([]);
      }
      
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
      setProdRating(0);
      setProdReviewsCount(0);
      setProdSoldCount(0);
      setProdCategory(categories[0]?.name || "Computadores");
      setProdTag("NOVO");
      setProdDesc("");
      setProdWhyChoose([]);
      setProdImage("https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=1470&auto=format&fit=crop");
      setProdGallery([]);
      setProdHoverVideoUrl("");
      setProdMobileImageUrl("");
      setProdShowcaseSubtitle("");
      setProdShowcaseBadge("");
      setProdFeaturedOrder("");
      setProdIsFeatured(false);
      setProdRecommendationIds([]);
      setRecommendationSearch("");
      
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

  const handleAddWhyChoose = () => {
    setProdWhyChoose((prev) => (prev.length >= 4 ? prev : [...prev, ""]));
  };

  const handleUpdateWhyChoose = (index: number, value: string) => {
    setProdWhyChoose((prev) => prev.map((item, idx) => (idx === index ? value : item)));
  };

  const handleRemoveWhyChoose = (index: number) => {
    setProdWhyChoose((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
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
      rating: Number(prodRating) > 0 ? Number(prodRating) : undefined,
      reviewsCount: Math.max(0, Math.floor(Number(prodReviewsCount) || 0)),
      soldCount: Math.max(0, Math.floor(Number(prodSoldCount) || 0)),
      category: prodCategory,
      tag: prodTag || undefined,
      description: prodDesc,
      whyChoose: prodWhyChoose.map((item) => item.trim()).filter(Boolean).slice(0, 4),
      image: prodImage,
      gallery: prodGallery.filter(Boolean),
      hoverVideoUrl: prodHoverVideoUrl || undefined,
      mobileImageUrl: prodMobileImageUrl || undefined,
      showcaseSubtitle: prodShowcaseSubtitle || undefined,
      showcaseBadge: prodShowcaseBadge || undefined,
      featuredOrder: prodFeaturedOrder === "" ? undefined : Number(prodFeaturedOrder),
      isFeatured: prodIsFeatured,
      specs: finalSpecs
    };

    setSavingProduct(true);
    try {
      if (editingProduct) {
        await updateProduct({ ...payload, id: editingProduct.id, gallery: prodGallery.filter(Boolean) });
        if (isSupabaseConfigured) {
          await supabaseDb.replaceProductRecommendations(editingProduct.id, prodRecommendationIds);
        }
        triggerAlert(`Produto "${prodName}" atualizado com sucesso!`);
        setEditingProduct(null);
      } else {
        const created = await addProduct({ ...payload, gallery: prodGallery.filter(Boolean) });
        if (isSupabaseConfigured && created?.id) {
          await supabaseDb.replaceProductRecommendations(created.id, prodRecommendationIds);
        }
        triggerAlert(`Produto "${prodName}" adicionado com sucesso!`);
        setIsAddingProduct(false);
      }
    } catch (err: any) {
      triggerAlert(err?.message || "Falha ao salvar produto.", "error");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProductClick = (id: string, name: string) => {
    if (confirm(`Tem certeza que deseja excluir o produto "${name}"?`)) {
      deleteProduct(id);
      triggerAlert(`Produto "${name}" excluído.`);
    }
  };

  const recommendedProducts = products.filter((item) => prodRecommendationIds.includes(item.id));
  const recommendedProductIdSet = new Set(prodRecommendationIds);
  const recommendationOptions = products.filter((item) => {
    if (item.id === editingProduct?.id) return false;
    if (recommendedProductIdSet.has(item.id)) return false;
    const q = recommendationSearch.trim().toLowerCase();
    if (!q) return true;
    return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
  });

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
          onClick={() => { setActiveTab("hero"); }}
          className={`px-5 py-3 font-mono text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "hero" ? "text-primary border-primary bg-primary/5" : "text-outline border-transparent hover:text-on-surface"
          }`}
        >
          <Sparkles className="w-4 h-4" /> HERO BANNER
        </button>
        <button 
          onClick={() => { setActiveTab("home-media"); }}
          className={`px-5 py-3 font-mono text-xs font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === "home-media" ? "text-primary border-primary bg-primary/5" : "text-outline border-transparent hover:text-on-surface"
          }`}
        >
          <Upload className="w-4 h-4" /> HOME SHOWCASE / CARRO-CHEFE / AVALIAÇÕES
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
                  <label className="text-xs font-mono text-outline block font-bold">NOTA MÉDIA</label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={prodRating}
                    onChange={(e) => setProdRating(Math.max(0, Math.min(5, Number(e.target.value) || 0)))}
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono"
                    placeholder="Ex: 4.8"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block font-bold">QTD. AVALIAÇÕES</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={prodReviewsCount}
                    onChange={(e) => setProdReviewsCount(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono"
                    placeholder="Ex: 248"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block font-bold">QTD. VENDIDOS</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={prodSoldCount}
                    onChange={(e) => setProdSoldCount(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono"
                    placeholder="Ex: 1200"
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
                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block">SHOWCASE SUBTÍTULO</label>
                  <input
                    type="text"
                    value={prodShowcaseSubtitle}
                    onChange={(e) => setProdShowcaseSubtitle(e.target.value)}
                    placeholder="Ex: Precisão sem distrações."
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block">SHOWCASE BADGE</label>
                  <input
                    type="text"
                    value={prodShowcaseBadge}
                    onChange={(e) => setProdShowcaseBadge(e.target.value)}
                    placeholder="Ex: -8% OFF"
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block">SHOWCASE ORDEM</label>
                  <input
                    type="number"
                    min="1"
                    value={prodFeaturedOrder}
                    onChange={(e) => setProdFeaturedOrder(e.target.value ? Number(e.target.value) : "")}
                    placeholder="Ex: 1"
                    className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-mono text-outline block">SHOWCASE DESTACADO</label>
                  <label className="inline-flex items-center gap-2 rounded-lg border border-outline-variant/80 bg-surface-container-low px-3 py-2.5 text-sm">
                    <input
                      type="checkbox"
                      checked={prodIsFeatured}
                      onChange={(e) => setProdIsFeatured(e.target.checked)}
                    />
                    Exibir no VOID Showcase Deck
                  </label>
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
                  <label className="text-xs font-mono text-outline block font-bold">VIDEO DEMO DO SHOWCASE (URL)</label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={prodHoverVideoUrl}
                      onChange={(e) => setProdHoverVideoUrl(e.target.value)}
                      placeholder="https://.../demo.mp4"
                      className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono text-xs"
                    />
                    <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-outline-variant px-3 py-2 text-[11px] font-mono font-bold text-outline hover:border-primary hover:text-primary">
                      <Upload className="h-3.5 w-3.5" />
                      ENVIAR VIDEO
                      <input type="file" accept="video/*" className="hidden" onChange={handleVideoUpload} />
                    </label>
                  </div>
                </div>
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-mono text-outline block font-bold">IMAGEM MOBILE SHOWCASE (URL - OPCIONAL)</label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={prodMobileImageUrl}
                      onChange={(e) => setProdMobileImageUrl(e.target.value)}
                      placeholder="https://.../mobile-image.jpg"
                      className="w-full bg-surface-container-low border border-outline-variant/80 rounded-lg p-2.5 text-sm text-on-surface focus:outline-none focus:border-primary font-mono text-xs"
                    />
                    <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-outline-variant px-3 py-2 text-[11px] font-mono font-bold text-outline hover:border-primary hover:text-primary">
                      <Upload className="h-3.5 w-3.5" />
                      ENVIAR FOTO
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleMobileImageUpload(e)} disabled={uploading} />
                    </label>
                  </div>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-mono text-outline block font-bold">GALERIA DE FOTOS</label>
                    <button
                      type="button"
                      onClick={() => setProdGallery((prev) => [...prev, ""])}
                      className="rounded border border-outline-variant px-2 py-1 text-[11px] font-mono hover:border-primary hover:text-primary"
                    >
                      + nova foto
                    </button>
                  </div>
                  <div className="space-y-2">
                    {prodGallery.map((photo, index) => (
                      <div key={`gallery-${index}`} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={photo}
                          onChange={(e) => setProdGallery((prev) => prev.map((item, idx) => idx === index ? e.target.value : item))}
                          placeholder={`URL da foto ${index + 2}`}
                          className="w-full rounded-lg border border-outline-variant/80 bg-surface-container-low p-2 text-xs text-on-surface"
                        />
                        <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded border border-outline-variant px-2 py-2 text-[10px] font-mono font-bold text-outline hover:border-primary hover:text-primary">
                          <Upload className="h-3.5 w-3.5" />
                          ENVIAR FOTO
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => void handleGalleryImageUpload(index, e)}
                            disabled={uploading}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setProdGallery((prev) => prev.filter((_, idx) => idx !== index))}
                          className="rounded border border-outline-variant px-2 py-2 text-xs hover:border-error hover:text-error"
                        >
                          X
                        </button>
                      </div>
                    ))}
                  </div>
                  {prodGallery.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                      {prodGallery.filter(Boolean).map((img, index) => (
                        <div key={`preview-${index}`} className="aspect-square overflow-hidden rounded border border-outline-variant bg-surface-container">
                          <img src={img} alt={`preview-${index}`} className="h-full w-full object-cover" />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="space-y-3 md:col-span-2 rounded-xl border border-outline-variant/60 bg-surface-container-low/40 p-3">
                  <label className="text-xs font-mono text-outline block font-bold uppercase tracking-wider">PRODUTOS RECOMENDADOS</label>
                  <input
                    type="text"
                    value={recommendationSearch}
                    onChange={(e) => setRecommendationSearch(e.target.value)}
                    placeholder="Buscar por nome ou categoria"
                    className="w-full rounded-lg border border-outline-variant/80 bg-surface-container-low p-2.5 text-xs text-on-surface"
                  />
                  <div className="max-h-36 space-y-1 overflow-y-auto rounded-lg border border-outline-variant/50 bg-surface-container p-2">
                    {recommendationOptions.slice(0, 20).map((item) => (
                      <button
                        key={`recommend-opt-${item.id}`}
                        type="button"
                        onClick={() => setProdRecommendationIds((prev) => [...prev, item.id])}
                        className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs hover:bg-primary/10"
                      >
                        <span className="line-clamp-1">{item.name}</span>
                        <span className="font-mono text-[10px] text-outline">{item.category}</span>
                      </button>
                    ))}
                    {recommendationOptions.length === 0 ? <p className="px-2 py-1 text-xs text-outline">Nenhum produto encontrado.</p> : null}
                  </div>
                  <div className="space-y-1">
                    {recommendedProducts.map((item) => (
                      <div key={`recommend-selected-${item.id}`} className="flex items-center justify-between rounded border border-outline-variant/50 bg-surface px-2 py-1.5 text-xs">
                        <span className="line-clamp-1">{item.name}</span>
                        <button
                          type="button"
                          onClick={() => setProdRecommendationIds((prev) => prev.filter((id) => id !== item.id))}
                          className="rounded border border-outline-variant px-2 py-0.5 font-mono text-[10px] hover:border-error hover:text-error"
                        >
                          REMOVER
                        </button>
                      </div>
                    ))}
                    {recommendedProducts.length === 0 ? <p className="text-xs text-outline">Nenhuma recomendacao vinculada.</p> : null}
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

                  <div className="md:col-span-2 border-t border-outline-variant/50 pt-4 mt-2">
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <span className="text-xs font-mono text-primary font-bold uppercase tracking-wider">Por que escolher</span>
                      <button
                        type="button"
                        onClick={handleAddWhyChoose}
                        disabled={prodWhyChoose.length >= 4}
                        className="rounded-lg border border-outline-variant px-3 py-2 text-[10px] font-mono font-bold uppercase tracking-wider text-outline disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Adicionar bloco
                      </button>
                    </div>

                    {prodWhyChoose.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-outline-variant/60 bg-surface-container-low/50 p-3 text-center">
                        <p className="text-xs font-mono text-outline">Nenhum bloco definido. Adicione até 4 itens.</p>
                      </div>
                    ) : (
                      <div className="grid gap-3 md:grid-cols-2">
                        {prodWhyChoose.map((item, index) => (
                          <div key={`why-choose-${index}`} className="rounded-xl border border-outline-variant/30 bg-surface-container-low/60 p-3">
                            <div className="mb-2 flex items-center justify-between">
                              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-outline">Bloco {index + 1}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveWhyChoose(index)}
                                className="text-[10px] font-mono font-bold uppercase tracking-wider text-error"
                              >
                                Remover
                              </button>
                            </div>
                            <input
                              type="text"
                              value={item}
                              onChange={(e) => handleUpdateWhyChoose(index, e.target.value)}
                              placeholder={`Ex: Sensor de alta precisão`}
                              className="w-full rounded-lg border border-outline-variant/80 bg-background px-3 py-2 text-sm text-on-surface focus:border-primary focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    <p className="mt-2 text-[11px] font-mono text-outline">Até 4 blocos. Esses itens aparecem na seção “Por que escolher” do produto.</p>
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
                    disabled={savingProduct}
                    className="w-full py-3 bg-primary text-on-primary border border-transparent font-bold text-xs rounded-lg cursor-pointer hover:bg-opacity-95 font-mono uppercase tracking-wider"
                  >
                    {savingProduct ? "Salvando..." : "CONCLUIR E SALVAR PRODUTO"}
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
                <h4 className="font-bold text-on-surface text-base">Nenhum Pedido Registrado</h4>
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
                      const orderDb = order as any;
                      const linkedUser = users.find((u) =>
                        (order.userId && u.id === order.userId) ||
                        (orderDb.user_id && u.id === orderDb.user_id) ||
                        (order.userEmail && u.email.toLowerCase() === order.userEmail.toLowerCase()) ||
                        (orderDb.user_email && u.email.toLowerCase() === orderDb.user_email.toLowerCase())
                      );
                      const customerName = order.customerName || linkedUser?.name || "Nao informado";
                      const customerEmail = order.customerEmail || order.userEmail || orderDb.user_email || linkedUser?.email || "Nao informado";
                      const customerPhone = order.customerPhone || linkedUser?.phone || "Nao informado";
                      const customerAddress = order.customerAddress || linkedUser?.address || "Nao informado";
                      const isExpanded = expandedOrderId === order.id;
                      // Status colors helper
                      let statusBadgeClass = "bg-primary/20 text-primary border-primary/40";
                      let statusIconClass = "text-primary";
                      if (order.status === "Recebido") {
                        statusBadgeClass = "bg-cyan-950/60 text-cyan-200 border-cyan-700/60";
                        statusIconClass = "text-cyan-300";
                      } else if (order.status === "Preparando") {
                        statusBadgeClass = "bg-amber-950/70 text-amber-200 border-amber-700/60";
                        statusIconClass = "text-amber-300";
                      } else if (order.status === "A caminho") {
                        statusBadgeClass = "bg-violet-950/70 text-violet-200 border-violet-700/60";
                        statusIconClass = "text-violet-300";
                      } else if (order.status === "Entregue") {
                        statusBadgeClass = "bg-emerald-950/70 text-emerald-200 border-emerald-700/60";
                        statusIconClass = "text-emerald-300";
                      }

                      return (
                        <React.Fragment key={order.id}>
                        <tr className="hover:bg-surface-container-low/40 transition-colors">
                          <td className="p-4 pl-6 font-mono font-bold text-on-surface">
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
                          <td className="p-4 font-mono font-bold text-on-surface">
                            ${order.grandTotal.toFixed(2)}
                          </td>
                          <td className="p-4">
                            <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${statusBadgeClass}`}>
                              <span className={statusIconClass}>●</span> {order.status}
                            </span>
                          </td>
                          <td className="p-4 pr-6 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                                className="px-2.5 py-1.5 border border-outline-variant/80 hover:border-primary rounded text-[10px] text-on-surface font-mono uppercase tracking-wider cursor-pointer transition-colors"
                              >
                                {isExpanded ? "Ocultar detalhes" : "Exibir detalhes"}
                              </button>
                              <select
                                value={order.status}
                                onChange={(e) => {
                                  updateOrderStatus(order.id, e.target.value);
                                  triggerAlert(`Pedido ${order.id} atualizado para "${e.target.value}"!`);
                                }}
                                className="bg-surface-container-high border border-outline-variant/80 hover:border-primary rounded px-2.5 py-1.5 text-xs text-on-surface font-mono focus:outline-none focus:border-primary cursor-pointer transition-colors"
                              >
                                <option value="Recebido">Recebido</option>
                                <option value="Preparando">Preparando</option>
                                <option value="A caminho">A caminho</option>
                                <option value="Entregue">Entregue</option>
                                <option value="Pendente">Pendente</option>
                                <option value="Confirmado">Confirmado</option>
                                <option value="Despachado">Despachado</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-surface-container-low/30">
                            <td colSpan={6} className="px-6 pb-4">
                              <div className="mt-2 border border-outline-variant/50 rounded-lg p-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono">
                                <div><span className="text-on-surface-variant">Nome:</span> <span className="text-on-surface">{customerName}</span></div>
                                <div><span className="text-on-surface-variant">Email:</span> <span className="text-on-surface">{customerEmail}</span></div>
                                <div><span className="text-on-surface-variant">Celular:</span> <span className="text-on-surface">{customerPhone}</span></div>
                                <div><span className="text-on-surface-variant">Endereço:</span> <span className="text-on-surface">{customerAddress}</span></div>
                              </div>
                            </td>
                          </tr>
                        )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "hero" && <HeroEditor />}
      {activeTab === "home-media" && <HomeContentEditor products={products} />}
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








