import express from "express";
import path from "path";
import { readFile } from "fs/promises";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import compression from "compression";
import { MercadoPagoConfig, Payment } from "mercadopago";
import { handleMercadoPagoWebhook } from "./api/mercadopago-webhook-core";
import { slugify } from "./src/lib/routes";
import { blogPosts, getCatalogCategoryLabel, normalizeCatalogCategorySlug } from "./src/lib/blog";
import { buildArticleSchema, buildBreadcrumbSchema, buildCollectionPageSchema, buildProductSchema } from "./src/lib/schema";
import { buildProductSeoDescription, buildProductSeoTitle, inferProductBrand } from "./src/lib/productSeo";

dotenv.config();

let stripeClient: Stripe | null = null;
let mercadoPagoPaymentClient: Payment | null = null;
const RESEND_API_KEY = process.env.RESEND_API_KEY || "";
const FROM_EMAIL = process.env.FROM_EMAIL || "VOID Store <noreply@voidstore.com>";

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!stripeClient) stripeClient = new Stripe(key, { apiVersion: "2025-01-27.acacia" as any });
  return stripeClient;
}

function getMercadoPagoPayment() {
  const token = process.env.MP_ACCESS_TOKEN || "";
  if (!token) return null;
  if (!mercadoPagoPaymentClient) {
    const mpClient = new MercadoPagoConfig({ accessToken: token });
    mercadoPagoPaymentClient = new Payment(mpClient);
  }
  return mercadoPagoPaymentClient;
}

async function createPixPaymentViaHttp(params: {
  accessToken: string;
  idempotencyKey: string;
  body: Record<string, any>;
}) {
  const response = await fetch("https://api.mercadopago.com/v1/payments", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.accessToken}`,
      "Content-Type": "application/json",
      "X-Idempotency-Key": params.idempotencyKey,
    },
    body: JSON.stringify(params.body),
  });

  const payload = await response.json().catch(() => ({} as any));
  if (!response.ok) {
    const causeList = Array.isArray(payload?.cause)
      ? payload.cause
          .map((c: any) => String(c?.description || c?.code || "").trim())
          .filter(Boolean)
          .join(" | ")
      : "";
    const msgBase = String(payload?.message || payload?.error || `HTTP ${response.status}`);
    const message = causeList ? `${msgBase} (${causeList})` : msgBase;
    const err: any = new Error(message);
    err.status = response.status;
    err.payload = payload;
    throw err;
  }

  return payload;
}

async function sendViaResend(to: string, subject: string, html: string): Promise<void> {
  if (!RESEND_API_KEY || !to) return;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM_EMAIL, to, subject, html }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body?.message || `Resend error: ${res.status}`);
  }
}

function getPublicSiteUrl(req?: express.Request) {
  const envUrl = (process.env.VITE_PUBLIC_SITE_URL || process.env.ALLOWED_ORIGIN || "").trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  const origin = req?.headers.origin || "";
  if (origin) return origin.replace(/\/+$/, "");
  return "http://localhost:3000";
}

async function getSitemapUrls(siteUrl: string) {
  const staticPaths = [
    "/",
    "/catalogo",
    "/blog",
    "/carrinho",
    "/checkout",
    "/login",
    "/perfil",
    "/sobre",
    "/contato",
    "/trocas-e-devolucoes",
    "/politica-de-privacidade",
    "/termos-de-uso",
  ];

  const urls = staticPaths.map((path) => `${siteUrl}${path}`);
  blogPosts.forEach((post) => {
    urls.push(`${siteUrl}/blog/${post.slug}`);
  });
  const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
  if (!supabaseUrl || !supabaseAnonKey) return urls;

  try {
    const client = createClient(supabaseUrl, supabaseAnonKey);
    const [categoriesResult, productsResult] = await Promise.all([
      client.from("categories").select("slug, name"),
      client.from("products").select("slug, name"),
    ]);

    const categorySlugs = new Set<string>();
    (categoriesResult.data || []).forEach((category: any) => {
      const slug = String(category?.slug || "").trim();
      if (slug) categorySlugs.add(slug);
      const fallbackSlug = slugify(String(category?.name || ""));
      if (fallbackSlug) categorySlugs.add(fallbackSlug);
    });
    (productsResult.data || []).forEach((product: any) => {
      const slug = String(product?.slug || "").trim() || slugify(String(product?.name || ""));
      if (slug) urls.push(`${siteUrl}/produto/${slug}`);
    });
    categorySlugs.forEach((slug) => {
      urls.push(`${siteUrl}/catalogo/${slug}`);
    });
  } catch (error) {
    console.warn("sitemap generation failed:", (error as any)?.message || error);
  }

  return Array.from(new Set(urls));
}

function buildSitemapXml(urls: string[]) {
  const now = new Date().toISOString();
  const entries = urls
    .map((url) => `  <url><loc>${url}</loc><lastmod>${now}</lastmod><changefreq>weekly</changefreq><priority>${url.endsWith("/") ? "1.0" : "0.7"}</priority></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>`;
}

function escapeHtml(value: string) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripHtml(value: string) {
  return String(value || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

type RouteSeoMeta = {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  ogImage: string;
  ogType?: string;
  extraHead?: string;
};

function injectSeoTemplate(template: string, meta: RouteSeoMeta) {
  const replacements: Record<string, string> = {
    __VOID_TITLE__: escapeHtml(meta.title),
    __VOID_DESCRIPTION__: escapeHtml(meta.description),
    __VOID_ROBOTS__: escapeHtml(meta.robots),
    __VOID_OG_TYPE__: escapeHtml(meta.ogType || "website"),
    __VOID_OG_TITLE__: escapeHtml(meta.title),
    __VOID_OG_DESCRIPTION__: escapeHtml(meta.description),
    __VOID_OG_IMAGE__: escapeHtml(meta.ogImage),
    __VOID_OG_URL__: escapeHtml(meta.canonical),
    __VOID_TWITTER_TITLE__: escapeHtml(meta.title),
    __VOID_TWITTER_DESCRIPTION__: escapeHtml(meta.description),
    __VOID_TWITTER_IMAGE__: escapeHtml(meta.ogImage),
    __VOID_CANONICAL__: escapeHtml(meta.canonical),
  };

  let html = template;
  Object.entries(replacements).forEach(([placeholder, value]) => {
    html = html.split(placeholder).join(value);
  });
  html = html.replace("<!--VOID_EXTRA_HEAD-->", meta.extraHead || "");
  return html;
}

function normalizePathname(pathname: string) {
  const trimmed = String(pathname || "/").split("?")[0].split("#")[0] || "/";
  if (trimmed === "/") return "/";
  return trimmed.replace(/\/+$/, "") || "/";
}

function absoluteUrl(siteUrl: string, pathname: string) {
  const base = siteUrl.replace(/\/+$/, "");
  const normalized = normalizePathname(pathname);
  return normalized === "/" ? base : `${base}${normalized}`;
}

function buildJsonLdScript(id: string, data: unknown) {
  return `<script type="application/ld+json" id="${escapeHtml(id)}">${JSON.stringify(data)}</script>`;
}

async function resolveSeoMeta(siteUrl: string, pathname: string, req: express.Request) {
  const normalizedPath = normalizePathname(pathname);
  const canonical = absoluteUrl(siteUrl, normalizedPath);
  const defaultMeta: RouteSeoMeta = {
    title: "VOID Shop | Periféricos, acessórios e tecnologia",
    description: "VOID Shop: periféricos, acessórios e tecnologia para setup, produtividade e performance.",
    canonical,
    robots: "index, follow",
    ogImage: absoluteUrl(siteUrl, "/favicon.svg"),
    ogType: "website",
  };

  const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
  const canQueryDb = !!(supabaseUrl && supabaseAnonKey);
  const client = canQueryDb ? createClient(supabaseUrl, supabaseAnonKey) : null;

  if (normalizedPath === "/" || normalizedPath === "/catalogo") {
    return defaultMeta;
  }

  if (normalizedPath === "/checkout/sucesso") {
    return {
      ...defaultMeta,
      title: "Checkout confirmado | VOID Shop",
      description: "Pedido confirmado com sucesso.",
      canonical,
      robots: "noindex, nofollow",
    };
  }

  if (normalizedPath === "/checkout/cancelado") {
    return {
      ...defaultMeta,
      title: "Checkout cancelado | VOID Shop",
      description: "Seu carrinho foi preservado para tentar novamente.",
      canonical,
      robots: "noindex, nofollow",
    };
  }

  if (normalizedPath.startsWith("/catalogo/")) {
    const slug = normalizedPath.split("/").pop() || "";
    const canonicalSlug = normalizeCatalogCategorySlug(slug);
    let category: any = null;
    if (client) {
      const { data } = await client.from("categories").select("slug, name").eq("slug", canonicalSlug || slug).maybeSingle();
      category = data;
      if (!category) {
        const fallback = await client.from("categories").select("slug, name").eq("name", getCatalogCategoryLabel(canonicalSlug || slug)).maybeSingle();
        category = fallback.data;
      }
    }
    const categoryName = category?.name || getCatalogCategoryLabel(canonicalSlug || slug);
    const title = `${categoryName} | VOID Shop`;
    const description = `Encontre ${categoryName.toLowerCase()} com curadoria, comparação e compra rápida na VOID Shop.`;
    const extraHead = [
      buildJsonLdScript(
        "void-jsonld",
        buildCollectionPageSchema({
          name: categoryName,
          description,
          url: normalizedPath,
        }),
      ),
      buildJsonLdScript(
        "void-breadcrumb",
        buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Catálogo", url: "/catalogo" },
          { name: categoryName, url: normalizedPath },
        ]),
      ),
    ].join("");
    return { ...defaultMeta, title, description, canonical: absoluteUrl(siteUrl, `/catalogo/${canonicalSlug || slug}`), extraHead };
  }

  if (normalizedPath.startsWith("/produto/")) {
    const slug = normalizedPath.split("/").pop() || "";
    let product: any = null;
    if (client) {
      const { data } = await client
        .from("products")
        .select("slug, name, brand, sku, gtin, ean, seo_title, seo_description, category, price, stock, description, image, rating, reviews_count, subtitle, tag")
        .eq("slug", slug)
        .maybeSingle();
      product = data;
      if (!product) {
        const fallback = await client
          .from("products")
          .select("slug, name, brand, sku, gtin, ean, seo_title, seo_description, category, price, stock, description, image, rating, reviews_count, subtitle, tag")
          .filter("name", "ilike", slug.replace(/-/g, " "))
          .maybeSingle();
        product = fallback.data;
      }
    }

    const name = String(product?.name || slug.replace(/-/g, " "));
    const productData = {
      id: String(product?.slug || slug || name),
      slug: String(product?.slug || slug || name),
      name,
      brand: product?.brand || inferProductBrand(product || { name }) || undefined,
      sku: product?.sku || null,
      gtin: product?.gtin || product?.ean || null,
      seoTitle: product?.seo_title || null,
      seoDescription: product?.seo_description || null,
      category: String(product?.category || "catalogo"),
      price: Number(product?.price || 0),
      stock: Number(product?.stock ?? 0),
      description: String(product?.description || name),
      image: String(product?.image || "/favicon.svg"),
      subtitle: product?.subtitle || undefined,
      tag: product?.tag || undefined,
      rating: product?.rating ? Number(product.rating) : undefined,
      reviewsCount: product?.reviews_count ? Number(product.reviews_count) : undefined,
    } as any;

    const title = buildProductSeoTitle(productData);
    const description = buildProductSeoDescription(productData);
    const categorySlug = slugify(String(productData.category || ""));
    const extraHead = [
      buildJsonLdScript(
        "void-jsonld",
        buildProductSchema({
          name: productData.name,
          description,
          url: normalizedPath,
          image: productData.image,
          brand: productData.brand || null,
          sku: productData.sku || null,
          gtin: productData.gtin || null,
          price: productData.price,
          availability: productData.stock === 0 ? "OutOfStock" : "InStock",
          aggregateRating: productData.rating
            ? {
                ratingValue: Number(productData.rating),
                reviewCount: Number(productData.reviewsCount || 1),
              }
            : null,
        }),
      ),
      buildJsonLdScript(
        "void-breadcrumb",
        buildBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Catálogo", url: "/catalogo" },
          { name: productData.category || "Categoria", url: `/catalogo/${categorySlug}` },
          { name: productData.name, url: normalizedPath },
        ]),
      ),
    ].join("");
    return {
      ...defaultMeta,
      title,
      description,
      canonical,
      ogType: "product",
      ogImage: absoluteUrl(siteUrl, productData.image),
      extraHead,
    };
  }

  if (normalizedPath === "/blog") {
    const title = "Blog | VOID Shop";
    const description = "Guias práticos sobre power banks, mouses e iluminação para melhorar sua compra.";
    const extraHead = buildJsonLdScript(
      "void-jsonld",
      buildCollectionPageSchema({
        name: "Blog",
        description,
        url: "/blog",
      }),
    );
    return { ...defaultMeta, title, description, canonical, extraHead };
  }

  if (normalizedPath.startsWith("/blog/")) {
    const slug = normalizedPath.split("/").pop() || "";
    const post = blogPosts.find((item) => item.slug === slug) || null;
    if (post) {
      const title = `${post.title} | VOID Shop`;
      const description = post.description || post.excerpt;
      const extraHead = buildJsonLdScript(
        "void-jsonld",
        buildArticleSchema({
          headline: post.title,
          description,
          url: normalizedPath,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
        }),
      );
      return { ...defaultMeta, title, description, canonical, ogType: "article", extraHead };
    }
  }

  const routeMetaMap: Record<string, { title: string; description: string }> = {
    "/carrinho": { title: "Carrinho | VOID Shop", description: "Revise seus itens e finalize sua compra na VOID Shop." },
    "/checkout": { title: "Checkout | VOID Shop", description: "Finalize sua compra com segurança na VOID Shop." },
    "/login": { title: "Login | VOID Shop", description: "Acesse sua conta VOID Shop para acompanhar pedidos e finalizar compras." },
    "/perfil": { title: "Perfil | VOID Shop", description: "Gerencie seus dados, pedidos e preferências na VOID Shop." },
    "/sobre": { title: "Sobre | VOID Shop", description: "Conheça a VOID Shop e a curadoria de tecnologia para setup e produtividade." },
    "/contato": { title: "Contato | VOID Shop", description: "Fale com a VOID Shop para suporte, trocas e dúvidas sobre pedidos." },
    "/trocas-e-devolucoes": { title: "Trocas e devoluções | VOID Shop", description: "Veja as regras de trocas e devoluções da VOID Shop." },
    "/politica-de-privacidade": { title: "Política de privacidade | VOID Shop", description: "Entenda como a VOID Shop trata dados pessoais e privacidade." },
    "/termos-de-uso": { title: "Termos de uso | VOID Shop", description: "Leia os termos de uso da VOID Shop." },
    "/favoritos": { title: "Favoritos | VOID Shop", description: "Lista de favoritos da VOID Shop." },
    "/promocoes": { title: "Promoções | VOID Shop", description: "Promoções e destaques da VOID Shop." },
    "/admin": { title: "Admin | VOID Shop", description: "Painel administrativo VOID Shop." },
  };

  const fallback = routeMetaMap[normalizedPath];
  if (fallback) {
    const noIndexPaths = new Set(["/carrinho", "/checkout", "/login", "/perfil", "/favoritos", "/promocoes", "/admin"]);
    return {
      ...defaultMeta,
      title: fallback.title,
      description: fallback.description,
      canonical,
      robots: noIndexPaths.has(normalizedPath) ? "noindex, nofollow" : defaultMeta.robots,
    };
  }

  if (normalizedPath.startsWith("/perfil/pedidos")) {
    return {
      ...defaultMeta,
      title: "Pedidos | VOID Shop",
      description: "Acompanhe seus pedidos e status de entrega na VOID Shop.",
      canonical,
      robots: "noindex, nofollow",
    };
  }

  return defaultMeta;
}

async function renderRouteHtml(template: string, siteUrl: string, pathname: string, req: express.Request) {
  const meta = await resolveSeoMeta(siteUrl, pathname, req);
  return injectSeoTemplate(template, meta);
}

function shouldServeHtml(req: express.Request) {
  if (req.method !== "GET") return false;
  const accept = String(req.headers.accept || "");
  if (!accept.includes("text/html")) return false;
  const pathname = normalizePathname(req.path);
  if (pathname.startsWith("/api/")) return false;
  if (path.extname(pathname)) return false;
  return true;
}

function orderEmailHtml(order: any) {
  const itemsHtml = (order.items || [])
    .map((it: any) => `<li>${it.quantity}x ${it.name} - R$${Number(it.price).toFixed(2)}</li>`)
    .join("");
  return `
    <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;padding:16px;">
      <h2>Pedido confirmado</h2>
      <p>Seu pagamento foi confirmado com sucesso.</p>
      <p><strong>Pedido:</strong> ${order.displayId || order.id}</p>
      <p><strong>Total:</strong> R$${Number(order.grandTotal || 0).toFixed(2)}</p>
      <ul>${itemsHtml}</ul>
    </div>
  `;
}

async function createOrderFromSession(sessionId: string) {
  const stripe = getStripe();
  const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "";
  if (!stripe) throw new Error("Stripe not configured");
  if (!supabaseUrl || !serviceRole) throw new Error("Supabase server config missing");

  const supabase = createClient(supabaseUrl, serviceRole);
  const exists = await supabase.from("orders").select("id, display_id").eq("stripe_session_id", sessionId).maybeSingle();
  if (!exists.error && exists.data?.id) return { orderId: exists.data.id, displayId: exists.data.display_id, created: false };

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid") throw new Error("Pagamento ainda nao confirmado.");

  const userId = session.metadata?.user_id;
  if (!userId) throw new Error("Sessao sem user_id em metadata.");

  let cart: Array<{ productId: string; quantity: number }> = [];
  try { cart = JSON.parse(session.metadata?.cart_json || "[]"); } catch {}

  const ids = [...new Set(cart.map((it) => String(it.productId)).filter(Boolean))];
  let dbProducts: any[] = [];
  if (ids.length) {
    const withStock = await supabase.from("products").select("id, name, image, price, stock").in("id", ids);
    if (!withStock.error) dbProducts = withStock.data || [];
    else {
      const noStock = await supabase.from("products").select("id, name, image, price").in("id", ids);
      dbProducts = (noStock.data || []).map((p: any) => ({ ...p, stock: Number.MAX_SAFE_INTEGER }));
    }
  }
  const map = new Map((dbProducts || []).map((p: any) => [String(p.id), p]));
  const items = cart.map((it) => {
    const p = map.get(it.productId);
    if (!p) return null;
    return { id: String(p.id), name: String(p.name), quantity: Math.max(1, Number(it.quantity) || 1), price: Number(p.price) || 0, image: p.image || "" };
  }).filter(Boolean) as any[];
  const subtotal = items.reduce((acc, it) => acc + it.price * it.quantity, 0);
  for (const it of items) {
    const current = map.get(it.id);
    const available = Math.max(0, Number(current?.stock) || 0);
    if (it.quantity > available) throw new Error(`Estoque insuficiente para ${it.name}. Disponivel: ${available}.`);
  }

  const inserted = await supabase.from("orders").insert({
    user_id: userId,
    user_email: session.customer_details?.email || null,
    items,
    subtotal,
    grand_total: subtotal,
    status: "PAID",
    payment_status: "paid",
    stripe_session_id: session.id,
    payment_intent_id: typeof session.payment_intent === "string" ? session.payment_intent : null,
    date: new Date().toISOString().slice(0, 10),
  }).select("id, display_id").single();
  if (inserted.error) {
    const isDuplicateSession =
      inserted.error.code === "23505" &&
      String(inserted.error.message || "").includes("orders_stripe_session_id_key");
    if (isDuplicateSession) {
      const existingAfterConflict = await supabase
        .from("orders")
        .select("id, display_id")
        .eq("stripe_session_id", session.id)
        .maybeSingle();
      if (!existingAfterConflict.error && existingAfterConflict.data?.id) {
        return {
          orderId: existingAfterConflict.data.id,
          displayId: existingAfterConflict.data.display_id,
          created: false,
        };
      }
    }
    throw inserted.error;
  }
  for (const it of items) {
    const current = map.get(it.id);
    const available = Math.max(0, Number(current?.stock) || 0);
    if (!Number.isFinite(available) || available === Number.MAX_SAFE_INTEGER) continue;
    await supabase.from("products").update({ stock: Math.max(0, available - it.quantity) }).eq("id", it.id);
  }

  try {
    await sendViaResend(
      session.customer_details?.email || "",
      `Pedido ${inserted.data?.display_id || inserted.data?.id} confirmado - VOID`,
      orderEmailHtml({
        id: inserted.data?.id,
        displayId: inserted.data?.display_id,
        items,
        grandTotal: subtotal,
      }),
    );
  } catch (emailErr: any) {
    console.error("order email send error:", emailErr?.message || emailErr);
  }

  return { orderId: inserted.data?.id, displayId: inserted.data?.display_id, created: true };
}

async function startServer() {
  const app = express();
  const PORT = 3000;
  app.use(
    compression({
      level: 6,
      threshold: 1024,
      filter: (req, res) => {
        const url = req.url || "";
        if (/\.(?:png|jpe?g|gif|webp|avif|mp4|webm|zip|gz|br)$/i.test(url)) return false;
        return compression.filter(req, res);
      },
    }),
  );

  app.post("/api/stripe-webhook", express.raw({ type: "application/json" }), async (req, res) => {
    try {
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";
      if (!webhookSecret) return res.status(500).send("Webhook secret missing");
      const stripe = getStripe();
      if (!stripe) return res.status(500).send("Stripe not configured");
      const signature = req.headers["stripe-signature"] as string;
      const event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
      if (event.type === "checkout.session.completed") {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.id) await createOrderFromSession(session.id);
      }
      return res.status(200).json({ received: true });
    } catch (err: any) {
      console.error("stripe-webhook error:", err.message);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }
  });

  app.post("/api/mercadopago-webhook", express.raw({ type: "application/json" }), async (req, res) => {
    try {
      const result = await handleMercadoPagoWebhook({
        method: String(req.method || ""),
        rawBody: req.body,
        query: req.query as any,
        headers: req.headers as any,
      });
      return res.status(result.status).json(result.body);
    } catch (err: any) {
      console.error("mercadopago-webhook error:", err?.message || err);
      return res.status(500).json({ error: "Erro interno no webhook do Mercado Pago." });
    }
  });

  app.use(express.json());

  app.get("/robots.txt", (req, res) => {
    const siteUrl = getPublicSiteUrl(req);
    res.type("text/plain").send(`User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
  });

  app.get("/sitemap.xml", async (req, res) => {
    try {
      const siteUrl = getPublicSiteUrl(req);
      const urls = await getSitemapUrls(siteUrl);
      res.setHeader("Content-Type", "application/xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
      res.send(buildSitemapXml(urls));
    } catch (error: any) {
      console.error("sitemap error:", error?.message || error);
      res.status(500).type("text/plain").send("Unable to generate sitemap.");
    }
  });

  // Mercado Pago: criar cobranca Pix QR Code
  app.post("/api/create-pix-charge", async (req, res) => {
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const { accessToken, items } = req.body || {};
      if (!Array.isArray(items) || !items.length)
        return res.status(400).json({ error: "Carrinho vazio." });

      const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
      const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
      const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "";
      const mpPayment = getMercadoPagoPayment();

      if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey || !mpPayment)
        return res.status(500).json({ error: "ConfiguraÃ§Ã£o de servidor incompleta." });

      const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
      const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);

      const { data: userData, error: userError } = await supabaseAuth.auth.getUser(accessToken);
      if (userError || !userData?.user?.id)
        return res.status(401).json({ error: "Token invÃ¡lido." });
      const existingPending = await supabaseAdmin
        .from("orders")
        .select("id,status,payment_status,payment_intent_id")
        .eq("user_id", userData.user.id)
        .in("status", ["PENDING_PIX", "AWAITING_PAYMENT"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!existingPending.error && existingPending.data?.id) {
        // Recover: try to return the existing PIX QR code instead of blocking
        const existingOrder = existingPending.data;
        const existingPaymentId = existingOrder.payment_intent_id ? String(existingOrder.payment_intent_id) : null;
        if (existingPaymentId) {
          try {
            const mpPaymentData: any = await mpPayment.get({ id: existingPaymentId });
            const mpStatus = String(mpPaymentData?.status || "").toLowerCase();
            if (!["cancelled", "rejected", "expired"].includes(mpStatus)) {
              const txData = mpPaymentData?.point_of_interaction?.transaction_data;
              const brCodeRecov = txData?.qr_code;
              const qrBase64Recov = txData?.qr_code_base64;
              const expiresAtRecov = mpPaymentData?.date_of_expiration ?? new Date(Date.now() + 30 * 60 * 1000).toISOString();
              if (brCodeRecov && qrBase64Recov) {
                return res.status(200).json({
                  success: true,
                  existing: true,
                  existingOrderId: existingOrder.id,
                  orderId: existingOrder.id,
                  brCode: brCodeRecov,
                  brCodeBase64: qrBase64Recov.startsWith("data:") ? qrBase64Recov : `data:image/png;base64,${qrBase64Recov}`,
                  expiresAt: expiresAtRecov,
                  recovered: true,
                });
              }

              return res.status(200).json({
                success: true,
                existing: true,
                existingOrderId: existingOrder.id,
                orderId: existingOrder.id,
                mpError: true,
              });
            }
            // Expired/cancelled in MP: mark order as cancelled so a new one can be created
            await supabaseAdmin.from("orders").update({ status: "CANCELLED", payment_status: "expired" }).eq("id", existingOrder.id);
          } catch (_) {
            // MP lookup failed: keep pending order and let frontend continue with pending flow
            return res.status(200).json({
              success: true,
              existing: true,
              existingOrderId: existingOrder.id,
              orderId: existingOrder.id,
              mpError: true,
            });
          }
        } else {
          return res.status(200).json({
            success: true,
            existing: true,
            existingOrderId: existingOrder.id,
            orderId: existingOrder.id,
            mpError: true,
          });
        }
      }

      const sanitized = items
        .map((item: any) => ({
          productId: String(item.productId || "").trim(),
          quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
        }))
        .filter((it: any) => !!it.productId);
      if (!sanitized.length) return res.status(400).json({ error: "Itens invÃ¡lidos." });

      const ids = [...new Set(sanitized.map((i: any) => i.productId))];
      const productsResult = await supabaseAdmin
        .from("products")
        .select("id,name,price,image")
        .in("id", ids);
      if (productsResult.error)
        return res.status(500).json({ error: "Falha ao consultar produtos." });

      const productMap = new Map(
        (productsResult.data || []).map((p: any) => [String(p.id), p])
      );
      const orderItems = sanitized.map((item: any) => {
        const p = productMap.get(item.productId);
        if (!p) throw new Error(`Produto nÃ£o encontrado: ${item.productId}`);
        return { id: p.id, name: p.name, image: p.image, price: Number(p.price) || 0, quantity: item.quantity };
      });

      const subtotal = orderItems.reduce((acc: number, item: any) => acc + item.price * item.quantity, 0);
      const shipping = subtotal > 500 ? 0 : 25;
      const grandTotal = subtotal + shipping;
      // ── MP FIRST, then persist order ────────────────────────────────────────
      // Reason: if MP fails, we don't want an orphan order with PENDING_PIX
      // and no payment_intent_id blocking future attempts.
      const displayId = `PIX-${Date.now()}`;
      const payerEmail = (userData.user.email || "").trim();
      if (!payerEmail || !payerEmail.includes("@")) {
        return res.status(400).json({ error: "E-mail do usuário inválido para gerar cobrança PIX." });
      }

      const expirationDate = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      const idempotencyKey = `pix-${userData.user.id}-${Date.now()}`;
      const mpAccessToken = process.env.MP_ACCESS_TOKEN || "";
      const basePaymentBody = {
        transaction_amount: Number(grandTotal.toFixed(2)),
        description: `Pedido VoidShop`,
        payment_method_id: "pix",
        payer: { email: payerEmail },
        external_reference: displayId,
        date_of_expiration: expirationDate,
        metadata: { user_id: userData.user.id },
      };

      let paymentResult: any;
      try {
        paymentResult = await createPixPaymentViaHttp({
          accessToken: mpAccessToken,
          idempotencyKey,
          body: basePaymentBody,
        });
      } catch (mpErr: any) {
        const rawMsg = String(mpErr?.message || "");
        const msg = rawMsg || String(mpErr);
        console.error("MercadoPago create error:", msg);

        // Retry único para falhas transitórias de comunicação do MP.
        if (msg.toLowerCase().includes("communication_error")) {
          try {
            const fallbackBody = { ...basePaymentBody };
            delete (fallbackBody as any).date_of_expiration;
            paymentResult = await createPixPaymentViaHttp({
              accessToken: mpAccessToken,
              idempotencyKey: `${idempotencyKey}-retry`,
              body: fallbackBody,
            });
          } catch (retryErr: any) {
            const retryMsg = String(retryErr?.message || retryErr);
            console.error("MercadoPago create retry error:", retryMsg);
            return res.status(502).json({ error: `Falha ao criar cobrança PIX no Mercado Pago: ${retryMsg}` });
          }
        } else {
          return res.status(502).json({ error: `Falha ao criar cobrança PIX no Mercado Pago: ${msg}` });
        }
      }

      const transactionData = paymentResult?.point_of_interaction?.transaction_data;
      const brCode = transactionData?.qr_code;
      const qrCodeBase64 = transactionData?.qr_code_base64;
      const paymentId = paymentResult?.id ? String(paymentResult.id) : null;
      const expiresAt = paymentResult?.date_of_expiration ?? expirationDate;

      if (!brCode || !qrCodeBase64 || !paymentId) {
        return res.status(502).json({ error: "Resposta Pix sem dados de QR Code/ID do pagamento." });
      }

      // MP succeeded — now persist the order with payment_intent_id already set
      const insertOrder = await supabaseAdmin
        .from("orders")
        .insert({
          display_id: displayId,
          user_id: userData.user.id,
          user_email: userData.user.email || null,
          items: orderItems,
          subtotal,
          grand_total: grandTotal,
          status: "PENDING_PIX",
          payment_status: "pending_pix",
          payment_intent_id: paymentId,
          date: new Date().toISOString().slice(0, 10),
        })
        .select("id")
        .single();
      if (insertOrder.error || !insertOrder.data?.id) {
        return res.status(500).json({ error: `Falha ao registrar pedido: ${insertOrder.error?.message || "sem id retornado"}` });
      }
      const orderId = String(insertOrder.data.id);

      return res.status(200).json({
        orderId,
        brCode,
        brCodeBase64: qrCodeBase64.startsWith("data:") ? qrCodeBase64 : `data:image/png;base64,${qrCodeBase64}`,
        expiresAt,
      });
    } catch (err: any) {
      console.error("create-pix-charge error:", err?.message || err);
      return res.status(500).json({ error: err?.message || "Erro interno ao criar cobranÃ§a Pix." });
    }
  });

  // Mercado Pago: verificar status do pagamento Pix (polling)
  app.post("/api/check-pix-charge", async (req, res) => {
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const orderId = String(req.body?.orderId || "").trim();
      const authHeader = String(req.headers.authorization || "");
      const accessToken = authHeader.toLowerCase().startsWith("bearer ")
        ? authHeader.slice(7).trim()
        : String(req.body?.accessToken || "").trim();
      if (!orderId) return res.status(400).json({ error: "orderId obrigatÃ³rio." });
      if (!accessToken) return res.status(401).json({ error: "Sessao ausente." });

      const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
      const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
      const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "";
      const mpPayment = getMercadoPagoPayment();

      if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey || !mpPayment)
        return res.status(500).json({ error: "ConfiguraÃ§Ã£o de servidor incompleta." });

      // Valida o token do usuÃ¡rio
      const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
      const { data: userData, error: userError } = await supabaseAuth.auth.getUser(accessToken);
      if (userError || !userData?.user?.id)
        return res.status(401).json({ error: "Token invÃ¡lido." });

      const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);
      const { data: order, error: orderError } = await supabaseAdmin
        .from("orders")
        .select("id, status, payment_status, payment_intent_id")
        .eq("id", orderId)
        .eq("user_id", userData.user.id)
        .maybeSingle();

      if (orderError || !order)
        return res.status(404).json({ error: "Pedido nÃ£o encontrado." });

      // Se jÃ¡ estÃ¡ pago no DB (webhook jÃ¡ chegou), retorna direto
      if (["PAID", "CANCELLED", "REFUNDED"].includes(order.status)) {
        return res.status(200).json({ status: order.status, payment_status: order.payment_status });
      }

      if (order.payment_intent_id) {
        const paymentInfo: any = await mpPayment.get({ id: String(order.payment_intent_id) });
        const remoteStatus = String(paymentInfo?.status || "").toLowerCase();

        if (remoteStatus === "approved") {
          await supabaseAdmin
            .from("orders")
            .update({ status: "PAID", payment_status: "paid" })
            .eq("id", orderId);
          return res.status(200).json({ status: "PAID", payment_status: "paid" });
        }
        if (["cancelled", "rejected"].includes(remoteStatus)) {
          await supabaseAdmin
            .from("orders")
            .update({ status: "CANCELLED", payment_status: "expired" })
            .eq("id", orderId);
          return res.status(200).json({ status: "CANCELLED", payment_status: "expired" });
        }
      }

      return res.status(200).json({ status: order.status, payment_status: order.payment_status });
    } catch (err: any) {
      console.error("check-pix-charge error:", err?.message || err);
      return res.status(500).json({ error: err?.message || "Erro interno ao verificar Pix." });
    }
  });


  app.post("/api/create-checkout-session", async (req, res) => {
    try {
      const { items, successUrl, cancelUrl, accessToken } = req.body || {};
      if (!items || !Array.isArray(items) || !items.length) return res.status(400).json({ error: "Carrinho vazio ou invalido." });
      if (!accessToken) return res.status(401).json({ error: "Sessao de autenticacao ausente." });

      const supabaseUrl = process.env.VITE_SUPABASE_URL || "";
      const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || "";
      const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || "";
      if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) return res.status(500).json({ error: "Configuracao Supabase incompleta no servidor." });

      const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey);
      const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey);
      const { data: userData, error: userError } = await supabaseAuth.auth.getUser(accessToken);
      if (userError || !userData?.user?.id) return res.status(401).json({ error: "Token de autenticacao invalido." });

      const sanitized = items.map((item: any) => ({ productId: String(item.productId || "").trim(), quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)) })).filter((it: any) => !!it.productId);
      if (!sanitized.length) return res.status(400).json({ error: "Nenhum item valido para checkout." });

      const ids = [...new Set(sanitized.map((it: any) => it.productId))];
      let dbProducts: any[] | null = null;
      let prodErr: any = null;
      const withStock = await supabaseAdmin.from("products").select("id, name, description, image, price, stock").in("id", ids);
      if (!withStock.error) {
        dbProducts = withStock.data;
      } else {
        const noStock = await supabaseAdmin.from("products").select("id, name, description, image, price").in("id", ids);
        dbProducts = (noStock.data || []).map((p: any) => ({ ...p, stock: Number.MAX_SAFE_INTEGER }));
        prodErr = noStock.error;
      }
      if (prodErr) return res.status(500).json({ error: "Falha ao consultar produtos no banco." });

      const map = new Map((dbProducts || []).map((p: any) => [String(p.id), p]));
      const lineItems = sanitized.map((item: any) => {
        const p = map.get(item.productId);
        if (!p) throw new Error(`Produto nao encontrado: ${item.productId}`);
        const stock = Math.max(0, Number(p.stock) || 0);
        if (item.quantity > stock) throw new Error(`Estoque insuficiente para produto: ${p.id}. Disponivel: ${stock}`);
        const price = Number(p.price);
        if (!isFinite(price) || price <= 0) throw new Error(`Preco invalido para produto: ${p.id}`);
        return {
          price_data: {
            currency: "brl",
            product_data: { name: String(p.name || `Produto ${p.id}`).slice(0, 250), images: p.image ? [p.image] : [], description: p.description ? String(p.description).slice(0, 500) : "" },
            unit_amount: Math.round(price * 100),
          },
          quantity: item.quantity,
        };
      });

      const stripe = getStripe();
      if (!stripe) return res.status(500).json({ error: "Chave STRIPE_SECRET_KEY nao encontrada no servidor." });
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: lineItems,
        mode: "payment",
        metadata: { user_id: userData.user.id, cart_json: JSON.stringify(sanitized).slice(0, 500) },
        success_url: successUrl || `${req.headers.origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: cancelUrl || `${req.headers.origin}/?payment=cancel`,
      });
      return res.json({ id: session.id, url: session.url });
    } catch (err: any) {
      console.error("Stripe Session Creation Error:", err);
      return res.status(500).json({ error: err?.message || "Erro ao produzir a sessao Stripe" });
    }
  });

  app.post("/api/confirm-checkout-session", async (req, res) => {
    try {
      const sessionId = String(req.body?.sessionId || "").trim();
      if (!sessionId) return res.status(400).json({ error: "sessionId obrigatorio." });
      const result = await createOrderFromSession(sessionId);
      return res.json({ ok: true, ...result });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || "Falha ao confirmar checkout." });
    }
  });

  app.post("/api/abacatepay-simulate-payment", async (req, res) => {
    try {
      const pixId = String(req.body?.pixId || req.query?.pixId || "").trim();
      if (!pixId) return res.status(400).json({ error: "pixId obrigatorio." });

      const apiKey = process.env.ABACATEPAY_API_KEY_V1 || process.env.ABACATEPAY_API_KEY || "";
      if (!apiKey) return res.status(500).json({ error: "Chave ABACATEPAY_API_KEY_V1 nao configurada." });

      const upstream = await fetch(`https://api.abacatepay.com/v1/pixQrCode/simulate-payment?id=${encodeURIComponent(pixId)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ metadata: req.body?.metadata || {} }),
      });

      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return res.status(upstream.status).json({
          error: data?.error || "Falha ao simular pagamento PIX na AbacatePay.",
          details: data,
        });
      }

      return res.status(200).json(data);
    } catch (err: any) {
      console.error("abacatepay-simulate-payment error:", err?.message || err);
      return res.status(500).json({ error: "Erro interno ao simular pagamento PIX." });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.get("*", async (req, res, next) => {
      if (!shouldServeHtml(req)) return next();
      try {
        const template = await readFile(path.join(process.cwd(), "index.html"), "utf-8");
        const siteUrl = getPublicSiteUrl(req);
        const html = await renderRouteHtml(template, siteUrl, req.path, req);
        const transformed = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).type("text/html").send(transformed);
      } catch (error) {
        next(error);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(
      express.static(distPath, {
        index: false,
        maxAge: "1y",
        immutable: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".html")) {
            res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
          }
        },
      }),
    );
    app.get("*", async (req, res, next) => {
      if (!shouldServeHtml(req)) return next();
      try {
        const template = await readFile(path.join(distPath, "index.html"), "utf-8");
        const siteUrl = getPublicSiteUrl(req);
        const html = await renderRouteHtml(template, siteUrl, req.path, req);
        res.status(200).type("text/html").send(html);
      } catch (error) {
        next(error);
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => console.log(`Server running on http://0.0.0.0:${PORT}`));
}

startServer();
