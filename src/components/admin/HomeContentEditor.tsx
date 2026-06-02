import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ImagePlus, Save, Trash2, Upload } from "lucide-react";
import { Product } from "../../types";
import { useHomeConfig } from "../../hooks/useHomeConfig";

interface HomeContentEditorProps {
  products: Product[];
}

const makeId = () => crypto.randomUUID();
const featuredBenefitIcons = ["Eye", "SunMedium", "Rows3"] as const;

export const HomeContentEditor: React.FC<HomeContentEditorProps> = ({ products }) => {
  const { config, loading, errorMessage, updateConfig, uploadImage } = useHomeConfig();
  const [localConfig, setLocalConfig] = useState(config);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const updatedAtLabel = useMemo(() => {
    if (!config.updated_at) return "Nunca";
    const parsed = new Date(config.updated_at);
    if (Number.isNaN(parsed.getTime())) return "Inválido";
    return parsed.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  }, [config.updated_at]);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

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
      featured_product: localConfig.featured_product,
      home_reviews: localConfig.home_reviews,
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
        <p className="mt-2 text-[10px] font-mono text-outline">Última atualização: {updatedAtLabel} (America/Sao_Paulo)</p>
      </div>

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
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-outline font-mono uppercase">Beneficios</p>
            <button
              type="button"
              onClick={() =>
                setLocalConfig((prev) => ({
                  ...prev,
                  featured_product: {
                    ...prev.featured_product,
                    benefits: [
                      ...prev.featured_product.benefits,
                      {
                        id: makeId(),
                        icon: "Eye",
                        title: "",
                        description: "",
                      },
                    ],
                  },
                }))
              }
              className="inline-flex items-center gap-1 rounded border border-outline-variant px-2 py-1 text-[11px] font-mono"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Adicionar beneficio
            </button>
          </div>
          {localConfig.featured_product.benefits.map((benefit, index) => (
            <div key={benefit.id} className="grid gap-2 rounded-lg border border-outline-variant/50 bg-background/40 p-3 md:grid-cols-[140px_1fr_auto]">
              <select
                value={benefit.icon}
                onChange={(event) =>
                  setLocalConfig((prev) => {
                    const next = [...prev.featured_product.benefits];
                    next[index] = { ...next[index], icon: event.target.value };
                    return { ...prev, featured_product: { ...prev.featured_product, benefits: next } };
                  })
                }
                className="rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
              >
                {featuredBenefitIcons.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
              <div className="grid gap-2">
                <input
                  value={benefit.title}
                  onChange={(event) =>
                    setLocalConfig((prev) => {
                      const next = [...prev.featured_product.benefits];
                      next[index] = { ...next[index], title: event.target.value };
                      return { ...prev, featured_product: { ...prev.featured_product, benefits: next } };
                    })
                  }
                  className="w-full rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                  placeholder="Titulo do beneficio"
                />
                <textarea
                  value={benefit.description}
                  onChange={(event) =>
                    setLocalConfig((prev) => {
                      const next = [...prev.featured_product.benefits];
                      next[index] = { ...next[index], description: event.target.value };
                      return { ...prev, featured_product: { ...prev.featured_product, benefits: next } };
                    })
                  }
                  className="min-h-20 w-full rounded border border-outline-variant bg-background px-2.5 py-2 text-xs"
                  placeholder="Descricao do beneficio"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setLocalConfig((prev) => ({
                    ...prev,
                    featured_product: {
                      ...prev.featured_product,
                      benefits: prev.featured_product.benefits.filter((_, itemIndex) => itemIndex !== index),
                    },
                  }))
                }
                className="h-fit rounded border border-outline-variant px-2 py-2 text-red-400"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
};
