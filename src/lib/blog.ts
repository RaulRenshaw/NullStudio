import { Product } from "../types";
import { blogPath, categoryPath, productPath, slugify } from "./routes";

export const CATALOG_CATEGORY_ALIASES: Record<string, { slug: string; label: string; legacySlugs?: string[] }> = {
  carregadores: { slug: "carregadores", label: "Carregadores", legacySlugs: ["power-banks"] },
  gamer: { slug: "gamer", label: "Gamer", legacySlugs: ["mouses"] },
  setup: { slug: "setup", label: "Setup", legacySlugs: ["iluminacao"] },
  capas: { slug: "capas", label: "Capas" },
};

export function normalizeCatalogCategorySlug(slug?: string | null) {
  const normalized = String(slug || "").trim();
  if (!normalized) return "";
  const entry = Object.values(CATALOG_CATEGORY_ALIASES).find((item) => item.slug === normalized || item.legacySlugs?.includes(normalized));
  return entry?.slug || normalized;
}

export function getCatalogCategoryLabel(slug?: string | null) {
  const normalized = normalizeCatalogCategorySlug(slug);
  return CATALOG_CATEGORY_ALIASES[normalized]?.label || slugify(normalized);
}

export interface BlogSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  excerpt: string;
  categorySlug: string;
  categoryName: string;
  featuredProductSlug?: string;
  featuredProductName?: string;
  readTime: string;
  publishedAt: string;
  updatedAt: string;
  sections: BlogSection[];
  relatedSlugs: string[];
}

export const blogPosts: BlogPost[] = [
  {
    slug: "como-escolher-power-bank",
    title: "Como escolher um carregador portÃ¡til",
    description: "Um guia objetivo para escolher o carregador portátil certo para rotina, viagem e emergência.",
    excerpt: "Capacidade, carga rÃ¡pida, tamanho e nÃºmero de portas sÃ£o os pontos que mais importam na prÃ¡tica.",
    categorySlug: "carregadores",
    categoryName: "Carregadores",
    featuredProductSlug: "power-bank-turbo-i2go",
    featuredProductName: "Power Bank Turbo i2GO",
    readTime: "4 min",
    publishedAt: "2026-05-01",
    updatedAt: "2026-05-01",
    sections: [
      {
        heading: "O que observar primeiro",
        paragraphs: [
          "A capacidade em mAh mostra quanto o power bank pode armazenar, mas nÃ£o Ã© o Ãºnico ponto relevante.",
          "TambÃ©m vale comparar peso, nÃºmero de portas, compatibilidade com carregamento rÃ¡pido e o tipo de dispositivo que vocÃª usa no dia a dia.",
        ],
      },
      {
        heading: "Como nÃ£o errar na compra",
        paragraphs: [
          "Se vocÃª sai muito de casa, um modelo com 10.000 mAh costuma funcionar bem.",
          "Para viagem, trabalho remoto ou vÃ¡rios dispositivos, modelos de 20.000 mAh entregam mais margem de seguranÃ§a.",
        ],
        bullets: [
          "Priorize carga rÃ¡pida quando o tempo Ã© curto",
          "Escolha o tamanho pensando na mochila ou bolso",
          "Verifique se o aparelho aceita a voltagem necessÃ¡ria",
        ],
      },
    ],
    relatedSlugs: ["quantos-mah-preciso"],
  },
  {
    slug: "quantos-mah-preciso",
    title: "Quantos mAh preciso no carregador portÃ¡til?",
    description: "Entenda a diferença entre autonomia real, recargas e portabilidade antes de escolher.",
    excerpt: "A resposta depende do seu aparelho, do tempo fora de casa e do quanto vocÃª quer carregar.",
    categorySlug: "carregadores",
    categoryName: "Carregadores",
    featuredProductSlug: "power-bank-turbo-i2go",
    featuredProductName: "Power Bank Turbo i2GO",
    readTime: "3 min",
    publishedAt: "2026-05-02",
    updatedAt: "2026-05-02",
    sections: [
      {
        heading: "Leitura rÃ¡pida da capacidade",
        paragraphs: [
          "Para uso pontual, 10.000 mAh cobre bem o bÃ¡sico.",
          "Se a ideia Ã© ficar longe da tomada por longos perÃ­odos, 20.000 mAh tende a ser a escolha mais equilibrada.",
        ],
      },
      {
        heading: "O que muda na prÃ¡tica",
        paragraphs: [
          "Mais capacidade normalmente significa mais peso e mais volume.",
          "A melhor compra Ã© a que entrega autonomia suficiente sem atrapalhar sua rotina.",
        ],
      },
    ],
    relatedSlugs: ["como-escolher-power-bank"],
  },
  {
    slug: "melhor-mouse-home-office",
    title: "Melhor mouse para home office",
    description: "O que realmente importa ao escolher um mouse para trabalhar melhor por horas seguidas.",
    excerpt: "Ergonomia, peso, pegada e ruÃ­do costumam importar mais do que especificaÃ§Ãµes de marketing.",
    categorySlug: "gamer",
    categoryName: "Gamer",
    featuredProductSlug: "pro-glide-9000-mouse",
    featuredProductName: "Pro-Glide 9000 Mouse",
    readTime: "4 min",
    publishedAt: "2026-05-03",
    updatedAt: "2026-05-03",
    sections: [
      {
        heading: "Ergonomia vem primeiro",
        paragraphs: [
          "Se vocÃª passa muitas horas no computador, o formato do mouse importa mais do que nÃºmeros isolados de DPI.",
          "Modelos confortÃ¡veis evitam tensÃ£o no pulso e reduzem a fadiga no fim do dia.",
        ],
      },
      {
        heading: "Sem fio ou com fio?",
        paragraphs: [
          "Sem fio ajuda a manter a mesa limpa e costuma ser a melhor escolha para uso diÃ¡rio.",
          "Com fio ainda vale quando vocÃª quer simplicidade total e zero preocupaÃ§Ã£o com bateria.",
        ],
      },
    ],
    relatedSlugs: ["como-reduzir-dor-no-pulso"],
  },
  {
    slug: "como-reduzir-dor-no-pulso",
    title: "Como reduzir dor no pulso usando o computador",
    description: "Pequenas mudanÃ§as no mouse, no apoio e na postura fazem diferenÃ§a real.",
    excerpt: "A dor no pulso costuma melhorar quando vocÃª ajusta ergonomia, pausa e postura ao mesmo tempo.",
    categorySlug: "gamer",
    categoryName: "Gamer",
    featuredProductSlug: "pro-glide-9000-mouse",
    featuredProductName: "Pro-Glide 9000 Mouse",
    readTime: "3 min",
    publishedAt: "2026-05-04",
    updatedAt: "2026-05-04",
    sections: [
      {
        heading: "Ajustes que ajudam",
        paragraphs: [
          "Deixar o mouse mais prÃ³ximo do corpo e usar apoio para o antebraÃ§o jÃ¡ reduz esforÃ§o.",
          "TambÃ©m vale alternar entre tarefas, fazer pausas curtas e manter o punho em posiÃ§Ã£o neutra.",
        ],
      },
      {
        heading: "Como escolher melhor na prÃ³xima compra",
        paragraphs: [
          "DÃª preferÃªncia a modelos mais confortÃ¡veis para sua pegada e para o tamanho da sua mÃ£o.",
          "Se vocÃª usa muito o computador, ergonomia deve pesar mais do que aparÃªncia.",
        ],
      },
    ],
    relatedSlugs: ["melhor-mouse-home-office"],
  },
  {
    slug: "led-cob-vale-a-pena",
    title: "LED COB vale a pena?",
    description: "Quando a iluminaÃ§Ã£o contÃ­nua compensa mais do que fitas e soluÃ§Ãµes comuns.",
    excerpt: "LED COB entrega uma linha de luz mais uniforme, com aparÃªncia mais premium em setups e decoraÃ§Ã£o.",
    categorySlug: "setup",
    categoryName: "Setup",
    featuredProductSlug: "fita-led-branco-quente",
    featuredProductName: "Fita LED Branco Quente",
    readTime: "4 min",
    publishedAt: "2026-05-05",
    updatedAt: "2026-05-05",
    sections: [
      {
        heading: "O diferencial do COB",
        paragraphs: [
          "O principal benefÃ­cio Ã© a aparÃªncia contÃ­nua da luz, sem pontos muito marcados.",
          "Isso ajuda bastante quando o objetivo Ã© um acabamento mais limpo e elegante.",
        ],
      },
      {
        heading: "Quando faz sentido comprar",
        paragraphs: [
          "Se a meta Ã© melhorar visual de ambiente, painel, nicho ou bancada, o COB costuma entregar melhor acabamento.",
          "Para tarefas onde a estÃ©tica importa, ele costuma valer o investimento.",
        ],
      },
    ],
    relatedSlugs: ["melhor-iluminacao-para-setup"],
  },
  {
    slug: "melhor-iluminacao-para-setup",
    title: "Melhor iluminaÃ§Ã£o para setup",
    description: "Como montar uma iluminaÃ§Ã£o mais confortÃ¡vel, bonita e funcional para o dia a dia.",
    excerpt: "A melhor iluminaÃ§Ã£o nÃ£o Ã© a mais forte; Ã© a que reduz contraste e melhora conforto visual.",
    categorySlug: "setup",
    categoryName: "Setup",
    featuredProductSlug: "fita-led-branco-quente",
    featuredProductName: "Fita LED Branco Quente",
    readTime: "4 min",
    publishedAt: "2026-05-06",
    updatedAt: "2026-05-06",
    sections: [
      {
        heading: "Planeje o ambiente",
        paragraphs: [
          "Ilumine a Ã¡rea de trabalho sem jogar reflexo direto na tela.",
          "Luz indireta e temperatura de cor adequada fazem diferenÃ§a no conforto.",
        ],
      },
      {
        heading: "Como escolher o produto",
        paragraphs: [
          "Para setup, vale priorizar acabamento contÃ­nuo, instalaÃ§Ã£o simples e boa distribuiÃ§Ã£o de luz.",
          "Se o uso Ã© decorativo e funcional ao mesmo tempo, o equilÃ­brio entre estÃ©tica e eficiÃªncia Ã© o mais importante.",
        ],
      },
    ],
    relatedSlugs: ["led-cob-vale-a-pena"],
  },
];

export function getBlogPostBySlug(slug?: string | null) {
  return blogPosts.find((post) => post.slug === slug) || null;
}

export function getBlogPostsByCategory(categorySlug?: string | null) {
  const normalized = normalizeCatalogCategorySlug(categorySlug);
  return blogPosts.filter((post) => normalizeCatalogCategorySlug(post.categorySlug) === normalized);
}

export function getBlogRelatedPosts(post?: BlogPost | null) {
  if (!post) return [];
  const related = post.relatedSlugs
    .map((slug) => getBlogPostBySlug(slug))
    .filter((item): item is BlogPost => Boolean(item));
  if (related.length > 0) return related;
  return blogPosts.filter((item) => item.slug !== post.slug && item.categorySlug === post.categorySlug).slice(0, 2);
}

export function getBlogCategoryHref(categorySlug: string) {
  return categoryPath(normalizeCatalogCategorySlug(categorySlug));
}

export function getBlogPostHref(slug: string) {
  return blogPath(slug);
}

export function getFeaturedBlogProductHref(productName?: string | null) {
  return productName ? productPath({ name: productName } as Product) : null;
}

export function getBlogCategoryTitle(categorySlug: string) {
  return getCatalogCategoryLabel(categorySlug);
}





