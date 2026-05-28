import { useCallback, useEffect, useState } from "react";
import { HeroConfig } from "../types";
import { supabase } from "../lib/supabase";

const HERO_CONFIG_ID = "00000000-0000-0000-0000-000000000001";
const HERO_BUCKET = "products";

const defaultHeroConfig: HeroConfig = {
  id: HERO_CONFIG_ID,
  bg_type: "color",
  bg_value: "#1832d4",
  product_id: null,
  product_name: null,
  product_url: "/",
  product_image_url: null,
  product_images: [],
  headline: "Don't sweat it",
  subtext: null,
  cta_label: "Shop now",
  cta_secondary_label: "Learn more",
  text_color: "#ffffff",
  cta_bg_color: "#ffffff",
  cta_text_color: "#000000",
  cta_secondary_bg_color: "transparent",
  cta_secondary_text_color: "#ffffff",
  updated_at: null,
};

type HeroConfigPartial = Partial<Omit<HeroConfig, "id">>;

function normalizeConfig(raw: any): HeroConfig {
  const images = Array.isArray(raw?.product_images)
    ? raw.product_images.filter((value: unknown): value is string => typeof value === "string")
    : [];

  return {
    id: raw?.id || HERO_CONFIG_ID,
    bg_type: raw?.bg_type === "image" ? "image" : "color",
    bg_value: typeof raw?.bg_value === "string" ? raw.bg_value : defaultHeroConfig.bg_value,
    product_id: raw?.product_id ?? null,
    product_name: raw?.product_name ?? null,
    product_url: raw?.product_url || "/",
    product_image_url: raw?.product_image_url ?? null,
    product_images: images,
    headline: raw?.headline || defaultHeroConfig.headline,
    subtext: raw?.subtext ?? null,
    cta_label: raw?.cta_label ?? defaultHeroConfig.cta_label,
    cta_secondary_label: raw?.cta_secondary_label ?? defaultHeroConfig.cta_secondary_label,
    text_color: typeof raw?.text_color === "string" ? raw.text_color : defaultHeroConfig.text_color,
    cta_bg_color: typeof raw?.cta_bg_color === "string" ? raw.cta_bg_color : defaultHeroConfig.cta_bg_color,
    cta_text_color: typeof raw?.cta_text_color === "string" ? raw.cta_text_color : defaultHeroConfig.cta_text_color,
    cta_secondary_bg_color: typeof raw?.cta_secondary_bg_color === "string" ? raw.cta_secondary_bg_color : defaultHeroConfig.cta_secondary_bg_color,
    cta_secondary_text_color: typeof raw?.cta_secondary_text_color === "string" ? raw.cta_secondary_text_color : defaultHeroConfig.cta_secondary_text_color,
    updated_at: raw?.updated_at ?? null,
  };
}

export function useHeroConfig() {
  const [config, setConfig] = useState<HeroConfig>(defaultHeroConfig);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchConfig = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      setErrorMessage("Supabase não configurado.");
      return;
    }

    const { data, error } = await supabase
      .from("hero_config")
      .select("*")
      .eq("id", HERO_CONFIG_ID)
      .maybeSingle();
    if (!error && data) {
      setConfig(normalizeConfig(data));
      setErrorMessage(null);
    } else if (!data) {
      setConfig(defaultHeroConfig);
      if (error?.code === "PGRST205") {
        setErrorMessage("Tabela public.hero_config não encontrada. Aplique a migration.");
      } else {
        setErrorMessage(null);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchConfig();
  }, [fetchConfig]);

  const updateConfig = useCallback(async (partial: HeroConfigPartial) => {
    if (!supabase) return false;

    const nextPayload = { ...config, ...partial, id: HERO_CONFIG_ID, updated_at: new Date().toISOString() };
    const updated = await supabase.from("hero_config").update(nextPayload).eq("id", HERO_CONFIG_ID);
    if (updated.error) {
      setErrorMessage(updated.error.message || "Falha ao salvar hero_config.");
      return false;
    }
    setConfig(normalizeConfig(nextPayload));
    setErrorMessage(null);
    return true;
  }, [config]);

  const uploadBgImage = useCallback(async (file: File) => {
    if (!supabase) return null;
    const extension = file.name.split(".").pop() || "png";
    const filePath = `hero/backgrounds/${Date.now()}.${extension}`;
    const upload = await supabase.storage.from(HERO_BUCKET).upload(filePath, file, { upsert: false });
    if (upload.error) {
      setErrorMessage(upload.error.message || "Falha ao subir background.");
      return null;
    }
    const { data } = supabase.storage.from(HERO_BUCKET).getPublicUrl(filePath);
    return data.publicUrl;
  }, []);

  const uploadProductImage = useCallback(async (file: File) => {
    if (!supabase) return null;
    const extension = file.name.split(".").pop() || "png";
    const filePath = `hero/products/${Date.now()}.${extension}`;
    const upload = await supabase.storage.from(HERO_BUCKET).upload(filePath, file, { upsert: false });
    if (upload.error) {
      setErrorMessage(upload.error.message || "Falha ao subir imagem de produto.");
      return null;
    }
    const { data } = supabase.storage.from(HERO_BUCKET).getPublicUrl(filePath);
    return data.publicUrl;
  }, []);

  return { config, loading, errorMessage, updateConfig, uploadBgImage, uploadProductImage };
}
