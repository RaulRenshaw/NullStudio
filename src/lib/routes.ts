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

export const productPath = (product: Product) => `/produto/${slugify(product.name)}`;

export const viewToPath = (view: ViewType, selectedProduct?: Product | null) => {
  switch (view) {
    case "home": return "/";
    case "catalog": return "/catalogo";
    case "cart": return "/carrinho";
    case "details": return selectedProduct ? productPath(selectedProduct) : "/catalogo";
    case "admin": return "/admin";
    case "auth": return "/login";
    case "orders-history": return "/minha-conta/pedidos";
    case "terms": return "/termos";
    case "security-data": return "/seguranca";
    case "about": return "/sobre";
    case "shipping-policy": return "/entrega";
    case "refund-policy": return "/reembolso";
    default: return "/";
  }
};

export const pathToView = (pathname: string): ViewType => {
  if (pathname === "/" || pathname === "") return "home";
  if (pathname.startsWith("/minha-conta/pedidos") || pathname.startsWith("/pedido/")) return "orders-history";
  if (pathname.startsWith("/catalogo") || pathname.startsWith("/categoria") || pathname.startsWith("/busca")) return "catalog";
  if (pathname.startsWith("/produto/")) return "details";
  if (pathname.startsWith("/carrinho") || pathname.startsWith("/checkout")) return "cart";
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/login") || pathname.startsWith("/cadastro") || pathname.startsWith("/minha-conta")) return "auth";
  if (pathname.startsWith("/termos")) return "terms";
  if (pathname.startsWith("/seguranca")) return "security-data";
  if (pathname.startsWith("/sobre")) return "about";
  if (pathname.startsWith("/entrega") || pathname.startsWith("/contato")) return "shipping-policy";
  if (pathname.startsWith("/reembolso")) return "refund-policy";
  return "home";
};
