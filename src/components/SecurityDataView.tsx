import React from "react";
import { useApp } from "../context";
import { ArrowLeft, ShieldCheck } from "lucide-react";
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

export const SecurityDataView: React.FC = () => {
  const { setView } = useApp();
  const location = useLocation();
  useSeoMeta({
    title: "Política de privacidade",
    description: "Entenda como a VOID Shop trata dados e protege sua privacidade.",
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
            <ShieldCheck className="w-5 h-5 text-slate-700" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black">Segurança & Dados (LGPD)</h1>
            <p className="text-sm text-slate-500">Atualizado em 28 de maio de 2026 • Lei nº 13.709/2018 (LGPD)</p>
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">
          Esta política descreve como a VoidX coleta, usa, compartilha, protege e retém dados pessoais, em conformidade com a LGPD.
          O conteúdo abaixo é informativo e deve ser validado pela assessoria jurídica da sua operação.
        </p>

        <Section
          title="1. Dados Coletados"
          items={[
            "Dados cadastrais: nome, e-mail e telefone.",
            "Dados de pedido: endereço de entrega, itens, histórico e status do pedido.",
            "Dados técnicos: logs de acesso, IP, dispositivo e eventos de navegação (quando aplicável).",
            "Dados de pagamento são processados por provedor especializado e não armazenamos dados completos de cartão."
          ]}
        />

        <Section
          title="2. Finalidades e Bases Legais (LGPD Art. 7º)"
          items={[
            "Execução de contrato: processamento de pedidos, faturamento, entrega e suporte.",
            "Cumprimento de obrigação legal/regulatória: retenção fiscal e contábil.",
            "Legítimo interesse: prevenção a fraudes, segurança e melhoria do serviço.",
            "Consentimento: comunicações promocionais, quando exigido."
          ]}
        />

        <Section
          title="3. Compartilhamento de Dados"
          items={[
            "Operadores e parceiros necessários à operação: pagamentos, hospedagem, logística e atendimento.",
            "Compartilhamento com autoridades públicas apenas quando houver obrigação legal.",
            "A VoidX não comercializa dados pessoais."
          ]}
        />

        <Section
          title="4. Segurança da Informação"
          items={[
            "Criptografia em trânsito (TLS/HTTPS) e controles de acesso por perfil.",
            "Políticas de mínimo privilégio e autenticação para ambientes administrativos.",
            "Monitoramento, registro de eventos e resposta a incidentes de segurança.",
            "Backups e práticas de continuidade compatíveis com o porte da operação."
          ]}
        />

        <Section
          title="5. Direitos do Titular (LGPD Art. 18)"
          items={[
            "Confirmação de tratamento e acesso aos dados.",
            "Correção, anonimização, bloqueio ou eliminação de dados inadequados/excessivos.",
            "Portabilidade, quando tecnicamente viável.",
            "Revogação de consentimento e informação sobre compartilhamentos."
          ]}
        />

        <Section
          title="6. Retenção e Descarte"
          items={[
            "Dados são retidos pelo prazo necessário para cumprir as finalidades e obrigações legais.",
            "Encerrada a finalidade, dados são eliminados ou anonimizados, salvo hipóteses legais de retenção.",
            "Prazos fiscais e obrigações legais podem exigir retenção adicional."
          ]}
        />

        <Section
          title="7. Canal do Titular e Encarregado"
          items={[
            "Solicitações LGPD: privacidade@voidx.com.br",
            "Canal do encarregado (DPO): dpo@voidx.com.br",
            "Prazo de resposta conforme requisitos legais e complexidade da solicitação."
          ]}
        />
      </div>
    </div>
  );
};
