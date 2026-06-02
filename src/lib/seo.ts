import { useEffect } from "react";

export interface SeoMetaInput {
  title: string;
  description: string;
  canonicalPath?: string;
  image?: string | null;
  noIndex?: boolean;
  type?: "website" | "article" | "product";
}

const SITE_NAME = "VOID Shop";
const DEFAULT_DESCRIPTION =
  "VOID Shop: periféricos, acessórios e tecnologia para setup, produtividade e performance.";
const DEFAULT_IMAGE = "/favicon.svg";

const META_SELECTORS = {
  description: 'meta[name="description"]',
  robots: 'meta[name="robots"]',
  ogTitle: 'meta[property="og:title"]',
  ogDescription: 'meta[property="og:description"]',
  ogType: 'meta[property="og:type"]',
  ogUrl: 'meta[property="og:url"]',
  ogImage: 'meta[property="og:image"]',
  twitterTitle: 'meta[name="twitter:title"]',
  twitterDescription: 'meta[name="twitter:description"]',
  twitterImage: 'meta[name="twitter:image"]',
  canonical: 'link[rel="canonical"]',
} as const;

function getSiteOrigin() {
  const envOrigin = String((import.meta as any).env?.VITE_PUBLIC_SITE_URL || "").trim();
  if (envOrigin) return envOrigin.replace(/\/+$/, "");
  const processOrigin = typeof process !== "undefined" ? String((process as any)?.env?.VITE_PUBLIC_SITE_URL || (process as any)?.env?.ALLOWED_ORIGIN || "").trim() : "";
  if (processOrigin) return processOrigin.replace(/\/+$/, "");
  if (typeof window !== "undefined" && window.location?.origin) return window.location.origin;
  return "";
}

function getAbsoluteUrl(pathname?: string) {
  const origin = getSiteOrigin();
  if (!origin) return pathname || "/";
  if (!pathname) return origin;
  if (/^https?:\/\//i.test(pathname)) return pathname;
  return `${origin}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

function ensureMeta(selector: string, factory: () => HTMLElement) {
  let element = document.head.querySelector(selector) as HTMLElement | null;
  if (!element) {
    element = factory();
    document.head.appendChild(element);
  }
  return element;
}

function setMeta(selector: string, attrName: "name" | "property", attrValue: string, content: string) {
  const element = ensureMeta(selector, () => {
    const node = document.createElement("meta");
    node.setAttribute(attrName, attrValue);
    return node;
  }) as HTMLMetaElement;
  element.setAttribute("content", content);
}

function setCanonical(href: string) {
  const element = ensureMeta(META_SELECTORS.canonical, () => {
    const node = document.createElement("link");
    node.setAttribute("rel", "canonical");
    return node;
  }) as HTMLLinkElement;
  element.setAttribute("href", href);
}

export function useSeoMeta(meta: SeoMetaInput) {
  useEffect(() => {
    if (typeof document === "undefined") return;

    const title = meta.title.includes(SITE_NAME) ? meta.title : `${meta.title} | ${SITE_NAME}`;
    const description = meta.description || DEFAULT_DESCRIPTION;
    const canonical = getAbsoluteUrl(meta.canonicalPath || window.location.pathname);
    const image = getAbsoluteUrl(meta.image || DEFAULT_IMAGE);
    const type = meta.type || "website";
    const robots = meta.noIndex ? "noindex, nofollow" : "index, follow";

    document.title = title;
    setMeta(META_SELECTORS.description, "name", "description", description);
    setMeta(META_SELECTORS.robots, "name", "robots", robots);
    setMeta(META_SELECTORS.ogTitle, "property", "og:title", title);
    setMeta(META_SELECTORS.ogDescription, "property", "og:description", description);
    setMeta(META_SELECTORS.ogType, "property", "og:type", type);
    setMeta(META_SELECTORS.ogUrl, "property", "og:url", canonical);
    setMeta(META_SELECTORS.ogImage, "property", "og:image", image);
    setMeta(META_SELECTORS.twitterTitle, "name", "twitter:title", title);
    setMeta(META_SELECTORS.twitterDescription, "name", "twitter:description", description);
    setMeta(META_SELECTORS.twitterImage, "name", "twitter:image", image);
    setCanonical(canonical);
  }, [meta.title, meta.description, meta.canonicalPath, meta.image, meta.noIndex, meta.type]);
}

export function getSeoAbsoluteUrl(pathname?: string) {
  return getAbsoluteUrl(pathname);
}

export const SEO_DEFAULTS = {
  siteName: SITE_NAME,
  defaultDescription: DEFAULT_DESCRIPTION,
  defaultImage: DEFAULT_IMAGE,
};
