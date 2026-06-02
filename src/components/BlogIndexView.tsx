import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, ExternalLink } from "lucide-react";
import { useSeoMeta } from "../lib/seo";
import { blogPosts, getBlogCategoryHref, getBlogPostHref } from "../lib/blog";
import { buildBreadcrumbSchema, buildCollectionPageSchema, useJsonLd } from "../lib/schema";

export const BlogIndexView: React.FC = () => {
  const categoryMap = useMemo(() => {
    return blogPosts.reduce<Record<string, { name: string; slug: string; count: number }>>((acc, post) => {
      acc[post.categorySlug] = acc[post.categorySlug] || { name: post.categoryName, slug: post.categorySlug, count: 0 };
      acc[post.categorySlug].count += 1;
      return acc;
    }, {});
  }, []);

  useSeoMeta({
    title: "Blog",
    description: "Conteúdos da VOID Shop sobre carregadores, mouses e iluminação para setup.",
    canonicalPath: "/blog",
    type: "website",
  });

  useJsonLd("blog-index-breadcrumb", buildBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Blog", url: "/blog" },
  ]));
  useJsonLd("blog-index-collection", buildCollectionPageSchema({
    name: "Blog VOID Shop",
    description: "Conteúdos práticos sobre carregadores, mouses e iluminação para setup.",
    url: "/blog",
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:px-8">
      <section className="rounded-3xl border border-outline-variant/70 bg-surface-container p-6 md:p-8">
        <p className="text-[10px] font-mono font-bold uppercase tracking-[0.24em] text-primary">Blog</p>
        <h1 className="mt-2 text-3xl font-black uppercase tracking-tight text-[#0f3f2e] md:text-5xl">Guias rápidos para decidir melhor</h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-on-surface md:text-base">
          Conteúdo curto e prático para responder dúvidas reais antes da compra e levar o usuário para a categoria certa.
        </p>
      </section>

      <section className="mt-8 grid gap-4 md:grid-cols-3">
        {Object.values(categoryMap).map((category) => (
          <Link
            key={category.slug}
            to={getBlogCategoryHref(category.slug)}
            className="rounded-2xl border border-outline-variant/60 bg-surface p-5 transition-colors hover:border-primary/40 hover:bg-surface-container"
          >
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">{category.name}</p>
            <h2 className="mt-2 text-lg font-bold text-[#0f3f2e]">{category.count} conteúdos</h2>
            <span className="mt-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0f3f2e]">
              Ver categoria <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </section>

      <section className="mt-8 grid gap-4 lg:grid-cols-2">
        {blogPosts.map((post) => (
          <article key={post.slug} className="overflow-hidden rounded-3xl border border-outline-variant/60 bg-surface-container">
            <div className="p-6 md:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={getBlogCategoryHref(post.categorySlug)}
                  className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-primary"
                >
                  {post.categoryName}
                </Link>
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-on-surface">{post.readTime}</span>
              </div>
              <h2 className="mt-3 text-2xl font-black tracking-tight text-[#0f3f2e]">{post.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-on-surface">{post.excerpt}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  to={getBlogPostHref(post.slug)}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-black uppercase tracking-wider text-on-primary"
                >
                  Ler artigo <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  to={getBlogCategoryHref(post.categorySlug)}
                  className="inline-flex items-center gap-2 rounded-xl border border-outline-variant/60 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-on-surface hover:border-primary hover:text-primary"
                >
                  Ver categoria <BookOpen className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
            <div className="border-t border-outline-variant/40 bg-black/20 px-6 py-4 md:px-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-on-surface-variant">Produto recomendado</p>
                  <p className="mt-1 text-sm font-semibold text-white">{post.featuredProductName || "Navegar no catálogo"}</p>
                </div>
                {post.featuredProductSlug ? (
                  <Link
                    to={`/produto/${post.featuredProductSlug}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-[10px] font-black uppercase tracking-wider text-white hover:bg-white/10"
                  >
                    Ver produto <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                ) : null}
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
};
