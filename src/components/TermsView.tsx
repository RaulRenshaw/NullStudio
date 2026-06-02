import React from "react";
import { useApp } from "../context";
import { ArrowLeft, FileText } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useSeoMeta } from "../lib/seo";

const Section: React.FC<{ title: string; items: string[] }> = ({ title, items }) => (
  <section className="border border-slate-200 rounded-xl bg-white">
    <div className="px-5 py-4 border-b border-slate-200">
      <h2 className="text-base font-bold text-slate-900">{title}</h2>
    </div>
    <ul className="px-5 py-4 space-y-2">
      {items.map((item, index) => (
        <li key={index} className="text-sm text-slate-700 leading-relaxed list-disc ml-4">
          {item}
        </li>
      ))}
    </ul>
  </section>
);

export const TermsView: React.FC = () => {
  const { setView } = useApp();
  const location = useLocation();
  useSeoMeta({
    title: "Termos de uso",
    description: "Leia os termos de uso da VOID Shop.",
    canonicalPath: location.pathname,
    type: "website",
  });
  return (
    <div className="min-h-screen bg-white text-slate-900 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-10 space-y-6">
        <button
          onClick={() => { setView("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
          className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center">
            <FileText className="w-5 h-5 text-slate-700" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black">Termos de Uso</h1>
            <p className="text-sm text-slate-500">Atualizado em 28 de maio de 2026</p>
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">
          Estes Termos regulam o acesso e uso da plataforma VoidX. Ao utilizar a plataforma, você declara ciência e concordância
          com as condições abaixo.
        </p>

        <Section
          title="1. Conta e Acesso"
          items={[
            "O usuário deve fornecer dados verdadeiros, completos e atualizados no cadastro.",
            "A guarda de senha e credenciais é de responsabilidade exclusiva do usuário.",
            "A plataforma pode suspender contas em casos de fraude, abuso ou violação destes Termos."
          ]}
        />

        <Section
          title="2. Pedidos e Pagamento"
          items={[
            "Pedidos dependem de confirmação de pagamento e disponibilidade de estoque.",
            "A confirmação de pagamento é processada por provedores terceiros (ex.: Stripe).",
            "Em caso de indisponibilidade de item, o pedido poderá ser cancelado com estorno."
          ]}
        />

        <Section
          title="3. Entrega, Trocas e Devoluções"
          items={[
            "Prazos de entrega são estimativas e podem variar por região e logística.",
            "Direito de arrependimento: até 7 dias corridos após recebimento, conforme CDC.",
            "Trocas por defeito seguem prazos e critérios legais e de garantia aplicáveis."
          ]}
        />

        <Section
          title="4. Uso Permitido"
          items={[
            "É proibido usar a plataforma para atividades ilícitas ou em desacordo com a lei.",
            "Não é permitido explorar vulnerabilidades, automações abusivas ou scraping não autorizado.",
            "Conteúdos, marcas e elementos visuais da VoidX são protegidos por direitos aplicáveis."
          ]}
        />

        <Section
          title="5. Limitação de Responsabilidade"
          items={[
            "A plataforma é fornecida nos limites técnicos e operacionais razoáveis.",
            "Não nos responsabilizamos por indisponibilidades causadas por terceiros ou força maior.",
            "A responsabilidade total da VoidX, quando aplicável, limita-se ao valor do pedido envolvido."
          ]}
        />

        <Section
          title="6. Contato e Foro"
          items={[
            "Canal de contato jurídico: juridico@voidx.com.br",
            "Estes Termos são regidos pelas leis brasileiras.",
            "Fica eleito o foro da comarca do domicílio do consumidor, na forma da legislação aplicável."
          ]}
        />
      </div>
    </div>
  );
};
