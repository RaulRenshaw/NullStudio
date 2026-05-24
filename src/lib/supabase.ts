import { createClient } from "@supabase/supabase-js";
import { Product, Category, User } from "../types";

// Dynamic loading of Supabase keys from import.meta.env
const supabaseUrl = (((import.meta as any).env?.VITE_SUPABASE_URL || "") as string).trim();
const supabaseAnonKey = (((import.meta as any).env?.VITE_SUPABASE_ANON_KEY || "") as string).trim();

export const isSupabaseConfigured = !!(supabaseUrl && supabaseAnonKey && supabaseUrl !== "YOUR_SUPABASE_URL");

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

/**
 * Interface definition for database items containing authentication password
 */
export interface DBUser extends User {
  password?: string;
}

/**
 * Supabase Data Layer Helper functions
 */
export const supabaseDb = {
  // --- CATEGORIES ---
  async fetchCategories(): Promise<Category[] | null> {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name", { ascending: true });
      if (error) throw error;
      return data as Category[];
    } catch (err) {
      console.warn("Supabase categories fetch failed:", err);
      return null;
    }
  },

  async upsertCategory(category: Category): Promise<boolean> {
    if (!supabase) return false;
    try {
      const { error } = await supabase
        .from("categories")
        .upsert({
          id: category.id,
          name: category.name,
          slug: category.slug
        });
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Supabase upsert category error:", err);
      return false;
    }
  },

  async deleteCategory(id: string): Promise<boolean> {
    if (!supabase) return false;
    try {
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", id);
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Supabase delete category error:", err);
      return false;
    }
  },

  // --- PRODUCTS ---
  async fetchProducts(): Promise<Product[] | null> {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("price", { ascending: false });
      if (error) throw error;
      return data.map(item => ({
        id: item.id,
        name: item.name,
        category: item.category,
        price: item.price,
        originalPrice: item.original_price ?? item.originalPrice,
        discount: item.discount,
        subtitle: item.subtitle,
        tag: item.tag,
        rating: item.rating,
        reviewsCount: item.reviews_count ?? item.reviewsCount,
        description: item.description,
        image: item.image,
        gallery: typeof item.gallery === "string" ? JSON.parse(item.gallery) : (item.gallery ?? []),
        specs: typeof item.specs === "string" ? JSON.parse(item.specs) : (item.specs ?? {})
      })) as Product[];
    } catch (err) {
      console.warn("Supabase products fetch failed:", err);
      return null;
    }
  },

  async upsertProduct(product: Product): Promise<boolean> {
    if (!supabase) return false;
    try {
      const { error } = await supabase
        .from("products")
        .upsert({
          id: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          original_price: product.originalPrice ?? null,
          discount: product.discount ?? null,
          subtitle: product.subtitle ?? null,
          tag: product.tag ?? null,
          rating: product.rating ?? 5.0,
          reviews_count: product.reviewsCount ?? 0,
          description: product.description,
          image: product.image,
          gallery: Array.isArray(product.gallery) && product.gallery.length > 0
            ? product.gallery
            : null,
          specs: product.specs && Object.keys(product.specs).length > 0
            ? product.specs
            : null
        });
      if (error) {
        console.error("upsertProduct error:", error.message, error.details, error.hint);
        throw error;
      }
      return true;
    } catch (err: any) {
      console.error("Supabase upsert product error:", err?.message ?? err);
      return false;
    }
  },

  async deleteProduct(id: string): Promise<boolean> {
    if (!supabase) return false;
    try {
      const { error } = await supabase
        .from("products")
        .delete()
        .eq("id", id);
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Supabase delete product error:", err);
      return false;
    }
  },

  // --- USERS ---
  async fetchUsers(): Promise<DBUser[] | null> {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .order("role", { ascending: false });
      if (error) throw error;
      return data as DBUser[];
    } catch (err) {
      console.warn("Supabase users fetch failed:", err);
      return null;
    }
  },

  async upsertUser(user: DBUser): Promise<boolean> {
    if (!supabase) return false;
    try {
      const { error } = await supabase
        .from("users")
        .upsert({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          avatar: user.avatar || "",
          password: user.password || "",
          phone: (user as any).phone || null,
          address: (user as any).address || null
        });
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Supabase upsert user error:", err);
      return false;
    }
  },

  async deleteUser(id: string): Promise<boolean> {
    if (!supabase) return false;
    try {
      const { error } = await supabase
        .from("users")
        .delete()
        .eq("id", id);
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Supabase delete user error:", err);
      return false;
    }
  },

  // --- ORDERS ---
  async fetchOrders(): Promise<any[] | null> {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data.map((o: any) => ({
        id: o.id,
        date: o.date,
        status: o.status,
        subtotal: o.subtotal,
        grandTotal: o.grand_total,
        userId: o.user_id,
        userEmail: o.user_email,
        items: typeof o.items === "string" ? JSON.parse(o.items) : (o.items ?? [])
      }));
    } catch (err) {
      console.warn("Supabase orders fetch failed:", err);
      return null;
    }
  },

  async upsertOrder(order: any): Promise<boolean> {
    if (!supabase) return false;
    try {
      const { error } = await supabase
        .from("orders")
        .upsert({
          id: order.id,
          date: order.date,
          status: order.status,
          subtotal: order.subtotal,
          grand_total: order.grandTotal,
          user_id: order.userId ?? null,
          user_email: order.userEmail ?? null,
          items: order.items ?? []
        });
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Supabase upsert order error:", err);
      return false;
    }
  },

  async updateOrderStatus(orderId: string, status: string): Promise<boolean> {
    if (!supabase) return false;
    try {
      const { error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", orderId);
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Supabase update order status error:", err);
      return false;
    }
  },

  // --- STORAGE UPLOAD ---
  async uploadProductImage(file: File): Promise<string | null> {
    if (!supabase) return null;
    try {
      const fileExt = (file.name.split(".").pop() || "jpg").toLowerCase();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}.${fileExt}`;
      // Upload direto na raiz do bucket (sem subpasta) para evitar problemas de permissão
      const filePath = fileName;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("products")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true // upsert=true evita erro de "already exists"
        });

      if (uploadError) {
        console.error("Storage upload error:", uploadError);
        // Propaga a mensagem real do Supabase para o caller poder exibir
        throw new Error(uploadError.message);
      }

      const { data: publicUrlData } = supabase.storage
        .from("products")
        .getPublicUrl(uploadData?.path ?? filePath);

      return publicUrlData.publicUrl;
    } catch (err: any) {
      console.error("Supabase storage upload error:", err);
      // Re-throw para que o AdminView mostre a mensagem real
      throw err;
    }
  }
};
