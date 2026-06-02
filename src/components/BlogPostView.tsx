import React, { useMemo } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, BookOpen, ShoppingCart } from "lucide-react";
import { useApp } from "../context";
import { useSeoMeta } from "../lib/seo";
import { blogPath, slugify } from "../lib/routes";
import { getBlogCategoryHref, getBlogPostBySlug, getBlogPostHref, getBlogRelatedPosts } from "../lib/blog";
import { buildArticleSchema, buildBreadcrumbSchema, useJsonLd } from "../lib/schema";

export const BlogPostView: React.FC = () => {
  const { slug } = useParams();
  const location = useLocation();
  const { products } = useApp();
  const post = getBlogPostBySlug(slug);

  const featuredProduct = useMemo(() => {
    if (!post?.featuredProductSlug) return null;
    return products.find((item) => slugify(item.name) === post.featuredProductSlug || item.id === post.featuredProductSlug) || null;
  }, [post?.featuredProductSlug, products]);

  const relatedPosts = getBlogRelatedPosts(post);

  useSeoMeta({
    title: post ? post.title : "Artigo do blog",
    description: post?.description || "Conteúdo editorial da VOID Shop.",
    canonicalPath: location.pathname,
    image: featuredProduct?.image || null,
    type: "article",
  });

  useJsonLd(
    `blog-article-breadcrumb-${slug || "post"}`,
    buildBreadcrumbSchema([
      { name: "Home", url: "/" },
      { name: "Blog", url: blogPath() },
      { name: post?.title || "Artigo", url: location.pathname },
    ]),
  );
  useJsonLd(
    `blog-article-schema-${slug || "post"}`,
    post
      ? buildArticleSchema({
          headline: post.title,
          description: post.description,
          url: location.pathname,
          image: featuredProduct?.image || null,
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
        })
      : null,
  );

  if (!post) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 md:px-8">
        <Link to={blogPath()} className="inline-flex items-center gap-2 text-sm font-bold text-primary">
          <ArrowLeft className="h-4 w-4" />
          Voltar ao blog
        </Link>
        <h1 className="mt-6 text-3xl font-black text-[#0f3f2e]">Artigo não encontrado</h1>
        <p className="mt-3 text-on-surface-variant">Esse conteúdo ainda não foi publicado.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:px-8">
      <Link to={blogPath()} className="inline-flex items-center gap-2 text-sm font-bold text-primary">
        <ArrowLeft className="h-4 w-4" />
        Voltar ao blog
      </Link>

      <section className="mt-6 rounded-3xl border border-outline-variant/60 bg-surface-container p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em]">
          <Link to={getBlogCategoryHref(post.categorySlug)} className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-primary">
            {post.categoryName}
          </Link>
          <span className="flex items-center gap-1 text-on-surface-variant">
            <CalendarDays className="h-3.5 w-3.5" />
            {new Date(post.publishedAt).toLocaleDateString("pt-BR")}
          </span>
          <span className="text-on-surface-variant">{post.readTime}</span>
        </div>
        <h1 className="mt-4 text-3xl font-black tracking-tight text-[#0f3f2e] md:text-5xl">{post.title}</h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-on-surface md:text-base">{post.description}</p>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <article className="space-y-6">
          {post.sections.map((section) => (
            <section key={section.heading} className="rounded-3xl border border-outline-variant/60 bg-surface p-6">
              <h2 className="text-2xl font-bold text-[#0f3f2e]">{section.heading}</h2>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-on-surface md:text-base">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              {section.bullets?.length ? (
                <ul className="mt-4 space-y-2">
                  {section.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2 text-sm text-[#0f3f2e]">
                      <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ))}

          <section className="grid gap-4 rounded-3xl border border-primary/30 bg-primary/10 p-6 md:grid-cols-2">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">Próximo passo</p>
              <h2 className="mt-2 text-xl font-bold text-[#0f3f2e]">Leve a decisão para a categoria certa</h2>
              <p className="mt-2 text-sm text-on-surface">Use o artigo como apoio e continue pela categoria para comparar opções reais.</p>
            </div>
            <div className="flex flex-wrap gap-3 md:justify-end md:self-center">
              <Link to={getBlogCategoryHref(post.categorySlug)} className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-black uppercase tracking-wider text-on-primary">
                Abrir categoria <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              {post.featuredProductSlug ? (
                <Link to={`/produto/${post.featuredProductSlug}`} className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-xs font-black uppercase tracking-wider text-white">
                  Ver produto <ShoppingCart className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </div>
          </section>
        </article>

        <aside className="space-y-6">
          {post.featuredProductSlug ? (
            <section className="rounded-3xl border border-outline-variant/60 bg-surface-container p-6">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">Produto ligado ao conteúdo</p>
              <h2 className="mt-2 text-xl font-bold text-[#0f3f2e]">{post.featuredProductName}</h2>
              <p className="mt-2 text-sm leading-relaxed text-on-surface">
                Este artigo conversa diretamente com o produto recomendado para esse cenário.
              </p>
              <Link to={`/produto/${post.featuredProductSlug}`} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-xs font-black uppercase tracking-wider text-on-primary">
                Abrir produto <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </section>
          ) : null}

          <section className="rounded-3xl border border-outline-variant/60 bg-surface-container p-6">
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">Links úteis</p>
            <div className="mt-4 space-y-3">
              <Link to={getBlogCategoryHref(post.categorySlug)} className="flex items-center justify-between rounded-xl border border-outline-variant/40 px-4 py-3 text-sm font-semibold text-[#0f3f2e] hover:border-primary hover:text-primary">
                <span>Ir para {post.categoryName}</span>
                <BookOpen className="h-4 w-4" />
              </Link>
              {relatedPosts.slice(0, 2).map((relatedPost) => (
                <Link key={relatedPost.slug} to={getBlogPostHref(relatedPost.slug)} className="flex items-center justify-between rounded-xl border border-outline-variant/40 px-4 py-3 text-sm font-semibold text-[#0f3f2e] hover:border-primary hover:text-primary">
                  <span>{relatedPost.title}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </section>

          {relatedPosts.length > 0 ? (
            <section className="rounded-3xl border border-outline-variant/60 bg-surface-container p-6">
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary">Leituras relacionadas</p>
              <div className="mt-4 space-y-3">
                {relatedPosts.map((relatedPost) => (
                  <Link key={relatedPost.slug} to={getBlogPostHref(relatedPost.slug)} className="block rounded-xl border border-white/10 bg-white/5 p-4 transition-colors hover:border-primary/40 hover:bg-white/10">
                    <h3 className="text-sm font-bold text-white">{relatedPost.title}</h3>
                    <p className="mt-2 text-sm text-white/80">{relatedPost.excerpt}</p>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
};
