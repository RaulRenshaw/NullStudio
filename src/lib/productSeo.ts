import { Product } from "../types";
import { slugify } from "./routes";

const brandPatterns: Array<[RegExp, string]> = [
  [/\bi2go\b/i, "I2GO"],
  [/\basus\b/i, "ASUS"],
  [/\blogi(?:tech|tec|tek)?\b/i, "Logitech"],
  [/\btuf\b/i, "ASUS"],
  [/\bvertex\b/i, "Vertex"],
  [/\btitan\b/i, "Titan"],
  [/\baero\b/i, "Aero"],
  [/\bsonic\b/i, "Sonic"],
];

export function getProductSlug(product: Product) {
  return product.slug?.trim() || slugify(product.name);
}

export function inferProductBrand(product: Product) {
  if (product.brand?.trim()) return product.brand.trim();
  const haystack = `${product.name} ${product.subtitle || ""} ${product.tag || ""}`;
  const found = brandPatterns.find(([pattern]) => pattern.test(haystack));
  return found?.[1] || null;
}

export function buildProductSeoTitle(product: Product) {
  if (product.seoTitle?.trim()) return product.seoTitle.trim();
  const brand = inferProductBrand(product);
  const parts = [brand, product.name].filter(Boolean);
  return `${parts.join(" ")} | VOID Shop`;
}

export function buildProductSeoDescription(product: Product) {
  if (product.seoDescription?.trim()) return product.seoDescription.trim();
  const brand = inferProductBrand(product);
  const details = [product.subtitle, product.tag].filter(Boolean).join(" • ");
  const detailText = details ? ` ${details}.` : "";
  const brandText = brand ? ` da ${brand}` : "";
  const base = `${product.name}${brandText}${detailText} Compra rápida, suporte e entrega confiável.`;
  return base.length > 160 ? base.slice(0, 157).trimEnd() + "..." : base;
}

export function getProductCatalogSlug(product: Product) {
  return getProductSlug(product);
}
