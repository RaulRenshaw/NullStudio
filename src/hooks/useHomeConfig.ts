import { useCallback, useEffect, useState } from "react";
import { EditorialSection, HomePageConfig } from "../types";
import { supabase } from "../lib/supabase";

const HOME_CONFIG_ID = "00000000-0000-0000-0000-000000000002";
const STORAGE_KEY = "void_home_config";
const HERO_BUCKET = "products";

const defaultEditorialSections: EditorialSection[] = [
  {
    id: "ed-large-1",
    title: "Seu setup em qualquer lugar",
    description: "Acessórios leves e funcionais para trabalho híbrido com estética limpa e foco total em produtividade.",
    ctaText: "Ver coleção →",
    ctaLink: "/catalog",
    image: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?auto=format&fit=crop&w=1800&q=80",
    displayOrder: 1,
    size: "large",
  },
  {
    id: "ed-medium-1",
    title: "Cor, conforto e personalidade",
    description: "Periféricos compactos que combinam com uma mesa criativa sem perder eficiência.",
    ctaText: "Conhecer →",
    ctaLink: "/catalog",
    image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1400&q=80",
    displayOrder: 2,
    size: "small",
  },
  {
    id: "ed-small-1",
    title: "Trabalhe na sua zona de conforto",
    description: "Mouses ergonômicos pensados para longas jornadas com mais precisão e menos esforço.",
    ctaText: "Explorar →",
    ctaLink: "/catalog",
    image: "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?auto=format&fit=crop&w=1400&q=80",
    displayOrder: 3,
    size: "medium",
  },
];

const defaultHomeConfig: HomePageConfig = {
  id: HOME_CONFIG_ID,
  category_cards: [],
  editorial_sections: defaultEditorialSections,
  featured_product: {
    product_id: null,
    eyebrow: "Produto Carro-Chefe",
    title: "Iluminação de precisão para setup premium",
    description:
      "Design óptico assimétrico para reduzir reflexo e elevar conforto em sessões longas. Estética clean, construção sólida e ajuste fino de temperatura.",
    main_image: "https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=1800&q=80",
    secondary_images: [
      "https://images.unsplash.com/photo-1598550476439-6847785fcea6?auto=format&fit=crop&w=1800&q=80",
      "https://images.unsplash.com/photo-1518773553398-650c184e0bb3?auto=format&fit=crop&w=1800&q=80",
      "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?auto=format&fit=crop&w=1800&q=80",
    ],
    benefits: [
      {
        id: "benefit-1",
        icon: "Eye",
        title: "Zero Reflexo na Tela",
        description: "Distribuição óptica precisa para reduzir brilho direto no monitor.",
      },
      {
        id: "benefit-2",
        icon: "SunMedium",
        title: "Controle de Temperatura",
        description: "Ajuste do branco frio ao tom quente para qualquer ambiente.",
      },
      {
        id: "benefit-3",
        icon: "Rows3",
        title: "Mais Espaço Livre",
        description: "Fixação superior que mantém o desk limpo e funcional.",
      },
    ],
  },
  social_gallery: [
    {
      id: "social-1",
      image: "https://images.unsplash.com/photo-1545235617-7a424c1a60cc?auto=format&fit=crop&w=1400&q=80",
      caption: "Setup clean com luz indireta",
    },
    {
      id: "social-2",
      image: "https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1400&q=80",
      caption: "Mesa minimalista com periféricos premium",
    },
    {
      id: "social-3",
      image: "https://images.unsplash.com/photo-1593305841991-05c297ba4575?auto=format&fit=crop&w=1400&q=80",
      caption: "Iluminação ambiente de alta fidelidade",
    },
    {
      id: "social-4",
      image: "https://images.unsplash.com/photo-1517430816045-df4b7de11d1d?auto=format&fit=crop&w=1400&q=80",
      caption: "Desk setup com acabamento premium",
    },
    {
      id: "social-5",
      image: "https://images.unsplash.com/photo-1579370318443-8da816457a14?auto=format&fit=crop&w=1400&q=80",
      caption: "Produtividade e estética no mesmo espaço",
    },
    {
      id: "social-6",
      image: "https://images.unsplash.com/photo-1618761714954-0b8cd0026356?auto=format&fit=crop&w=1400&q=80",
      caption: "Comunidade VOID em setups reais",
    },
  ],
  home_reviews: [
    {
      id: "review-1",
      name: "Lucas M.",
      role: "Gamer competitivo",
      rating: 5,
      text: "Entrega rápida e qualidade acima do esperado. Setup ficou impecável.",
    },
    {
      id: "review-2",
      name: "Fernanda A.",
      role: "Criadora de conteúdo",
      rating: 5,
      text: "Os produtos chegaram muito bem embalados e o acabamento é premium mesmo.",
    },
  ],
  product_gallery: {},
  updated_at: null,
};

function normalizeEditorialSections(raw: any): EditorialSection[] {
  if (!Array.isArray(raw)) return defaultEditorialSections;
  return raw
    .map((item) => ({
      id: String(item?.id || crypto.randomUUID()),
      title: String(item?.title || ""),
      description: String(item?.description || ""),
      ctaText: String(item?.ctaText || item?.cta_text || "Descobrir →"),
      ctaLink: String(item?.ctaLink || item?.cta_link || "/catalog"),
      image: String(item?.image || ""),
      displayOrder: Number(item?.displayOrder ?? item?.display_order ?? 0),
      size: item?.size === "large" || item?.size === "small" ? item.size : "medium",
    }))
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

function normalizeProductGallery(raw: any): HomePageConfig["product_gallery"] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return defaultHomeConfig.product_gallery;
  return Object.fromEntries(
    Object.entries(raw).map(([productId, value]: [string, any]) => [
      productId,
      {
        images: Array.isArray(value?.images)
          ? value.images.filter((item: unknown): item is string => typeof item === "string" && Boolean(item.trim()))
          : [],
        hover_image: typeof value?.hover_image === "string" ? value.hover_image : "",
        setup_image: typeof value?.setup_image === "string" ? value.setup_image : "",
        featured_image: typeof value?.featured_image === "string" ? value.featured_image : "",
        hover_video: typeof value?.hover_video === "string" ? value.hover_video : "",
      },
    ])
  );
}

function normalizeFeaturedBenefits(raw: any): HomePageConfig["featured_product"]["benefits"] {
  if (!Array.isArray(raw)) return defaultHomeConfig.featured_product.benefits;
  return raw.map((item) => ({
    id: String(item?.id || crypto.randomUUID()),
    icon: String(item?.icon || "Eye"),
    title: String(item?.title || ""),
    description: String(item?.description || ""),
  }));
}

function normalizeConfig(raw: any): HomePageConfig {
  return {
    id: raw?.id || HOME_CONFIG_ID,
    category_cards: Array.isArray(raw?.category_cards) ? raw.category_cards : [],
    editorial_sections: normalizeEditorialSections(raw?.editorial_sections),
    featured_product: {
      ...defaultHomeConfig.featured_product,
      ...(raw?.featured_product || {}),
      secondary_images: Array.isArray(raw?.featured_product?.secondary_images)
        ? raw.featured_product.secondary_images.filter((item: unknown) => typeof item === "string")
        : defaultHomeConfig.featured_product.secondary_images,
      benefits: normalizeFeaturedBenefits(raw?.featured_product?.benefits),
    },
    social_gallery: Array.isArray(raw?.social_gallery) ? raw.social_gallery : defaultHomeConfig.social_gallery,
    home_reviews: Array.isArray(raw?.home_reviews)
      ? raw.home_reviews.map((item: any) => ({
          id: String(item?.id || crypto.randomUUID()),
          name: String(item?.name || ""),
          role: String(item?.role || ""),
          rating: Math.min(5, Math.max(1, Number(item?.rating || 5))),
          text: String(item?.text || ""),
        }))
      : defaultHomeConfig.home_reviews,
    product_gallery: normalizeProductGallery(raw?.product_gallery),
    updated_at: raw?.updated_at ?? null,
  };
}

function saveLocal(config: HomePageConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch (_) {}
}

function readLocal(): HomePageConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultHomeConfig;
    return normalizeConfig(JSON.parse(raw));
  } catch (_) {
    return defaultHomeConfig;
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Falha ao processar imagem."));
    };
    reader.onerror = () => reject(new Error("Falha ao ler imagem."));
    reader.readAsDataURL(file);
  });
}

async function fetchEditorialSectionsFromSupabase(): Promise<EditorialSection[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("editorial_sections")
    .select("id, title, description, cta_text, cta_link, image, display_order, size")
    .order("display_order", { ascending: true });
  if (error) return null;
  return normalizeEditorialSections(
    (data || []).map((item) => ({
      ...item,
      ctaText: item.cta_text,
      ctaLink: item.cta_link,
      displayOrder: item.display_order,
    }))
  );
}

async function syncEditorialSectionsToSupabase(editorialSections: EditorialSection[]): Promise<boolean> {
  if (!supabase) return false;

  const normalized = editorialSections.map((item, index) => ({
    id: item.id,
    title: item.title,
    description: item.description,
    cta_text: item.ctaText,
    cta_link: item.ctaLink,
    image: item.image,
    display_order: index + 1,
    size: item.size,
  }));

  if (!normalized.length) {
    const { error } = await supabase.from("editorial_sections").delete().neq("id", "");
    return !error;
  }

  const { error: upsertError } = await supabase.from("editorial_sections").upsert(normalized, { onConflict: "id" });
  if (upsertError) return false;

  const ids = normalized.map((item) => item.id);
  if (!ids.length) return true;

  const { error: deleteError } = await supabase
    .from("editorial_sections")
    .delete()
    .not("id", "in", `(${ids.map((id) => `"${id}"`).join(",")})`);
  return !deleteError;
}

export function useHomeConfig() {
  const [config, setConfig] = useState<HomePageConfig>(defaultHomeConfig);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchConfig = useCallback(async () => {
    if (!supabase) {
      setConfig(readLocal());
      setLoading(false);
      return;
    }

    const [configResult, editorialSections] = await Promise.all([
      supabase.from("home_config").select("*").eq("id", HOME_CONFIG_ID).maybeSingle(),
      fetchEditorialSectionsFromSupabase(),
    ]);

    if (!configResult.error && configResult.data) {
      const normalized = normalizeConfig({
        ...configResult.data,
        editorial_sections: editorialSections || configResult.data.editorial_sections,
      });
      setConfig(normalized);
      saveLocal(normalized);
      setErrorMessage(null);
      setLoading(false);
      return;
    }

    const local = readLocal();
    if (editorialSections?.length) {
      local.editorial_sections = editorialSections;
    }
    setConfig(local);
    if (configResult.error?.code === "PGRST205") {
      setErrorMessage("Tabela public.home_config não encontrada. Aplique a migration.");
    } else {
      setErrorMessage(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchConfig();
  }, [fetchConfig]);

  const updateConfig = useCallback(
    async (partial: Partial<Omit<HomePageConfig, "id">>) => {
      const nextPayload = normalizeConfig({
        ...config,
        ...partial,
        id: HOME_CONFIG_ID,
      });

      setConfig(nextPayload);
      saveLocal(nextPayload);

      if (!supabase) return true;

      const { error } = await supabase.from("home_config").upsert(
        {
          id: HOME_CONFIG_ID,
          featured_product: nextPayload.featured_product,
          social_gallery: nextPayload.social_gallery,
          home_reviews: nextPayload.home_reviews,
          product_gallery: nextPayload.product_gallery,
          category_cards: nextPayload.category_cards,
          editorial_sections: nextPayload.editorial_sections,
        },
        { onConflict: "id" }
      );
      if (error) {
        setErrorMessage(error.message || "Falha ao salvar configuração da home.");
        return false;
      }

      const editorialOk = await syncEditorialSectionsToSupabase(nextPayload.editorial_sections);
      if (!editorialOk) {
        setErrorMessage("Falha ao sincronizar editorial_sections.");
        return false;
      }

      setErrorMessage(null);
      return true;
    },
    [config]
  );

  const uploadImage = useCallback(async (file: File, folder = "general") => {
    if (!file) return null;
    if (!supabase) return readFileAsDataUrl(file);

    const extension = file.name.split(".").pop() || "png";
    const filePath = `home/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${extension}`;
    const upload = await supabase.storage.from(HERO_BUCKET).upload(filePath, file, { upsert: false });
    if (upload.error) {
      setErrorMessage(upload.error.message || "Falha no upload da imagem.");
      return null;
    }
    const { data } = supabase.storage.from(HERO_BUCKET).getPublicUrl(filePath);
    return data.publicUrl;
  }, []);

  return {
    config,
    loading,
    errorMessage,
    updateConfig,
    uploadImage,
    refresh: fetchConfig,
  };
}
