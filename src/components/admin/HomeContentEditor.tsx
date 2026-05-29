import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, GripVertical, ImagePlus, Plus, Save, Trash2, Upload } from "lucide-react";
import { Product } from "../../types";
import { useHomeConfig } from "../../hooks/useHomeConfig";

interface HomeContentEditorProps {
  products: Product[];
}

const makeId = () => crypto.randomUUID();

const emptyProductGallery = { images: [], hover_image: "", setup_image: "" };

const normalizeProductGallery = (value: any) => ({
  images: Array.isArray(value?.images) ? value.images.filter((item: unknown) => typeof item === "string") : [],
  hover_image: typeof value?.hover_image === "string" ? value.hover_image : "",
  setup_image: typeof value?.setup_image === "string" ? value.setup_image : "",
});

export const HomeContentEditor: React.FC<HomeContentEditorProps> = ({ products }) => {
  const { config, loading, errorMessage, updateConfig, uploadImage } = useHomeConfig();
  const [localConfig, setLocalConfig] = useState(config);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  useEffect(() => {
    if (!selectedProductId && products.length > 0) setSelectedProductId(products[0].id);
  }, [products, selectedProductId]);

  const selectedProductOverride = useMemo(() => {
    if (!selectedProductId) return null;
    return normalizeProductGallery(localConfig.product_gallery[selectedProductId] || emptyProductGallery);
  }, [localConfig.product_gallery, selectedProductId]);

  const showMessage = (value: string) => {
    setMessage(value);
    setTimeout(() => setMessage(null), 2500);
  };

  const handleUpload = async (file: File | undefined, folder: string, onSuccess: (url: string) => void) => {
    if (!file) return;
    const url = await uploadImage(file, folder);
    if (!url) {
      showMessage("Falha no upload da imagem.");
      return;
    }
    onSuccess(url);
  };

  const saveAll = async () => {
    setSaving(true);
    const ok = await updateConfig({
      editorial_sections: localConfig.editorial_sections,
      featured_product: localConfig.featured_product,
      social_gallery: localConfig.social_gallery,
      product_gallery: localConfig.product_gallery,
    });
    setSaving(false);
    showMessage(ok ? "Home atualizada com sucesso." : "Falha ao salvar home.");
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-outline-variant bg-surface-container p-6 text-sm text-outline">
        Carregando estrutura da home...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-outline-variant bg-surface-container p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-primary">Home • Editorial</h3>
            <p className="text-xs text-outline mt-1">
              Gerencie blocos editoriais, seção carro-chefe, prova social e galeria de produtos.
            </p>
          </div>
          <button
            onClick={saveAll}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-mono font-bold text-on-primary"
          >
            <Save className="w-4 h-4" />
            {saving ? "Salvando..." : "Salvar Home"}
          </button>
        </div>
        {message ? (
          <div className="mt-3 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {message}
          </div>
        ) : null}
        {errorMessage ? <p className="mt-2 text-xs text-error">{errorMessage}</p> : null}
      </div>

      <section className="rounded-xl border border-outline-variant bg-surface-container p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-primary">Editorial Sections</h4>
          <button
            onClick={() =>
              setLocalConfig((prev) => ({
                ...prev,
                editorial_sections: [
                  ...prev.editorial_sections,
                  {
                    id: makeId(),
                    title: "Novo bloco editorial",
                    description: "Descrição curta do bloco editorial.",
                    ctaText: "Descobrir →",
                    ctaLink: "/catalog",
                    image: "",
                    displayOrder: prev.editorial_sections.length + 1,
                    size: "medium",
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1 rounded border border-outline-variant px-2.5 py-1 text-[11px] font-mono text-on-surface"
          >
            <Plus className="w-3.5 h-3.5" />
            Adicionar bloco
          </button>
        </div>

        {localConfig.editorial_sections
          .slice()
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map((section, index) => (
            <div
              key={section.id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (dragIndex === null || dragIndex === index) return;
                setLocalConfig((prev) => {
                  const list = [...prev.editorial_sections].sort((a, b) => a.displayOrder - b.displayOrder);
                  const [moved] = list.splice(dragIndex, 1);
                  list.splice(index, 0, moved);
                  return {
                    ...prev,
                    editorial_sections: list.map((item, idx) => ({ ...item, displayOrder: idx + 1 })),
                  };
                });
                setDragIndex(null);
              }}
              className="rounded-lg border border-outline-variant/60 bg-surface-container-low p-3 space-y-2"
            >
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-outline font-mono flex items-center gap-1.5">
                  <GripVertical className="w-3.5 h-3.5" />
                  Bloco #{index + 1}
                </p>
                <button
                  onClick={() =>
                    setLocalConfig((prev) => ({
                      ...prev,
                      editorial_sections: prev.editorial_sections.filter((item) => item.id !== section.id),
                    }))
                  }
                  className="rounded border border-outline-variant px-2 py-1 text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                <input
                  value={section.title}
                  onChange={(event) =>
                    setLocalConfig((prev) => ({
                      ...prev,
                      editorial_sections: prev.editorial_sections.map((item) =>
                        item.id === section.id ? { ...item, title: event.target.value } : item
                      ),
                    }))
                  }
                  className="rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                  placeholder="Título"
                />
                <select
                  value={section.size}
                  onChange={(event) =>
                    setLocalConfig((prev) => ({
                      ...prev,
                      editorial_sections: prev.editorial_sections.map((item) =>
                        item.id === section.id ? { ...item, size: event.target.value as "large" | "medium" | "small" } : item
                      ),
                    }))
                  }
                  className="rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                >
                  <option value="large">large</option>
                  <option value="medium">medium</option>
                  <option value="small">small</option>
                </select>
              </div>
              <textarea
                value={section.description}
                onChange={(event) =>
                  setLocalConfig((prev) => ({
                    ...prev,
                    editorial_sections: prev.editorial_sections.map((item) =>
                      item.id === section.id ? { ...item, description: event.target.value } : item
                    ),
                  }))
                }
                className="w-full min-h-16 rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                placeholder="Descrição"
              />
              <div className="grid gap-2 md:grid-cols-2">
                <input
                  value={section.ctaText}
                  onChange={(event) =>
                    setLocalConfig((prev) => ({
                      ...prev,
                      editorial_sections: prev.editorial_sections.map((item) =>
                        item.id === section.id ? { ...item, ctaText: event.target.value } : item
                      ),
                    }))
                  }
                  className="rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                  placeholder="CTA (ex: Explorar →)"
                />
                <input
                  value={section.ctaLink}
                  onChange={(event) =>
                    setLocalConfig((prev) => ({
                      ...prev,
                      editorial_sections: prev.editorial_sections.map((item) =>
                        item.id === section.id ? { ...item, ctaLink: event.target.value } : item
                      ),
                    }))
                  }
                  className="rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                  placeholder="Link"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={section.image}
                  onChange={(event) =>
                    setLocalConfig((prev) => ({
                      ...prev,
                      editorial_sections: prev.editorial_sections.map((item) =>
                        item.id === section.id ? { ...item, image: event.target.value } : item
                      ),
                    }))
                  }
                  className="flex-1 min-w-[220px] rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                  placeholder="URL da imagem"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant px-2.5 py-2 text-[11px] font-mono">
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(event) =>
                      void handleUpload(event.target.files?.[0], "editorial", (url) =>
                        setLocalConfig((prev) => ({
                          ...prev,
                          editorial_sections: prev.editorial_sections.map((item) =>
                            item.id === section.id ? { ...item, image: url } : item
                          ),
                        }))
                      )
                    }
                  />
                </label>
              </div>
            </div>
          ))}
      </section>

      <section className="rounded-xl border border-outline-variant bg-surface-container p-5 space-y-4">
        <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-primary">Featured Product Section</h4>
        <div className="grid gap-2 md:grid-cols-2">
          <select
            value={localConfig.featured_product.product_id || ""}
            onChange={(event) =>
              setLocalConfig((prev) => ({
                ...prev,
                featured_product: { ...prev.featured_product, product_id: event.target.value || null },
              }))
            }
            className="rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
          >
            <option value="">Selecione um produto</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </select>
          <input
            value={localConfig.featured_product.eyebrow}
            onChange={(event) =>
              setLocalConfig((prev) => ({
                ...prev,
                featured_product: { ...prev.featured_product, eyebrow: event.target.value },
              }))
            }
            className="rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
            placeholder="Eyebrow"
          />
        </div>
        <input
          value={localConfig.featured_product.title}
          onChange={(event) =>
            setLocalConfig((prev) => ({
              ...prev,
              featured_product: { ...prev.featured_product, title: event.target.value },
            }))
          }
          className="w-full rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
          placeholder="Titulo da secao"
        />
        <textarea
          value={localConfig.featured_product.description}
          onChange={(event) =>
            setLocalConfig((prev) => ({
              ...prev,
              featured_product: { ...prev.featured_product, description: event.target.value },
            }))
          }
          className="w-full min-h-20 rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
          placeholder="Descricao curta"
        />
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={localConfig.featured_product.main_image}
            onChange={(event) =>
              setLocalConfig((prev) => ({
                ...prev,
                featured_product: { ...prev.featured_product, main_image: event.target.value },
              }))
            }
            className="flex-1 min-w-[220px] rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
            placeholder="Imagem principal opcional (vazio usa imagem do produto)"
          />
          <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant px-2.5 py-2 text-[11px] font-mono">
            <Upload className="w-3.5 h-3.5" />
            Upload
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) =>
                void handleUpload(event.target.files?.[0], "featured", (url) =>
                  setLocalConfig((prev) => ({
                    ...prev,
                    featured_product: { ...prev.featured_product, main_image: url },
                  }))
                )
              }
            />
          </label>
          <button
            type="button"
            onClick={() =>
              setLocalConfig((prev) => ({
                ...prev,
                featured_product: { ...prev.featured_product, main_image: "" },
              }))
            }
            className="rounded border border-outline-variant px-2.5 py-2 text-[11px] font-mono text-outline"
          >
            Usar imagem do produto
          </button>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-outline font-mono uppercase">Imagens secundarias</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setLocalConfig((prev) => ({
                    ...prev,
                    featured_product: {
                      ...prev.featured_product,
                      secondary_images: [...prev.featured_product.secondary_images, ""],
                    },
                  }))
                }
                className="inline-flex items-center gap-1 rounded border border-outline-variant px-2 py-1 text-[11px] font-mono"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Adicionar imagem
              </button>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant px-2 py-1 text-[11px] font-mono">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) =>
                    void handleUpload(event.target.files?.[0], "featured", (url) =>
                      setLocalConfig((prev) => ({
                        ...prev,
                        featured_product: {
                          ...prev.featured_product,
                          secondary_images: [...prev.featured_product.secondary_images, url],
                        },
                      }))
                    )
                  }
                />
              </label>
            </div>
          </div>
              {localConfig.featured_product.secondary_images.map((image, index) => (
            <div key={`${image}-${index}`} className="flex flex-wrap items-center gap-2 rounded-lg border border-outline-variant/50 bg-background/40 p-2">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded bg-background">
                {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : null}
              </div>
              <input
                value={image}
                onChange={(event) =>
                  setLocalConfig((prev) => {
                    const next = [...prev.featured_product.secondary_images];
                    next[index] = event.target.value;
                    return { ...prev, featured_product: { ...prev.featured_product, secondary_images: next } };
                  })
                }
                className="min-w-[220px] flex-1 rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                placeholder="URL da imagem secundaria"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant px-2.5 py-2 text-[11px] font-mono">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) =>
                    void handleUpload(event.target.files?.[0], "featured", (url) =>
                      setLocalConfig((prev) => {
                        const next = [...prev.featured_product.secondary_images];
                        next[index] = url;
                        return { ...prev, featured_product: { ...prev.featured_product, secondary_images: next } };
                      })
                    )
                  }
                />
              </label>
              <button
                type="button"
                onClick={() =>
                  setLocalConfig((prev) => ({
                    ...prev,
                    featured_product: {
                      ...prev.featured_product,
                      secondary_images: prev.featured_product.secondary_images.filter((_, itemIndex) => itemIndex !== index),
                    },
                  }))
                }
                className="rounded border border-outline-variant px-2 text-red-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-outline-variant bg-surface-container p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-primary">Social Proof Gallery</h4>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                setLocalConfig((prev) => ({
                  ...prev,
                  social_gallery: [...prev.social_gallery, { id: makeId(), image: "", caption: "" }],
                }))
              }
              className="inline-flex items-center gap-1 rounded border border-outline-variant px-2.5 py-1 text-[11px] font-mono"
            >
              <Plus className="w-3.5 h-3.5" />
              URL
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant px-2.5 py-1 text-[11px] font-mono">
              <Upload className="w-3.5 h-3.5" />
              Upload imagem
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) =>
                  void handleUpload(event.target.files?.[0], "social", (url) =>
                    setLocalConfig((prev) => ({
                      ...prev,
                      social_gallery: [...prev.social_gallery, { id: makeId(), image: url, caption: "" }],
                    }))
                  )
                }
              />
            </label>
          </div>
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          {localConfig.social_gallery.map((item) => (
            <div key={item.id} className="flex gap-2 rounded-lg border border-outline-variant/60 bg-surface-container-low p-2">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded bg-background">
                {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex gap-2">
                  <input
                    value={item.image}
                    onChange={(event) =>
                      setLocalConfig((prev) => ({
                        ...prev,
                        social_gallery: prev.social_gallery.map((galleryItem) =>
                          galleryItem.id === item.id ? { ...galleryItem, image: event.target.value } : galleryItem
                        ),
                      }))
                    }
                    className="min-w-0 flex-1 rounded border border-outline-variant bg-background px-2 py-1.5 text-xs"
                    placeholder="URL da imagem"
                  />
                  <label className="inline-flex cursor-pointer items-center rounded border border-outline-variant px-2 text-outline">
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) =>
                        void handleUpload(event.target.files?.[0], "social", (url) =>
                          setLocalConfig((prev) => ({
                            ...prev,
                            social_gallery: prev.social_gallery.map((galleryItem) =>
                              galleryItem.id === item.id ? { ...galleryItem, image: url } : galleryItem
                            ),
                          }))
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setLocalConfig((prev) => ({
                        ...prev,
                        social_gallery: prev.social_gallery.filter((galleryItem) => galleryItem.id !== item.id),
                      }))
                    }
                    className="rounded border border-outline-variant px-2 text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  value={item.caption}
                  onChange={(event) =>
                    setLocalConfig((prev) => ({
                      ...prev,
                      social_gallery: prev.social_gallery.map((galleryItem) =>
                        galleryItem.id === item.id ? { ...galleryItem, caption: event.target.value } : galleryItem
                      ),
                    }))
                  }
                  className="w-full rounded border border-outline-variant bg-background px-2 py-1.5 text-xs"
                  placeholder="Legenda"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-outline-variant bg-surface-container p-5 space-y-4">
        <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-primary">Product Gallery (Home)</h4>
        <select
          value={selectedProductId}
          onChange={(event) => setSelectedProductId(event.target.value)}
          className="rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
        >
          {products.map((product) => (
            <option key={product.id} value={product.id}>
              {product.name}
            </option>
          ))}
        </select>
        {selectedProductId && selectedProductOverride ? (
          <div className="space-y-3 rounded-lg border border-outline-variant/60 bg-surface-container-low p-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={selectedProductOverride.hover_image}
                onChange={(event) =>
                  setLocalConfig((prev) => ({
                    ...prev,
                    product_gallery: {
                      ...prev.product_gallery,
                      [selectedProductId]: { ...selectedProductOverride, hover_image: event.target.value },
                    },
                  }))
                }
                className="flex-1 min-w-[220px] rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                placeholder="Hover image"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant px-2.5 py-2 text-[11px] font-mono">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) =>
                    void handleUpload(event.target.files?.[0], "product-gallery", (url) =>
                      setLocalConfig((prev) => ({
                        ...prev,
                        product_gallery: {
                          ...prev.product_gallery,
                          [selectedProductId]: { ...selectedProductOverride, hover_image: url },
                        },
                      }))
                    )
                  }
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={selectedProductOverride.setup_image}
                onChange={(event) =>
                  setLocalConfig((prev) => ({
                    ...prev,
                    product_gallery: {
                      ...prev.product_gallery,
                      [selectedProductId]: { ...selectedProductOverride, setup_image: event.target.value },
                    },
                  }))
                }
                className="flex-1 min-w-[220px] rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                placeholder="Setup image"
              />
              <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant px-2.5 py-2 text-[11px] font-mono">
                <Upload className="w-3.5 h-3.5" />
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) =>
                    void handleUpload(event.target.files?.[0], "product-gallery", (url) =>
                      setLocalConfig((prev) => ({
                        ...prev,
                        product_gallery: {
                          ...prev.product_gallery,
                          [selectedProductId]: { ...selectedProductOverride, setup_image: url },
                        },
                      }))
                    )
                  }
                />
              </label>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-outline font-mono uppercase">Imagens secundarias</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLocalConfig((prev) => ({
                        ...prev,
                        product_gallery: {
                          ...prev.product_gallery,
                          [selectedProductId]: {
                            ...selectedProductOverride,
                            images: [...selectedProductOverride.images, ""],
                          },
                        },
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded border border-outline-variant px-2 py-1 text-[11px] font-mono"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Adicionar imagem
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant px-2 py-1 text-[11px] font-mono">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) =>
                        void handleUpload(event.target.files?.[0], "product-gallery", (url) =>
                          setLocalConfig((prev) => ({
                            ...prev,
                            product_gallery: {
                              ...prev.product_gallery,
                              [selectedProductId]: {
                                ...selectedProductOverride,
                                images: [...selectedProductOverride.images, url],
                              },
                            },
                          }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>
              {selectedProductOverride.images.map((image, index) => (
                <div key={`${image}-${index}`} className="flex flex-wrap items-center gap-2 rounded-lg border border-outline-variant/50 bg-background/40 p-2">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded bg-background">
                    {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : null}
                  </div>
                  <input
                    value={image}
                    onChange={(event) =>
                      setLocalConfig((prev) => {
                        const next = [...selectedProductOverride.images];
                        next[index] = event.target.value;
                        return {
                          ...prev,
                          product_gallery: {
                            ...prev.product_gallery,
                            [selectedProductId]: { ...selectedProductOverride, images: next },
                          },
                        };
                      })
                    }
                    className="min-w-[220px] flex-1 rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                    placeholder="URL da imagem"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-outline-variant px-2.5 py-2 text-[11px] font-mono">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) =>
                        void handleUpload(event.target.files?.[0], "product-gallery", (url) =>
                          setLocalConfig((prev) => {
                            const current = normalizeProductGallery(prev.product_gallery[selectedProductId]);
                            const next = [...current.images];
                            next[index] = url;
                            return {
                              ...prev,
                              product_gallery: {
                                ...prev.product_gallery,
                                [selectedProductId]: { ...current, images: next },
                              },
                            };
                          })
                        )
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setLocalConfig((prev) => ({
                        ...prev,
                        product_gallery: {
                          ...prev.product_gallery,
                          [selectedProductId]: {
                            ...selectedProductOverride,
                            images: selectedProductOverride.images.filter((_, itemIndex) => itemIndex !== index),
                          },
                        },
                      }))
                    }
                    className="rounded border border-outline-variant px-2 text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
};
