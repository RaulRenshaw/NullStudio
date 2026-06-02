export interface TechSpec {
  CPU?: string;
  GPU?: string;
  RAM?: string;
  OS?: string;
  Display?: string;
  Storage?: string;
  Weight?: string;
  Battery?: string;
  Camera?: string;
  Connectivity?: string;
}

export interface Product {
  id: string;
  slug?: string;
  name: string;
  brand?: string;
  sku?: string;
  gtin?: string;
  ean?: string;
  seoTitle?: string;
  seoDescription?: string;
  category: string;
  price: number;
  stock?: number;
  originalPrice?: number;
  discount?: string;
  subtitle?: string; // Spec identifier for catalog
  tag?: string;      // Backordered, New, Premium, Best Seller
  rating?: number;
  reviewsCount?: number;
  soldCount?: number;
  description: string;
  whyChoose?: string[];
  image: string;
  gallery?: string[];
  hoverVideoUrl?: string;
  mobileImageUrl?: string;
  showcaseSubtitle?: string;
  showcaseBadge?: string;
  showcaseAccent?: string;
  featuredOrder?: number;
  isFeatured?: boolean;
  specs?: TechSpec;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "Administrador" | "Cliente" | "Moderador";
  status: "Ativo" | "Inativo";
  avatar?: string;
  phone?: string;
  address?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type ViewType =
  | "home"
  | "catalog"
  | "cart"
  | "details"
  | "admin"
  | "auth"
  | "profile"
  | "blog"
  | "support"
  | "orders-history"
  | "terms"
  | "security-data"
  | "about"
  | "shipping-policy"
  | "refund-policy";

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  image: string;
}

export type OrderStatus = 
  | "PENDING"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED"
  | "Recebido"
  | "Preparando"
  | "A caminho"
  | "Entregue"
  | "Pendente"
  | "Confirmado"
  | "Despachado";

export interface Order {
  id: string;         // UUID — compatível com auth.uid() do RLS no Supabase
  displayId: string;  // Identificador legível ex: "PED-12345" (só para exibição)
  date: string;
  items: OrderItem[];
  subtotal: number;
  grandTotal: number;
  status: OrderStatus;
  userId?: string;
  userEmail?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerAddress?: string;
  stripeSessionId?: string;
  paymentIntentId?: string;
}

export interface PromoCode {
  code: string;
  type: "percent" | "fixed";
  value: number;
}

export interface HeroConfig {
  id: string;
  bg_type: "image" | "color";
  bg_value: string;
  product_id: string | null;
  product_name: string | null;
  product_url: string;
  product_image_url: string | null;
  product_images: string[];
  headline: string;
  subtext: string | null;
  cta_label: string | null;
  cta_secondary_label: string | null;
  text_color: string;
  cta_bg_color: string;
  cta_text_color: string;
  cta_secondary_bg_color: string;
  cta_secondary_text_color: string;
  hero_items?: HeroSlide[];
  updated_at: string | null;
}

export interface HeroSlide {
  id: string;
  bg_type: "image" | "color";
  bg_value: string;
  product_id: string | null;
  product_name: string | null;
  product_url: string;
  product_image_url: string | null;
  product_images: string[];
  headline: string;
  subtext: string | null;
  cta_label: string | null;
  cta_secondary_label: string | null;
  text_color: string;
  cta_bg_color: string;
  cta_text_color: string;
  cta_secondary_bg_color: string;
  cta_secondary_text_color: string;
}

export interface HomeCategoryCard {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  link: string;
  image: string;
  order: number;
}

export interface FeaturedProductBenefit {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface FeaturedProductConfig {
  product_id: string | null;
  eyebrow: string;
  title: string;
  description: string;
  main_image: string;
  secondary_images: string[];
  benefits: FeaturedProductBenefit[];
}

export interface SocialProofItem {
  id: string;
  image: string;
  caption: string;
}

export interface HomeReviewItem {
  id: string;
  name: string;
  role: string;
  rating: number;
  text: string;
}

export interface ProductGalleryConfig {
  images: string[];
  hover_image: string;
  setup_image: string;
  featured_image?: string;
  hover_video?: string;
}

export interface EditorialSection {
  id: string;
  title: string;
  description: string;
  ctaText: string;
  ctaLink: string;
  image: string;
  displayOrder: number;
  size: "large" | "medium" | "small";
}

export interface HomePageConfig {
  id: string;
  category_cards: HomeCategoryCard[];
  editorial_sections: EditorialSection[];
  featured_product: FeaturedProductConfig;
  social_gallery: SocialProofItem[];
  home_reviews: HomeReviewItem[];
  product_gallery: Record<string, ProductGalleryConfig>;
  updated_at: string | null;
}
