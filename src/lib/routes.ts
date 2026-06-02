import { Product, ViewType } from "../types";

export const slugify = (value: string) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

export const productPath = (product: Product) => `/produto/${product.slug?.trim() || slugify(product.name)}`;
export const categoryPath = (slug: string) => `/catalogo/${slug}`;
export const blogPath = (slug?: string) => (slug ? `/blog/${slug}` : "/blog");
export const profilePath = () => "/perfil";
export const ordersHistoryPath = () => "/perfil/pedidos";
export const supportPath = () => "/contato";
export const termsPath = () => "/termos-de-uso";
export const privacyPolicyPath = () => "/politica-de-privacidade";
export const returnsPolicyPath = () => "/trocas-e-devolucoes";

export const viewToPath = (view: ViewType, selectedProduct?: Product | null) => {
  switch (view) {
    case "home": return "/";
    case "catalog": return "/catalogo";
    case "cart": return "/carrinho";
    case "details": return selectedProduct ? productPath(selectedProduct) : "/catalogo";
    case "blog": return "/blog";
    case "profile": return profilePath();
    case "support": return supportPath();
    case "admin": return "/admin";
    case "auth": return "/login";
    case "orders-history": return ordersHistoryPath();
    case "terms": return termsPath();
    case "security-data": return privacyPolicyPath();
    case "about": return "/sobre";
    case "shipping-policy": return returnsPolicyPath();
    case "refund-policy": return returnsPolicyPath();
    default: return "/";
  }
};

export const pathToView = (pathname: string): ViewType => {
  if (pathname === "/" || pathname === "") return "home";
  if (pathname.startsWith("/blog")) return "blog";
  if (pathname.startsWith("/perfil/pedidos") || pathname.startsWith("/minha-conta/pedidos") || pathname.startsWith("/pedido/")) return "orders-history";
  if (pathname.startsWith("/perfil")) return "profile";
  if (pathname.startsWith("/catalogo") || pathname.startsWith("/categoria") || pathname.startsWith("/busca")) return "catalog";
  if (pathname.startsWith("/produto/")) return "details";
  if (pathname.startsWith("/carrinho") || pathname.startsWith("/checkout")) return "cart";
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/login") || pathname.startsWith("/cadastro") || pathname.startsWith("/minha-conta")) return "auth";
  if (pathname.startsWith("/termos-de-uso") || pathname.startsWith("/termos")) return "terms";
  if (pathname.startsWith("/politica-de-privacidade") || pathname.startsWith("/seguranca")) return "security-data";
  if (pathname.startsWith("/sobre")) return "about";
  if (pathname.startsWith("/contato")) return "support";
  if (pathname.startsWith("/trocas-e-devolucoes") || pathname.startsWith("/entrega") || pathname.startsWith("/reembolso")) return "shipping-policy";
  return "home";
};
