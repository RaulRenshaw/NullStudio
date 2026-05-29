import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Trash2, Upload } from "lucide-react";
import { useHeroConfig } from "../../hooks/useHeroConfig";
import { useApp } from "../../context";
import { HeroConfig } from "../../types";
import { HeroBanner } from "../HeroBanner";

export const HeroEditor: React.FC = () => {
  const { products, setView, selectProduct } = useApp();
  const { config, updateConfig, uploadBgImage, uploadProductImage, errorMessage } = useHeroConfig();
  const [localConfig, setLocalConfig] = useState<HeroConfig>(config);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pendingBgFile, setPendingBgFile] = useState<File | null>(null);
  const [pendingProductFiles, setPendingProductFiles] = useState<File[]>([]);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === localConfig.product_id) || null,
    [localConfig.product_id, products]
  );

  const handleUploadBg = async (file?: File) => {
    if (!file) return;
    const localPreview = URL.createObjectURL(file);
    setPendingBgFile(file);
    setLocalConfig((prev) => ({ ...prev, bg_type: "image", bg_value: localPreview }));
  };

  const handleUploadProductImage = async (file?: File) => {
    if (!file) return;
    const localPreview = URL.createObjectURL(file);
    setPendingProductFiles((prev) => [...prev, file]);
    setLocalConfig((prev) => ({
      ...prev,
      product_image_url: localPreview,
      product_images: [...prev.product_images.filter((item) => item !== localPreview), localPreview],
    }));
  };

  const handleUploadMultipleProductImages = async (files: FileList | null) => {
    if (!files?.length) return;
    const picked = Array.from(files);
    const localPreviews = picked.map((file) => URL.createObjectURL(file));
    setPendingProductFiles((prev) => [...prev, ...picked]);
    setLocalConfig((prev) => ({
      ...prev,
      product_image_url: prev.product_image_url || localPreviews[0],
      product_images: [...prev.product_images, ...localPreviews],
    }));
  };

  const handleRemoveProductImage = (imageToRemove: string) => {
    setPendingProductFiles((prev) => {
      if (!imageToRemove.startsWith("blob:")) return prev;
      const imageIndex = localConfig.product_images.findIndex((image) => image === imageToRemove);
      if (imageIndex < 0) return prev;
      return prev.filter((_, index) => index !== imageIndex);
    });
    setLocalConfig((prev) => {
      const nextImages = prev.product_images.filter((image) => image !== imageToRemove);
      return {
        ...prev,
        product_image_url: prev.product_image_url === imageToRemove ? nextImages[0] || null : prev.product_image_url,
        product_images: nextImages,
      };
    });
  };

  const handleUseProductImage = () => {
    setPendingProductFiles([]);
    setLocalConfig((prev) => ({
      ...prev,
      product_image_url: null,
      product_images: [],
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    let payload: Partial<HeroConfig> = { ...localConfig };
    if (selectedProduct) {
      payload = {
        ...payload,
        product_id: selectedProduct.id,
        product_name: selectedProduct.name,
        product_url: localConfig.product_url || `/produtos/${selectedProduct.id}`,
      };
    }
    if (payload.bg_type === "image" && typeof payload.bg_value === "string" && payload.bg_value.startsWith("blob:") && !pendingBgFile) {
      setSaving(false);
      setMsg("Envie a imagem de background novamente antes de salvar.");
      return;
    }
    if (typeof payload.product_image_url === "string" && payload.product_image_url.startsWith("blob:") && pendingProductFiles.length === 0) {
      setSaving(false);
      setMsg("Envie a imagem do produto novamente antes de salvar.");
      return;
    }
    if (pendingBgFile) {
      const uploadedBg = await uploadBgImage(pendingBgFile);
      if (!uploadedBg) {
        setSaving(false);
        setMsg("Falha no upload do background.");
        return;
      }
      payload = { ...payload, bg_type: "image", bg_value: uploadedBg };
    }
    if (payload.bg_type === "color" && typeof payload.bg_value === "string" && payload.bg_value.startsWith("blob:")) {
      payload = { ...payload, bg_value: config.bg_value };
    }
    if (pendingProductFiles.length > 0) {
      const uploadedUrls: string[] = [];
      for (const file of pendingProductFiles) {
        const uploadedProduct = await uploadProductImage(file);
        if (!uploadedProduct) {
          setSaving(false);
          setMsg("Falha no upload da imagem do produto.");
          return;
        }
        uploadedUrls.push(uploadedProduct);
      }
      const cleanImages = (payload.product_images || []).filter((image) => !image.startsWith("blob:"));
      const mergedImages = [...cleanImages];
      for (const image of uploadedUrls) {
        if (!mergedImages.includes(image)) mergedImages.push(image);
      }
      payload = {
        ...payload,
        product_image_url: payload.product_image_url?.startsWith("blob:") ? uploadedUrls[0] : payload.product_image_url,
        product_images: mergedImages,
      };
    }
    const ok = await updateConfig(payload);
    setSaving(false);
    setMsg(ok ? "Hero salvo com sucesso." : "Falha ao salvar Hero.");
    if (ok) {
      setPendingBgFile(null);
      setPendingProductFiles([]);
    }
    setTimeout(() => setMsg(null), 2500);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className="border border-outline-variant bg-surface-container rounded-xl p-5 space-y-6">
        <div className="space-y-2">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-primary">Background</h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setLocalConfig((prev) => ({ ...prev, bg_type: "color" }))}
              className={`px-3 py-2 rounded text-xs font-mono ${localConfig.bg_type === "color" ? "bg-primary text-on-primary" : "bg-surface-container-low text-outline"}`}
            >
              Cor
            </button>
            <button
              type="button"
              onClick={() => setLocalConfig((prev) => ({ ...prev, bg_type: "image" }))}
              className={`px-3 py-2 rounded text-xs font-mono ${localConfig.bg_type === "image" ? "bg-primary text-on-primary" : "bg-surface-container-low text-outline"}`}
            >
              Imagem
            </button>
          </div>
          <input
            type="color"
            value={localConfig.bg_type === "color" ? localConfig.bg_value : "#1832d4"}
            onChange={(event) =>
              setLocalConfig((prev) =>
                prev.bg_type === "color" ? { ...prev, bg_value: event.target.value } : prev
              )
            }
            disabled={localConfig.bg_type !== "color"}
            className="w-14 h-10 rounded border border-outline-variant bg-transparent"
          />
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-outline-variant rounded cursor-pointer text-xs font-mono">
            <Upload className="w-3.5 h-3.5" />
            Upload background
            <input type="file" accept="image/*" className="hidden" onChange={(event) => void handleUploadBg(event.target.files?.[0])} />
          </label>
          {localConfig.bg_type === "image" && localConfig.bg_value ? (
            <img src={localConfig.bg_value} alt="Background selecionado" className="w-full h-24 object-cover rounded-lg border border-outline-variant" />
          ) : null}
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-primary">Produto</h3>
          <select
            value={localConfig.product_id || ""}
            onChange={(event) => {
              const product = products.find((item) => item.id === event.target.value);
              setLocalConfig((prev) => ({
                ...prev,
                product_id: product?.id || null,
                product_name: product?.name || null,
                product_url: product ? `/produtos/${product.id}` : prev.product_url,
                product_image_url: prev.product_image_url,
              }));
            }}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-2 text-xs font-mono"
          >
            <option value="">Selecione um produto</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>{product.name}</option>
            ))}
          </select>
          <input
            type="text"
            value={localConfig.product_url}
            onChange={(event) => setLocalConfig((prev) => ({ ...prev, product_url: event.target.value }))}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-2 text-xs font-mono"
            placeholder="/produtos/meu-produto"
          />
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-outline-variant rounded cursor-pointer text-xs font-mono">
            <Upload className="w-3.5 h-3.5" />
            Upload imagem produto
            <input type="file" accept="image/*" className="hidden" onChange={(event) => void handleUploadProductImage(event.target.files?.[0])} />
          </label>
          <label className="inline-flex items-center gap-2 px-3 py-2 border border-outline-variant rounded cursor-pointer text-xs font-mono">
            <Upload className="w-3.5 h-3.5" />
            Adicionar múltiplas
            <input type="file" accept="image/*" multiple className="hidden" onChange={(event) => void handleUploadMultipleProductImages(event.target.files)} />
          </label>
          <button
            type="button"
            onClick={handleUseProductImage}
            className="inline-flex items-center gap-2 px-3 py-2 border border-outline-variant rounded text-xs font-mono text-outline hover:text-on-surface"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Remover imagem customizada
          </button>
          <p className="text-[10px] text-outline font-mono">
            {localConfig.product_image_url
              ? "Imagem ativa: customizada do Hero."
              : "Sem imagem customizada. O Hero usa a imagem do produto selecionado."}
          </p>
          <div className="grid grid-cols-4 gap-2">
            {localConfig.product_images.map((image) => (
              <div
                key={image}
                className={`relative rounded border ${localConfig.product_image_url === image ? "border-primary" : "border-outline-variant"}`}
              >
                <button
                  type="button"
                  onClick={() => setLocalConfig((prev) => ({ ...prev, product_image_url: image }))}
                  className="block w-full"
                >
                  <img src={image} alt="Hero produto" className="w-full h-14 object-cover rounded" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveProductImage(image)}
                  className="absolute right-1 top-1 rounded bg-black/70 p-1 text-white hover:text-red-300"
                  aria-label="Remover imagem do hero"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-primary">Texto</h3>
          <input
            type="text"
            value={localConfig.headline}
            onChange={(event) => setLocalConfig((prev) => ({ ...prev, headline: event.target.value }))}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-2 text-xs font-mono"
            placeholder="Headline"
          />
          <textarea
            value={localConfig.subtext || ""}
            onChange={(event) => setLocalConfig((prev) => ({ ...prev, subtext: event.target.value }))}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-2 text-xs font-mono min-h-20"
            placeholder="Subtexto"
          />
          <input
            type="text"
            value={localConfig.cta_label || ""}
            onChange={(event) => setLocalConfig((prev) => ({ ...prev, cta_label: event.target.value }))}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-2 text-xs font-mono"
            placeholder="Shop now"
          />
          <input
            type="text"
            value={localConfig.cta_secondary_label || ""}
            onChange={(event) => setLocalConfig((prev) => ({ ...prev, cta_secondary_label: event.target.value }))}
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-2 text-xs font-mono"
            placeholder="Learn more"
          />
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[10px] font-mono">Cor do texto
              <input type="color" value={localConfig.text_color} onChange={(event) => setLocalConfig((prev) => ({ ...prev, text_color: event.target.value }))} className="w-full h-9 mt-1" />
            </label>
            <label className="text-[10px] font-mono">CTA primário fundo
              <input type="color" value={localConfig.cta_bg_color} onChange={(event) => setLocalConfig((prev) => ({ ...prev, cta_bg_color: event.target.value }))} className="w-full h-9 mt-1" />
            </label>
            <label className="text-[10px] font-mono">CTA primário texto
              <input type="color" value={localConfig.cta_text_color} onChange={(event) => setLocalConfig((prev) => ({ ...prev, cta_text_color: event.target.value }))} className="w-full h-9 mt-1" />
            </label>
            <label className="text-[10px] font-mono">CTA secundário texto
              <input type="color" value={localConfig.cta_secondary_text_color} onChange={(event) => setLocalConfig((prev) => ({ ...prev, cta_secondary_text_color: event.target.value }))} className="w-full h-9 mt-1" />
            </label>
            <label className="text-[10px] font-mono">CTA secundário fundo
              <input type="color" value={localConfig.cta_secondary_bg_color === "transparent" ? "#000000" : localConfig.cta_secondary_bg_color} onChange={(event) => setLocalConfig((prev) => ({ ...prev, cta_secondary_bg_color: event.target.value }))} className="w-full h-9 mt-1" />
            </label>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-outline-variant/40">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-mono font-bold uppercase flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? "Salvando..." : "Salvar"}
          </button>
          <span className="text-xs font-mono text-primary">{msg || errorMessage || ""}</span>
        </div>
      </div>

      <div className="border border-outline-variant bg-surface-container rounded-xl p-4">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-primary mb-3">Preview em tempo real</h3>
        <HeroBanner
          bgType={localConfig.bg_type}
          bgValue={localConfig.bg_value}
          productImageUrl={localConfig.product_image_url || selectedProduct?.image || null}
          productUrl={localConfig.product_url}
          headline={localConfig.headline}
          subtext={localConfig.subtext}
          ctaLabel={localConfig.cta_label}
          ctaSecondaryLabel={localConfig.cta_secondary_label}
          textColor={localConfig.text_color}
          ctaBgColor={localConfig.cta_bg_color}
          ctaTextColor={localConfig.cta_text_color}
          ctaSecondaryBgColor={localConfig.cta_secondary_bg_color}
          ctaSecondaryTextColor={localConfig.cta_secondary_text_color}
          currentPrice={selectedProduct?.price ?? null}
          originalPrice={selectedProduct?.originalPrice ?? null}
          productImages={[localConfig.product_image_url, ...(localConfig.product_images || []), selectedProduct?.image].filter(
            (item): item is string => Boolean(item)
          )}
          onCtaClick={(url) => {
            if (selectedProduct) selectProduct(selectedProduct);
            if (url) setView("catalog");
          }}
          onSecondaryCtaClick={(url) => {
            if (selectedProduct) selectProduct(selectedProduct);
            if (url) setView("details");
          }}
        />
      </div>
    </div>
  );
};
