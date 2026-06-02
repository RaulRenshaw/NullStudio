import { useEffect } from "react";
import { getSeoAbsoluteUrl } from "./seo";

export interface BreadcrumbSchemaItem {
  name: string;
  url: string;
}

export interface ProductSchemaInput {
  name: string;
  description: string;
  url: string;
  image?: string | null;
  brand?: string | null;
  sku?: string | null;
  gtin?: string | null;
  price: number;
  currency?: string;
  availability?: "InStock" | "OutOfStock";
  aggregateRating?: {
    ratingValue: number;
    reviewCount: number;
  } | null;
  reviews?: Array<{
    author: string;
    ratingValue: number;
    body: string;
  }>;
}

export interface ArticleSchemaInput {
  headline: string;
  description: string;
  url: string;
  image?: string | null;
  datePublished: string;
  dateModified: string;
}

export interface CollectionSchemaInput {
  name: string;
  description: string;
  url: string;
}

function removeExistingScript(id: string) {
  const existing = document.getElementById(id);
  if (existing) existing.remove();
}

export function useJsonLd(id: string, data: unknown | null | undefined) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    removeExistingScript(id);
    if (!data) return;

    const script = document.createElement("script");
    script.id = id;
    script.type = "application/ld+json";
    script.text = JSON.stringify(data);
    document.head.appendChild(script);

    return () => {
      removeExistingScript(id);
    };
  }, [id, data]);
}

export function buildBreadcrumbSchema(items: BreadcrumbSchemaItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: getSeoAbsoluteUrl(item.url),
    })),
  };
}

export function buildCollectionPageSchema(input: CollectionSchemaInput) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: input.name,
    description: input.description,
    url: getSeoAbsoluteUrl(input.url),
  };
}

export function buildArticleSchema(input: ArticleSchemaInput) {
  const image = input.image ? getSeoAbsoluteUrl(input.image) : null;
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: input.headline,
    description: input.description,
    mainEntityOfPage: getSeoAbsoluteUrl(input.url),
    datePublished: input.datePublished,
    dateModified: input.dateModified,
    author: {
      "@type": "Organization",
      name: "VOID Shop",
    },
    publisher: {
      "@type": "Organization",
      name: "VOID Shop",
      logo: {
        "@type": "ImageObject",
        url: getSeoAbsoluteUrl("/favicon.svg"),
      },
    },
    image: image ? [image] : undefined,
  };
}

export function buildProductSchema(input: ProductSchemaInput) {
  const reviews = (input.reviews || []).slice(0, 5).map((review) => ({
    "@type": "Review",
    author: {
      "@type": "Person",
      name: review.author,
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.ratingValue,
      bestRating: 5,
      worstRating: 1,
    },
    reviewBody: review.body,
  }));

  const brand = input.brand?.trim();
  const gtin = input.gtin?.trim();
  const offers: Record<string, unknown> = {
    "@type": "Offer",
    url: getSeoAbsoluteUrl(input.url),
    priceCurrency: input.currency || "BRL",
    price: input.price.toFixed(2),
    availability: `https://schema.org/${input.availability || "InStock"}`,
  };

  if (brand) {
    offers.brand = {
      "@type": "Brand",
      name: brand,
    };
  }

  if (input.sku?.trim()) {
    offers.sku = input.sku.trim();
  }

  if (gtin) {
    if (/^\d{8}$/.test(gtin)) {
      offers.gtin8 = gtin;
    } else if (/^\d{12}$/.test(gtin)) {
      offers.gtin12 = gtin;
    } else if (/^\d{13}$/.test(gtin)) {
      offers.gtin13 = gtin;
    } else if (/^\d{14}$/.test(gtin)) {
      offers.gtin14 = gtin;
    } else {
      offers.gtin = gtin;
    }
  }

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description,
    image: input.image ? [getSeoAbsoluteUrl(input.image)] : undefined,
    url: getSeoAbsoluteUrl(input.url),
    brand: brand
      ? {
          "@type": "Brand",
          name: brand,
        }
      : undefined,
    sku: input.sku?.trim() || undefined,
    offers,
    aggregateRating: input.aggregateRating
      ? {
          "@type": "AggregateRating",
          ratingValue: input.aggregateRating.ratingValue.toFixed(1),
          reviewCount: input.aggregateRating.reviewCount,
        }
      : undefined,
    review: reviews.length > 0 ? reviews : undefined,
  };
}
