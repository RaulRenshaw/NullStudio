import { createClient } from "@supabase/supabase-js";
import { Product, Category, User, Order } from "../types";
import { blobToFile, processImage } from "./imageProcessor";
import { getProductSlug, inferProductBrand } from "./productSeo";

const supabaseUrl = (((import.meta as any).env?.VITE_SUPABASE_URL || "") as string).trim();
const supabaseAnonKey = (((import.meta as any).env?.VITE_SUPABASE_ANON_KEY || "") as string).trim();

export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey && supabaseUrl !== "YOUR_SUPABASE_URL");
export const supabase = isSupabaseConfigured ? createClient(supabaseUrl, supabaseAnonKey) : null;

export async function getAccessTokenWithRetry(maxWaitMs = 4000): Promise<string | null> {
  if (!supabase) return null;
  const start = Date.now();

  while (Date.now() - start < maxWaitMs) {
    const result = await Promise.race([
      supabase.auth.getSession(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
    ]);
    const token = (result as any)?.data?.session?.access_token;
    if (token) return token;

    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return null;
}

export interface DBUser extends User {
  password?: string;
}

async function selectWithUsersFallback(selectSql: string) {
  if (!supabase) return { data: null as any, error: new Error("Supabase not configured") };
  const primary = await supabase.from("profiles").select(selectSql);
  if (!primary.error) return primary;
  const legacy = await supabase.from("users").select("id, name, email, role, status");
  if (legacy.error) return legacy as any;
  return {
    data: (legacy.data || []).map((u: any) => ({
      ...u,
      avatar: "",
      phone: "",
      address: "",
    })),
    error: null,
  } as any;
}

export const supabaseDb = {
  async fetchCategories(): Promise<Category[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.from("categories").select("id, name, slug").order("name", { ascending: true });
    if (error) return null;
    return data as Category[];
  },

  async upsertCategory(category: Category): Promise<boolean> {
    if (!supabase) return false;
    const { error } = await supabase.from("categories").upsert(category);
    return !error;
  },

  async insertCategory(name: string, slug: string): Promise<Category | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("categories")
      .insert({ name, slug })
      .select("id, name, slug")
      .single();
    if (error || !data) return null;
    return data as Category;
  },

  async deleteCategory(id: string): Promise<boolean> {
    if (!supabase) return false;
    const { error } = await supabase.from("categories").delete().eq("id", id);
    return !error;
  },

  async fetchProducts(): Promise<Product[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("products")
      .select("id, slug, name, brand, sku, gtin, ean, seo_title, seo_description, category, price, stock, original_price, discount, tag, description, why_choose, subtitle, image, gallery, rating, specs, reviews_count, sold_count, hover_video_url, mobile_image_url, showcase_subtitle, showcase_badge, showcase_accent, featured_order, is_featured")
      .order("price", { ascending: false });
    if (error || !data) return null;
    return data.map((item: any) => ({
      ...item,
      slug: item.slug ?? getProductSlug(item),
      brand: item.brand ?? inferProductBrand(item) ?? undefined,
      sku: item.sku ?? undefined,
      gtin: item.gtin ?? undefined,
      ean: item.ean ?? undefined,
      seoTitle: item.seo_title ?? item.seoTitle ?? undefined,
      seoDescription: item.seo_description ?? item.seoDescription ?? undefined,
      stock: Number.isFinite(Number(item.stock)) ? Math.max(0, Math.floor(Number(item.stock))) : undefined,
      originalPrice: item.original_price ?? item.originalPrice,
      reviewsCount: item.reviews_count ?? item.reviewsCount,
      soldCount: item.sold_count ?? item.soldCount ?? 0,
      whyChoose: Array.isArray(item.why_choose)
        ? item.why_choose
        : typeof item.why_choose === "string"
          ? JSON.parse(item.why_choose)
          : [],
      hoverVideoUrl: item.hover_video_url ?? item.hoverVideoUrl,
      mobileImageUrl: item.mobile_image_url ?? item.mobileImageUrl,
      showcaseSubtitle: item.showcase_subtitle ?? item.showcaseSubtitle,
      showcaseBadge: item.showcase_badge ?? item.showcaseBadge,
      showcaseAccent: item.showcase_accent ?? item.showcaseAccent,
      featuredOrder: item.featured_order ?? item.featuredOrder,
      isFeatured: item.is_featured ?? item.isFeatured,
      specs: typeof item.specs === "string" ? JSON.parse(item.specs) : item.specs,
      gallery: typeof item.gallery === "string" ? JSON.parse(item.gallery) : item.gallery,
    })) as Product[];
  },

  async upsertProduct(product: Product): Promise<boolean> {
    if (!supabase) return false;
    const { error } = await supabase.from("products").upsert({
      id: product.id,
      slug: product.slug || getProductSlug(product),
      name: product.name,
      brand: product.brand || inferProductBrand(product),
      sku: product.sku || null,
      gtin: product.gtin || null,
      ean: product.ean || null,
      seo_title: product.seoTitle || null,
      seo_description: product.seoDescription || null,
      category: product.category,
      price: product.price,
      stock: Math.max(0, Math.floor(Number(product.stock) || 0)),
      original_price: product.originalPrice,
      discount: product.discount,
      subtitle: product.subtitle,
      tag: product.tag,
      rating: product.rating,
      reviews_count: product.reviewsCount,
      sold_count: product.soldCount ?? 0,
      description: product.description,
      why_choose: Array.isArray(product.whyChoose) ? product.whyChoose.slice(0, 4) : [],
      image: product.image,
      gallery: product.gallery ?? null,
      hover_video_url: product.hoverVideoUrl ?? null,
      mobile_image_url: product.mobileImageUrl ?? null,
      showcase_subtitle: product.showcaseSubtitle ?? null,
      showcase_badge: product.showcaseBadge ?? null,
      showcase_accent: product.showcaseAccent ?? null,
      featured_order: product.featuredOrder ?? null,
      is_featured: product.isFeatured ?? false,
      specs: product.specs ?? null,
    });
    return !error;
  },

  async updateProduct(product: Product): Promise<boolean> {
    if (!supabase) return false;
    const { error } = await supabase
      .from("products")
      .update({
        slug: product.slug || getProductSlug(product),
        name: product.name,
        brand: product.brand || inferProductBrand(product),
        sku: product.sku || null,
        gtin: product.gtin || null,
        ean: product.ean || null,
        seo_title: product.seoTitle || null,
        seo_description: product.seoDescription || null,
        category: product.category,
        price: product.price,
        stock: Math.max(0, Math.floor(Number(product.stock) || 0)),
        original_price: product.originalPrice,
        discount: product.discount,
        subtitle: product.subtitle,
        tag: product.tag,
        rating: product.rating,
        reviews_count: product.reviewsCount,
        sold_count: product.soldCount ?? 0,
        description: product.description,
        why_choose: Array.isArray(product.whyChoose) ? product.whyChoose.slice(0, 4) : [],
        image: product.image,
        gallery: product.gallery ?? null,
        hover_video_url: product.hoverVideoUrl ?? null,
        mobile_image_url: product.mobileImageUrl ?? null,
        showcase_subtitle: product.showcaseSubtitle ?? null,
        showcase_badge: product.showcaseBadge ?? null,
        showcase_accent: product.showcaseAccent ?? null,
        featured_order: product.featuredOrder ?? null,
        is_featured: product.isFeatured ?? false,
        specs: product.specs ?? null,
      })
      .eq("id", product.id);
    return !error;
  },

  async insertProduct(product: Omit<Product, "id">): Promise<Product | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.from("products").insert({
      slug: product.slug || getProductSlug(product as Product),
      name: product.name,
      brand: product.brand || inferProductBrand(product as Product),
      sku: product.sku || null,
      gtin: product.gtin || null,
      ean: product.ean || null,
      seo_title: product.seoTitle || null,
      seo_description: product.seoDescription || null,
      category: product.category,
      price: product.price,
      stock: Math.max(0, Math.floor(Number(product.stock) || 0)),
      original_price: product.originalPrice,
      discount: product.discount,
      subtitle: product.subtitle,
      tag: product.tag,
      rating: product.rating,
      reviews_count: product.reviewsCount,
      sold_count: product.soldCount ?? 0,
      description: product.description,
      image: product.image,
      gallery: product.gallery ?? null,
      hover_video_url: product.hoverVideoUrl ?? null,
      mobile_image_url: product.mobileImageUrl ?? null,
      showcase_subtitle: product.showcaseSubtitle ?? null,
      showcase_badge: product.showcaseBadge ?? null,
      showcase_accent: product.showcaseAccent ?? null,
      featured_order: product.featuredOrder ?? null,
      is_featured: product.isFeatured ?? false,
      specs: product.specs ?? null,
    }).select("id, slug, name, brand, sku, gtin, ean, seo_title, seo_description, category, price, stock, original_price, discount, tag, description, why_choose, subtitle, image, gallery, rating, specs, reviews_count, sold_count, hover_video_url, mobile_image_url, showcase_subtitle, showcase_badge, showcase_accent, featured_order, is_featured").single();
    if (error || !data) return null;
    return {
      ...data,
      slug: (data as any).slug ?? getProductSlug(data as Product),
      brand: (data as any).brand ?? inferProductBrand(data as Product) ?? undefined,
      sku: (data as any).sku ?? undefined,
      gtin: (data as any).gtin ?? undefined,
      ean: (data as any).ean ?? undefined,
      seoTitle: (data as any).seo_title ?? (data as any).seoTitle ?? undefined,
      seoDescription: (data as any).seo_description ?? (data as any).seoDescription ?? undefined,
      stock: Number.isFinite(Number((data as any).stock)) ? Math.max(0, Math.floor(Number((data as any).stock))) : undefined,
      originalPrice: (data as any).original_price ?? (data as any).originalPrice,
      reviewsCount: (data as any).reviews_count ?? (data as any).reviewsCount,
      soldCount: (data as any).sold_count ?? (data as any).soldCount ?? 0,
      whyChoose: Array.isArray((data as any).why_choose)
        ? (data as any).why_choose
        : typeof (data as any).why_choose === "string"
          ? JSON.parse((data as any).why_choose)
          : [],
      hoverVideoUrl: (data as any).hover_video_url ?? (data as any).hoverVideoUrl,
      mobileImageUrl: (data as any).mobile_image_url ?? (data as any).mobileImageUrl,
      showcaseSubtitle: (data as any).showcase_subtitle ?? (data as any).showcaseSubtitle,
      showcaseBadge: (data as any).showcase_badge ?? (data as any).showcaseBadge,
      showcaseAccent: (data as any).showcase_accent ?? (data as any).showcaseAccent,
      featuredOrder: (data as any).featured_order ?? (data as any).featuredOrder,
      isFeatured: (data as any).is_featured ?? (data as any).isFeatured,
      specs: typeof (data as any).specs === "string" ? JSON.parse((data as any).specs) : (data as any).specs,
      gallery: typeof (data as any).gallery === "string" ? JSON.parse((data as any).gallery) : (data as any).gallery,
    } as Product;
  },

  async deleteProduct(id: string): Promise<boolean> {
    if (!supabase) return false;
    const { error } = await supabase.from("products").delete().eq("id", id);
    return !error;
  },

  async fetchProductRecommendationIds(productId: string): Promise<string[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("product_recommendations")
      .select("recommended_product_id")
      .eq("product_id", productId);
    if (error) return null;
    return (data || []).map((row: any) => row.recommended_product_id).filter(Boolean);
  },

  async replaceProductRecommendations(productId: string, recommendedIds: string[]): Promise<boolean> {
    if (!supabase) return false;
    const ids = Array.from(new Set(recommendedIds.filter((id) => id && id !== productId)));
    const del = await supabase.from("product_recommendations").delete().eq("product_id", productId);
    if (del.error) return false;
    if (!ids.length) return true;
    const payload = ids.map((id) => ({ product_id: productId, recommended_product_id: id }));
    const ins = await supabase.from("product_recommendations").insert(payload);
    return !ins.error;
  },

  async fetchUsers(): Promise<DBUser[] | null> {
    if (!supabase) return null;
    const { data, error } = await selectWithUsersFallback("id, name, email, role, status, avatar, phone, address");
    if (error) return null;
    return (data || []) as DBUser[];
  },

  async upsertUser(user: DBUser): Promise<boolean> {
    if (!supabase) return false;
    const payload = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      avatar: user.avatar || "",
      phone: user.phone || "",
      address: user.address || "",
    };
    const primary = await supabase.from("profiles").upsert(payload);
    if (!primary.error) return true;
    const fallback = await supabase.from("users").upsert(payload);
    return !fallback.error;
  },

  async deleteUser(id: string): Promise<boolean> {
    if (!supabase) return false;
    const primary = await supabase.from("profiles").delete().eq("id", id);
    if (!primary.error) return true;
    const fallback = await supabase.from("users").delete().eq("id", id);
    return !fallback.error;
  },

  async fetchOrders(): Promise<Order[] | null> {
    if (!supabase) return null;
    const primary = await supabase
      .from("orders")
      .select("id, display_id, created_at, date, items, subtotal, grand_total, status, user_id, user_email, stripe_session_id, payment_intent_id")
      .order("created_at", { ascending: false });
    const fallback = primary.error
      ? await supabase
          .from("orders")
          .select("id, display_id, created_at, date, items, subtotal, grand_total, status, user_id, user_email")
          .order("created_at", { ascending: false })
      : null;
    const data = (primary.error ? fallback?.data : primary.data) as any[] | null;
    if (!data) return null;
    return data.map((item: any) => ({
      id: item.id,
      displayId: item.display_id || item.id,
      date: item.date || String(item.created_at || "").slice(0, 10),
      items: typeof item.items === "string" ? JSON.parse(item.items) : (item.items || []),
      subtotal: Number(item.subtotal || 0),
      grandTotal: Number(item.grand_total || item.subtotal || 0),
      status: item.status,
      userId: item.user_id || undefined,
      userEmail: item.user_email || undefined,
      stripeSessionId: item.stripe_session_id || undefined,
      paymentIntentId: item.payment_intent_id || undefined,
    })) as Order[];
  },

  async upsertOrder(order: Order): Promise<boolean> {
    if (!supabase) return false;
    const payload = {
      id: order.id,
      display_id: order.displayId,
      date: order.date,
      items: order.items,
      subtotal: order.subtotal,
      grand_total: order.grandTotal ?? order.subtotal,
      status: order.status,
      user_id: order.userId || null,
      user_email: order.userEmail || null,
      stripe_session_id: order.stripeSessionId || null,
      payment_intent_id: order.paymentIntentId || null,
    };
    const primary = await supabase.from("orders").upsert(payload);
    if (!primary.error) return true;
    const fallbackPayload = {
      id: order.id,
      display_id: order.displayId,
      date: order.date,
      items: order.items,
      subtotal: order.subtotal,
      grand_total: order.grandTotal ?? order.subtotal,
      status: order.status,
      user_id: order.userId || null,
      user_email: order.userEmail || null,
    };
    const fallback = await supabase.from("orders").upsert(fallbackPayload);
    return !fallback.error;
  },

  async uploadProductImage(file: File): Promise<string | null> {
    if (!supabase) return null;
    const fileExt = file.name.split(".").pop() || "png";
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${fileExt}`;
    const filePath = `products/${fileName}`;
    const { error } = await supabase.storage.from("products").upload(filePath, file, { cacheControl: "no-store", upsert: false });
    if (error) return null;
    const { data } = supabase.storage.from("products").getPublicUrl(filePath);
    return data.publicUrl;
  },

  async uploadReviewImage(file: File): Promise<string | null> {
    if (!supabase) return null;
    try {
      const processed = await processImage(file, "product");
      const webpFile = blobToFile(processed.original, file.name.replace(/\.[^.]+$/, ""));
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.webp`;
      const filePath = `reviews/images/${fileName}`;
      const { error } = await supabase.storage.from("products").upload(filePath, webpFile, {
        cacheControl: "no-store",
        upsert: false,
        contentType: "image/webp",
      });
      if (error) return null;
      const { data } = supabase.storage.from("products").getPublicUrl(filePath);
      return data.publicUrl;
    } catch {
      return null;
    }
  },

  async uploadReviewVideo(file: File): Promise<string | null> {
    if (!supabase) return null;
    const extension = file.name.split(".").pop() || "mp4";
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
    const filePath = `reviews/videos/${fileName}`;
    const { error } = await supabase.storage.from("products").upload(filePath, file, {
      cacheControl: "no-store",
      upsert: false,
      contentType: file.type || "video/mp4",
    });
    if (error) return null;
    const { data } = supabase.storage.from("products").getPublicUrl(filePath);
    return data.publicUrl;
  },

  async fetchCartItems(userId: string): Promise<{ product_id: string; quantity: number }[] | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("cart_items")
      .select("product_id, quantity")
      .eq("user_id", userId);
    if (error) return null;
    return (data || []) as { product_id: string; quantity: number }[];
  },

  async replaceCartItems(userId: string, items: { product_id: string; quantity: number }[]): Promise<boolean> {
    if (!supabase) return false;
    if (!items.length) {
      const delAll = await supabase.from("cart_items").delete().eq("user_id", userId);
      return !delAll.error;
    }

    const payload = items.map((i) => ({ user_id: userId, product_id: i.product_id, quantity: i.quantity }));
    const up = await supabase.from("cart_items").upsert(payload, { onConflict: "user_id,product_id" });
    if (up.error) return false;

    const keepIds = items.map((i) => i.product_id);
    const delMissing = await supabase
      .from("cart_items")
      .delete()
      .eq("user_id", userId)
      .not("product_id", "in", `(${keepIds.map((id) => `"${id}"`).join(",")})`);
    return !delMissing.error;
  },
};
