import { Product } from "../types";
import { slugify } from "./routes";
import { normalizeCatalogCategorySlug } from "./blog";

export interface ConversionFaqItem {
  question: string;
  answer: string;
}

export interface CategoryContentSection {
  title: string;
  description: string;
  bullets?: string[];
}

export interface CategoryRelatedArticle {
  title: string;
  slug: string;
  description: string;
}

export interface CategoryConversionCopy {
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  primaryCta: string;
  secondaryCta: string;
  sections: CategoryContentSection[];
  faq: ConversionFaqItem[];
  relatedArticles: CategoryRelatedArticle[];
}

export interface ProductConversionCopy {
  trustPoints: string[];
  faq: ConversionFaqItem[];
  relatedTitle: string;
  relatedSubtitle: string;
}

const categoryCopyMap: Record<string, CategoryConversionCopy> = {
  carregadores: {
    eyebrow: "Compra inteligente",
    title: "Carregadores portáteis para rotina, viagem e emergência",
    description: "Escolha o modelo certo para manter seu celular, fones e acessórios carregados sem depender da tomada.",
    bullets: [
      "Capacidade para diferentes perfis de uso",
      "Carregamento rápido e saída estável",
      "Modelos compactos para mochila e viagem",
    ],
    primaryCta: "Ver carregadores",
    secondaryCta: "Preciso de ajuda",
    sections: [
      {
        title: "O que é um carregador portátil?",
        description: "É uma bateria portátil para recarregar celular, fones, smartwatch e outros acessórios quando você está longe da tomada.",
      },
      {
        title: "Como escolher?",
        description: "Compare capacidade, número de portas, suporte a carregamento rápido e tamanho físico. O melhor modelo equilibra autonomia e portabilidade.",
      },
      {
        title: "Quantos mAh preciso?",
        description: "Para uso diário, 10.000 mAh costuma ser suficiente. Para viagens, trabalho intenso ou múltiplos dispositivos, 20.000 mAh ou mais faz mais sentido.",
        bullets: [
          "10.000 mAh para rotina e deslocamento",
          "20.000 mAh para viagens e uso prolongado",
          "Capacidade maior = mais autonomia, mas também mais peso",
        ],
      },
    ],
    faq: [
      { question: "Quantos mAh preciso?", answer: "Para uso diário, 10.000 mAh costuma bastar; para viagens ou vários dispositivos, 20.000 mAh ou mais é ideal." },
      { question: "Vale mais a pena rápido ou compacto?", answer: "Se você usa o carregador portátil no dia a dia, priorize equilíbrio entre peso, capacidade e suporte a carregamento rápido." },
      { question: "Posso levar em avião?", answer: "Sim, desde que siga as regras da companhia aérea sobre capacidade máxima e transporte na bagagem de mão." },
    ],
    relatedArticles: [
      {
        title: "Como escolher carregador portátil sem errar",
        slug: "como-escolher-power-bank",
        description: "Guia prático para escolher capacidade, tamanho e recursos certos para o seu uso.",
      },
    ],
  },
  mouses: {
    eyebrow: "Precisão no clique",
    title: "Mouses para trabalho, estudo e performance",
    description: "Compare pegada, peso, sensor e conectividade para escolher o mouse que reduz esforço e aumenta produtividade.",
    bullets: [
      "Ergonomia para longas jornadas",
      "Sem fio ou com fio, conforme seu perfil",
      "Modelos para escritório e uso intensivo",
    ],
    primaryCta: "Ver mouses",
    secondaryCta: "Quero comparar",
    sections: [
      {
        title: "Mouse gamer ou escritório?",
        description: "Para trabalho, ergonomia, silêncio e conforto importam mais. Para jogos, sensor, peso, botões extras e resposta rápida ganham prioridade.",
      },
      {
        title: "DPI ideal",
        description: "Não existe um número universal. O ideal depende da tela, do tamanho do espaço e da sua sensibilidade. O melhor mouse é o que você controla sem esforço.",
      },
      {
        title: "Sem fio vs com fio",
        description: "Sem fio traz liberdade e menos bagunça. Com fio ainda faz sentido quando a prioridade é simplicidade e custo-benefício.",
        bullets: [
          "Sem fio: mesa limpa e mobilidade",
          "Com fio: simplicidade e latência previsível",
          "Prefira o formato que combina com sua rotina",
        ],
      },
    ],
    faq: [
      { question: "Mouse gamer ou de escritório?", answer: "Para trabalho, priorize ergonomia e precisão; para jogos, sensor, peso e taxa de resposta ganham mais importância." },
      { question: "DPI alto é sempre melhor?", answer: "Não. O ideal depende da tela, distância do mouse e preferência de uso." },
      { question: "Sem fio vale a pena?", answer: "Sim, quando a latência é baixa e a autonomia é boa; hoje é uma escolha segura para a maioria dos usos." },
    ],
    relatedArticles: [
      {
        title: "Melhor mouse para home office",
        slug: "melhor-mouse-home-office",
        description: "Veja o que priorizar para reduzir esforço e ganhar produtividade no trabalho.",
      },
    ],
  },
  iluminacao: {
    eyebrow: "Ambiente e setup",
    title: "Iluminação para conforto visual e estética",
    description: "Crie um setup mais confortável, com menos reflexo e uma atmosfera visual mais premium.",
    bullets: [
      "Redução de brilho direto na tela",
      "Temperatura de cor ajustável",
      "Visual mais limpo para home office",
    ],
    primaryCta: "Ver iluminação",
    secondaryCta: "Entender melhor",
    sections: [
      {
        title: "Luz quente ou fria?",
        description: "Luz quente tende a relaxar e combina com uso noturno. Luz fria ajuda foco, leitura e tarefas mais técnicas.",
      },
      {
        title: "Onde posicionar a luz?",
        description: "O ideal é iluminar o ambiente e reduzir contraste excessivo sem jogar reflexo direto na tela.",
      },
    ],
    faq: [
      { question: "Luz quente ou fria?", answer: "Depende do ambiente: luz quente relaxa mais; luz fria favorece foco e leitura técnica." },
      { question: "Precisa iluminar o monitor?", answer: "Nem sempre. Muitas vezes o objetivo é iluminar o entorno e reduzir contraste excessivo." },
    ],
    relatedArticles: [],
  },
  capas: {
    eyebrow: "Proteção e estilo",
    title: "Capas para proteger sem perder design",
    description: "Combine proteção, encaixe e acabamento com a proposta visual do seu aparelho.",
    bullets: [
      "Proteção contra riscos e impactos leves",
      "Acabamento premium e encaixe firme",
      "Modelos para uso cotidiano e viagem",
    ],
    primaryCta: "Ver capas",
    secondaryCta: "Quero proteção",
    sections: [
      {
        title: "Como escolher a capa certa?",
        description: "Considere compatibilidade, nível de proteção e acabamento. A melhor escolha protege sem atrapalhar o uso diário.",
      },
      {
        title: "Proteção ou perfil slim?",
        description: "Se o uso é intenso e você quer mais segurança, opte por uma capa mais robusta. Se prioriza leveza e ergonomia, um modelo slim pode funcionar melhor.",
      },
    ],
    faq: [
      { question: "Capa grossa protege mais?", answer: "Em geral sim, mas pode aumentar volume; o ideal é equilibrar proteção e conforto no uso diário." },
      { question: "MagSafe ou padrão?", answer: "Depende do seu aparelho e dos acessórios que você usa com mais frequência." },
    ],
    relatedArticles: [],
  },
};

const defaultCategoryCopy: CategoryConversionCopy = {
  eyebrow: "Seleção VOID",
  title: "Produtos escolhidos para melhorar seu setup",
  description: "Compare opções com mais rapidez e escolha o item certo para o seu uso.",
  bullets: ["Curadoria prática para setup e produtividade", "Compra segura com suporte", "Produtos prontos para envio"],
  primaryCta: "Explorar produtos",
  secondaryCta: "Falar com suporte",
  sections: [
    {
      title: "Como escolher com segurança?",
      description: "Compare o que você realmente precisa, o preço total e os recursos que fazem diferença no uso diário.",
    },
    {
      title: "O que vale priorizar?",
      description: "Prefira produtos com boa descrição, compatibilidade clara e sinais de confiança na página.",
    },
  ],
  faq: [
    { question: "Como escolher o melhor produto?", answer: "Compare o uso principal, a compatibilidade e o nível de prioridade no seu dia a dia." },
    { question: "Posso pedir ajuda antes de comprar?", answer: "Sim. O suporte pode ajudar a direcionar a escolha de acordo com seu perfil." },
  ],
  relatedArticles: [],
};

export function getCategoryConversionCopy(categoryName?: string | null): CategoryConversionCopy {
  const slug = normalizeCatalogCategorySlug(slugify(categoryName || ""));
  return categoryCopyMap[slug] || defaultCategoryCopy;
}

export function getProductConversionCopy(product?: Product | null): ProductConversionCopy {
  const categorySlug = normalizeCatalogCategorySlug(slugify(product?.category || ""));
  const baseTrustPoints = [
    "Frete rápido e compra segura",
    "Garantia de 90 dias",
    "Suporte antes e depois da compra",
  ];

  const faq: ConversionFaqItem[] = [
    { question: "Esse produto serve para meu uso?", answer: "Confira as especificações principais e compare com o seu cenário de uso no dia a dia." },
    { question: "Tem garantia?", answer: "Sim, a VOID trabalha com garantia e suporte pós-compra em todos os pedidos elegíveis." },
  ];

  if (categorySlug === "power-banks" || categorySlug === "carregadores") {
    faq.push({ question: "Quantas recargas ele faz?", answer: "Isso depende da capacidade do aparelho e da bateria do seu dispositivo, mas a capacidade em mAh é o ponto principal de comparação." });
  }

  if (categorySlug === "mouses") {
    faq.push({ question: "Qual pegada combina comigo?", answer: "Palm, claw e fingertip mudam bastante o conforto; a escolha ideal depende do tamanho da mão e da rotina." });
  }

  return {
    trustPoints: baseTrustPoints,
    faq,
    relatedTitle: "Produtos relacionados",
    relatedSubtitle: "Veja opções compatíveis para completar o setup.",
  };
}
