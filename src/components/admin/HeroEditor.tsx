import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Eye, Trash2, Upload } from "lucide-react";
import { useHeroConfig } from "../../hooks/useHeroConfig";
import { useApp } from "../../context";
import { productPath } from "../../lib/routes";
import { HeroConfig, HeroSlide } from "../../types";
import { HeroBanner } from "../HeroBanner";

interface SlideDraft extends HeroSlide {
  enabled: boolean;
}

const MAX_ITEMS = 3;

function createEmptySlide(index: number): SlideDraft {
  return {
    id: `slide-${index + 1}`,
    enabled: index === 0,
    bg_type: "color",
    bg_value: "#1832d4",
    product_id: null,
    product_name: null,
    product_url: "/",
    product_image_url: null,
    product_images: [],
    headline: "Novo Hero",
    subtext: "Subtexto",
    cta_label: "Comprar agora",
    cta_secondary_label: "Ver detalhes",
    text_color: "#ffffff",
    cta_bg_color: "#1A5335",
    cta_text_color: "#ffffff",
    cta_secondary_bg_color: "rgba(255,255,255,0.06)",
    cta_secondary_text_color: "rgba(255,255,255,0.84)",
  };
}

export const HeroEditor: React.FC = () => {
  const { products, setView, selectProduct } = useApp();
  const { config, updateConfig, uploadBgImage, uploadProductImage, errorMessage } = useHeroConfig();
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<number[]>([0]);
  const [slides, setSlides] = useState<SlideDraft[]>(Array.from({ length: MAX_ITEMS }, (_, index) => createEmptySlide(index)));
  const updatedAtLabel = useMemo(() => {
    if (!config.updated_at) return "Nunca";
    const parsed = new Date(config.updated_at);
    if (Number.isNaN(parsed.getTime())) return "Inválido";
    return parsed.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  }, [config.updated_at]);

  useEffect(() => {
    const source = (config.hero_items || []).slice(0, MAX_ITEMS);
    const next = Array.from({ length: MAX_ITEMS }, (_, index) => {
      const found = source[index];
      if (!found) return createEmptySlide(index);
      return { ...createEmptySlide(index), ...found, enabled: true };
    });
    if (!next.some((item) => item.enabled)) next[0].enabled = true;
    setSlides(next);
  }, [config]);

  const activeSlides = useMemo(() => slides.filter((slide) => slide.enabled).slice(0, MAX_ITEMS), [slides]);

  const updateSlide = (index: number, patch: Partial<SlideDraft>) => {
    setSlides((prev) => prev.map((slide, i) => (i === index ? { ...slide, ...patch } : slide)));
  };

  const handleUploadBg = async (index: number, file?: File) => {
    if (!file) return;
    const localPreview = URL.createObjectURL(file);
    updateSlide(index, { bg_type: "image", bg_value: localPreview });
    const uploaded = await uploadBgImage(file);
    if (!uploaded) {
      setMsg("Falha no upload do background.");
      return;
    }
    updateSlide(index, { bg_type: "image", bg_value: uploaded });
  };

  const handleUploadProductImage = async (index: number, file?: File) => {
    if (!file) return;
    const localPreview = URL.createObjectURL(file);
    updateSlide(index, { product_image_url: localPreview, product_images: [localPreview] });
    const uploaded = await uploadProductImage(file);
    if (!uploaded) {
      setMsg("Falha no upload da imagem do produto.");
      return;
    }
    updateSlide(index, { product_image_url: uploaded, product_images: [uploaded] });
  };

  const handleRemoveSlide = (index: number) => {
    setSlides((prev) => prev.map((slide, i) => {
      if (i !== index) return slide;
      const reset = createEmptySlide(index);
      return { ...reset, enabled: false };
    }));
  };

  const handleSave = async () => {
    const payloadItems = activeSlides.map(({ enabled: _enabled, ...slide }, index) => ({
      ...slide,
      id: slide.id || `slide-${index + 1}`,
      product_url: slide.product_url || "/",
      product_images: (slide.product_images || []).filter(Boolean),
    }));

    if (payloadItems.length === 0) {
      setMsg("Ative pelo menos 1 bloco do Hero antes de salvar.");
      return;
    }

    setSaving(true);
    const lead = payloadItems[0];
    const partial: Partial<HeroConfig> = {
      ...lead,
      hero_items: payloadItems,
    };
    const ok = await updateConfig(partial);
    setSaving(false);
    setMsg(ok ? "Hero carrossel salvo com sucesso." : "Falha ao salvar Hero.");
    setTimeout(() => setMsg(null), 3000);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className="border border-outline-variant bg-surface-container rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-primary">Hero Carousel (ate 3 itens)</h3>
          <span className="text-[10px] font-mono text-outline">Ativos: {activeSlides.length}/3</span>
        </div>

        {slides.map((slide, index) => {
          const isOpen = expanded.includes(index);
          const selectedProduct = products.find((item) => item.id === slide.product_id) || null;
          return (
            <div key={slide.id} className="rounded-xl border border-outline-variant/60 bg-surface-container-low">
              <div className="px-3 py-2.5 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index])}
                  className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-on-surface"
                >
                  {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  Bloco {index + 1} {slide.enabled ? "(Ativo)" : "(Inativo)"}
                </button>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSlide(index, { enabled: !slide.enabled })}
                    className={`px-2.5 py-1 rounded text-[10px] font-mono border ${slide.enabled ? "border-green-600/40 text-green-400" : "border-outline-variant text-outline"}`}
                  >
                    {slide.enabled ? "Desativar" : "Ativar"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlide(index)}
                    className="px-2.5 py-1 rounded text-[10px] font-mono border border-outline-variant text-outline hover:text-red-400"
                  >
                    <Trash2 className="w-3 h-3 inline mr-1" />Excluir
                  </button>
                </div>
              </div>

              {isOpen && (
                <div className="px-3 pb-3 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={slide.headline}
                      onChange={(event) => updateSlide(index, { headline: event.target.value })}
                      className="w-full bg-surface-container border border-outline-variant rounded-lg p-2 text-xs font-mono"
                      placeholder="Headline"
                    />
                    <input
                      type="text"
                      value={slide.subtext || ""}
                      onChange={(event) => updateSlide(index, { subtext: event.target.value })}
                      className="w-full bg-surface-container border border-outline-variant rounded-lg p-2 text-xs font-mono"
                      placeholder="Subtexto"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={slide.cta_label || ""}
                      onChange={(event) => updateSlide(index, { cta_label: event.target.value })}
                      className="w-full bg-surface-container border border-outline-variant rounded-lg p-2 text-xs font-mono"
                      placeholder="CTA principal"
                    />
                    <input
                      type="text"
                      value={slide.cta_secondary_label || ""}
                      onChange={(event) => updateSlide(index, { cta_secondary_label: event.target.value })}
                      className="w-full bg-surface-container border border-outline-variant rounded-lg p-2 text-xs font-mono"
                      placeholder="CTA secundario"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <select
                      value={slide.product_id || ""}
                      onChange={(event) => {
                        const product = products.find((item) => item.id === event.target.value);
                        updateSlide(index, {
                          product_id: product?.id || null,
                          product_name: product?.name || null,
                          product_url: product ? productPath(product) : "/",
                          product_image_url: product?.image || slide.product_image_url,
                        });
                      }}
                      className="w-full bg-surface-container border border-outline-variant rounded-lg p-2 text-xs font-mono"
                    >
                      <option value="">Selecione produto</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>{product.name}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={slide.product_url}
                      onChange={(event) => updateSlide(index, { product_url: event.target.value })}
                      className="w-full bg-surface-container border border-outline-variant rounded-lg p-2 text-xs font-mono"
                      placeholder="/produto/id"
                    />
                    <select
                      value={slide.bg_type}
                      onChange={(event) => updateSlide(index, { bg_type: event.target.value as "image" | "color" })}
                      className="w-full bg-surface-container border border-outline-variant rounded-lg p-2 text-xs font-mono"
                    >
                      <option value="color">Background Cor</option>
                      <option value="image">Background Imagem</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-end">
                    <label className="text-[10px] font-mono">Cor de fundo
                      <input type="color" value={slide.bg_type === "color" ? slide.bg_value : "#1832d4"} onChange={(event) => updateSlide(index, { bg_value: event.target.value, bg_type: "color" })} className="w-full h-9 mt-1" />
                    </label>
                    <label className="text-[10px] font-mono">Cor CTA primario
                      <input type="color" value={slide.cta_bg_color || "#1A5335"} onChange={(event) => updateSlide(index, { cta_bg_color: event.target.value })} className="w-full h-9 mt-1" />
                    </label>
                    <label className="text-[10px] font-mono">Cor texto CTA
                      <input type="color" value={slide.cta_text_color || "#ffffff"} onChange={(event) => updateSlide(index, { cta_text_color: event.target.value })} className="w-full h-9 mt-1" />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 px-3 py-2 border border-outline-variant rounded cursor-pointer text-xs font-mono">
                      <Upload className="w-3.5 h-3.5" /> Upload background
                      <input type="file" accept="image/*" className="hidden" onChange={(event) => void handleUploadBg(index, event.target.files?.[0])} />
                    </label>
                    <label className="inline-flex items-center gap-2 px-3 py-2 border border-outline-variant rounded cursor-pointer text-xs font-mono">
                      <Upload className="w-3.5 h-3.5" /> Upload produto
                      <input type="file" accept="image/*" className="hidden" onChange={(event) => void handleUploadProductImage(index, event.target.files?.[0])} />
                    </label>
                  </div>

                  <div className="rounded-lg border border-outline-variant/50 p-2 bg-background/30">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[10px] font-mono text-outline uppercase">Preview bloco {index + 1}</p>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedProduct) selectProduct(selectedProduct);
                          setView(selectedProduct ? "details" : "catalog");
                        }}
                        className="text-[10px] border border-outline-variant rounded px-2 py-1 font-mono"
                      >
                        <Eye className="w-3 h-3 inline mr-1" />Abrir produto
                      </button>
                    </div>
                    <HeroBanner
                      bgType={slide.bg_type}
                      bgValue={slide.bg_value}
                      productImageUrl={slide.product_image_url || selectedProduct?.image || null}
                      productUrl={slide.product_url}
                      headline={slide.headline}
                      subtext={slide.subtext}
                      ctaLabel={slide.cta_label}
                      ctaSecondaryLabel={slide.cta_secondary_label}
                      textColor={slide.text_color}
                      ctaBgColor={slide.cta_bg_color}
                      ctaTextColor={slide.cta_text_color}
                      ctaSecondaryBgColor={slide.cta_secondary_bg_color}
                      ctaSecondaryTextColor={slide.cta_secondary_text_color}
                      currentPrice={selectedProduct?.price ?? null}
                      originalPrice={selectedProduct?.originalPrice ?? null}
                      productImages={[slide.product_image_url, ...(slide.product_images || []), selectedProduct?.image].filter((item): item is string => Boolean(item))}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}

        <div className="flex items-center justify-between pt-2 border-t border-outline-variant/40">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-mono font-bold uppercase flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? "Salvando..." : "Salvar carousel"}
          </button>
          <div className="text-right">
            <span className="text-xs font-mono text-primary block">{msg || errorMessage || ""}</span>
            <span className="text-[10px] font-mono text-outline block mt-1">Última atualização: {updatedAtLabel} (America/Sao_Paulo)</span>
          </div>
        </div>
      </div>

      <div className="border border-outline-variant bg-surface-container rounded-xl p-4">
        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-primary mb-3">Preview Hero completo</h3>
        <HeroBanner
          bgType={config.bg_type}
          bgValue={config.bg_value}
          productImageUrl={config.product_image_url}
          productUrl={config.product_url}
          headline={config.headline}
          slides={activeSlides.map(({ enabled, ...slide }) => slide)}
          subtext={config.subtext}
          ctaLabel={config.cta_label}
          ctaSecondaryLabel={config.cta_secondary_label}
          textColor={config.text_color}
          ctaBgColor={config.cta_bg_color}
          ctaTextColor={config.cta_text_color}
          ctaSecondaryBgColor={config.cta_secondary_bg_color}
          ctaSecondaryTextColor={config.cta_secondary_text_color}
          onCtaClick={(url) => {
            const linkedByUrl = products.find((p) => url.includes(String(p.id)));
            if (linkedByUrl) selectProduct(linkedByUrl);
            setView(linkedByUrl ? "details" : "catalog");
          }}
          onSecondaryCtaClick={(url) => {
            const linkedByUrl = products.find((p) => url.includes(String(p.id)));
            if (linkedByUrl) selectProduct(linkedByUrl);
            setView(linkedByUrl ? "details" : "catalog");
          }}
        />
      </div>
    </div>
  );
};
