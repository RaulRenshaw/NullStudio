import { createClient } from "@supabase/supabase-js";
import { Product, Category, User, Order } from "../types";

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
        .select("id, name, slug")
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
        .select("id, name, category, price, original_price, discount, tag, description, subtitle, image, gallery, rating, specs")
        .order("price", { ascending: false });
      if (error) throw error;
      return data.map(item => ({
        ...item,
        // Ensure specs and gallery are correctly parsed if stored as JSON/text
        specs: typeof item.specs === "string" ? JSON.parse(item.specs) : item.specs,
        gallery: typeof item.gallery === "string" ? JSON.parse(item.gallery) : item.gallery
      })) as Product[];
    } catch (err) {
      console.warn("Supabase products fetch failed:", err);
      return null;
    }
  },

  async upsertProduct(product: Product): Promise<boolean> {
    if (!supabase) return false;
    try {
      const dbPayload = {
        id: product.id,
        name: product.name,
        category: product.category,
        price: product.price,
        original_price: product.originalPrice, // map to column original_price
        discount: product.discount,
        subtitle: product.subtitle,
        tag: product.tag,
        rating: product.rating,
        reviews_count: product.reviewsCount, // map to column reviews_count
        description: product.description,
        image: product.image,
        gallery: product.gallery ? JSON.stringify(product.gallery) : null,
        specs: product.specs ? JSON.stringify(product.specs) : null
      };

      // Compatibility checks because standard column names in Postgres could be different
      const { error } = await supabase
        .from("products")
        .upsert({
          id: dbPayload.id,
          name: dbPayload.name,
          category: dbPayload.category,
          price: dbPayload.price,
          originalPrice: product.originalPrice,
          discount: dbPayload.discount,
          subtitle: dbPayload.subtitle,
          tag: dbPayload.tag,
          rating: dbPayload.rating,
          reviewsCount: product.reviewsCount,
          description: dbPayload.description,
          image: dbPayload.image,
          gallery: product.gallery,
          specs: product.specs
        });
      if (error) {
        // Fallback with exact column mappings for older tables
        const { error: err2 } = await supabase
          .from("products")
          .upsert({
            id: dbPayload.id,
            name: dbPayload.name,
            category: dbPayload.category,
            price: dbPayload.price,
            original_price: product.originalPrice,
            discount: dbPayload.discount,
            subtitle: dbPayload.subtitle,
            tag: dbPayload.tag,
            rating: dbPayload.rating,
            reviews_count: product.reviewsCount,
            description: dbPayload.description,
            image: dbPayload.image,
            gallery: product.gallery,
            specs: product.specs
          });
        if (err2) throw err2;
      }
      return true;
    } catch (err) {
      console.error("Supabase upsert product error:", err);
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
        .select("id, name, email, role, status, avatar, phone, address, password")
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
          phone: user.phone || null,
          address: user.address || null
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
  async fetchOrders(): Promise<Order[] | null> {
    if (!supabase) return null;
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("id, date, items, subtotal, grand_total, status, user_id, user_email")
        .order("date", { ascending: false });
      if (error) throw error;
      return data.map((item: any) => ({
        id: item.id,
        date: item.date,
        items: typeof item.items === "string" ? JSON.parse(item.items) : (item.items || []),
        subtotal: Number(item.subtotal),
        grandTotal: Number(item.grandTotal !== undefined ? item.grandTotal : (item.grand_total || item.subtotal)),
        status: item.status,
        userId: item.userId !== undefined ? item.userId : (item.user_id || undefined),
        userEmail: item.userEmail !== undefined ? item.userEmail : (item.user_email || undefined),
        stripeSessionId: item.stripeSessionId !== undefined ? item.stripeSessionId : (item.stripe_session_id || undefined),
        paymentIntentId: item.paymentIntentId !== undefined ? item.paymentIntentId : (item.payment_intent_id || undefined),
      })) as Order[];
    } catch (err) {
      console.warn("Supabase orders fetch failed (orders table may not exist yet, running locally):", err);
      return null;
    }
  },

  async upsertOrder(order: Order): Promise<boolean> {
    if (!supabase) return false;
    
    // Attempt 1: Modern/Full camelCase with raw JSON items
    try {
      const { error } = await supabase
        .from("orders")
        .upsert({
          id: order.id,
          date: order.date,
          items: order.items,
          subtotal: order.subtotal,
          grandTotal: order.grandTotal,
          status: order.status,
          userId: order.userId || null,
          userEmail: order.userEmail || null,
          stripeSessionId: order.stripeSessionId || null,
          paymentIntentId: order.paymentIntentId || null,
        });
      if (!error) return true;
      console.warn("Supabase upsert order Attempt 1 (camelCase raw) failed:", error);
    } catch (e) {
      console.warn("Supabase upsert order Attempt 1 crashed:", e);
    }

    // Attempt 2: Standard snake_case with raw JSON items
    try {
      const { error } = await supabase
        .from("orders")
        .upsert({
          id: order.id,
          date: order.date,
          items: order.items,
          subtotal: order.subtotal,
          grand_total: order.grandTotal,
          status: order.status,
          user_id: order.userId || null,
          user_email: order.userEmail || null,
          stripe_session_id: order.stripeSessionId || null,
          payment_intent_id: order.paymentIntentId || null,
        });
      if (!error) return true;
      console.warn("Supabase upsert order Attempt 2 (snake_case raw) failed:", error);
    } catch (e) {
      console.warn("Supabase upsert order Attempt 2 crashed:", e);
    }

    // Attempt 3: camelCase with serialized text items
    try {
      const { error } = await supabase
        .from("orders")
        .upsert({
          id: order.id,
          date: order.date,
          items: JSON.stringify(order.items),
          subtotal: order.subtotal,
          grandTotal: order.grandTotal,
          status: order.status,
          userId: order.userId || null,
          userEmail: order.userEmail || null,
          stripeSessionId: order.stripeSessionId || null,
          paymentIntentId: order.paymentIntentId || null,
        });
      if (!error) return true;
      console.warn("Supabase upsert order Attempt 3 (camelCase text items) failed:", error);
    } catch (e) {
      console.warn("Supabase upsert order Attempt 3 crashed:", e);
    }

    // Attempt 4: snake_case with serialized text items
    try {
      const { error } = await supabase
        .from("orders")
        .upsert({
          id: order.id,
          date: order.date,
          items: JSON.stringify(order.items),
          subtotal: order.subtotal,
          grand_total: order.grandTotal,
          status: order.status,
          user_id: order.userId || null,
          user_email: order.userEmail || null,
          stripe_session_id: order.stripeSessionId || null,
          payment_intent_id: order.paymentIntentId || null,
        });
      if (!error) return true;
      console.warn("Supabase upsert order Attempt 4 (snake_case text items) failed:", error);
    } catch (e) {
      console.warn("Supabase upsert order Attempt 4 crashed:", e);
    }

    // Attempt 5: Minimal payload to avoid schema dependency altogether
    try {
      const { error } = await supabase
        .from("orders")
        .upsert({
          id: order.id,
          date: order.date,
          items: order.items,
          subtotal: order.subtotal,
          status: order.status,
        });
      if (!error) return true;
      console.warn("Supabase upsert order Attempt 5 (minimal raw items) failed:", error);
    } catch (e) {
      console.warn("Supabase upsert order Attempt 5 crashed:", e);
    }

    console.error("========================================= SUPABASE SYNC ERROR =========================================");
    console.error("DIAGNÓSTICO: O pedido não pôde ser salvo no seu Supabase. Isso geralmente ocorre por dois motivos:");
    console.error("1. A tabela 'orders' ainda não foi criada. Por favor, execute as instruções SQL encontradas em '/supabase_migration.sql' no SQL Editor do seu painel Supabase (https://database.new).");
    console.error("2. Foram alteradas restrições de permissões ou RLS estão ativas sem a devida liberação.");
    console.error("O pedido continuará guardado localmente e funcionando normalmente em modo Sandbox/LocalStorage.");
    console.error("=========================================================================================================");

    return false;
  },

  // --- STORAGE UPLOAD ---
  async uploadProductImage(file: File): Promise<string | null> {
    if (!supabase) return null;
    try {
      const fileExt = file.name.split('.').pop() || "png";
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}.${fileExt}`;
      const filePath = `products/${fileName}`;

      const { error } = await supabase.storage
        .from("products")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false
        });

      if (error) throw error;

      const { data: publicUrlData } = supabase.storage
        .from("products")
        .getPublicUrl(filePath);

      return publicUrlData.publicUrl;
    } catch (err) {
      console.error("Supabase storage upload error:", err);
      return null;
    }
  }
};
