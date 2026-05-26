import React from "react";
import { useApp } from "../context";
import { ArrowLeft, ShieldCheck, Eye, Lock, Database, UserCheck, Globe, Mail, AlertTriangle } from "lucide-react";

export const PrivacyView: React.FC = () => {
  const { setView } = useApp();
  return (
    <div className="bg-background text-on-surface pb-24 min-h-screen">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 space-y-8">
        <div className="space-y-2">
          <button
            onClick={() => { setView("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            className="group inline-flex items-center gap-1.5 text-[11px] font-mono text-outline hover:text-primary transition-colors uppercase tracking-wider cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" /> Voltar
          </button>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-black uppercase text-white tracking-tight">Política de Privacidade</h1>
              <p className="text-[11px] font-mono text-outline">Atualizado em: 25 de maio de 2026 · Em conformidade com a LGPD (Lei nº 13.709/2018)</p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <p className="text-xs text-on-surface-variant leading-relaxed">
            A VOID Technology Store está comprometida com a proteção e privacidade dos seus dados pessoais. Este documento descreve como coletamos, usamos, armazenamos e protegemos suas informações, em total conformidade com a <strong className="text-white">Lei Geral de Proteção de Dados (LGPD)</strong>.
          </p>
        </div>

        {[
          {
            icon: Database,
            title: "1. Dados que Coletamos",
            content: [
              "Nome completo e endereço de e-mail para criação e gestão de conta.",
              "Endereço de entrega, telefone e CEP para processamento de pedidos.",
              "Histórico de compras e itens do carrinho para gerenciamento de pedidos.",
              "Dados de navegação (páginas visitadas, tempo de sessão) para melhoria da plataforma.",
              "Dados de pagamento são processados exclusivamente pelo Stripe — não armazenamos dados de cartão."
            ]
          },
          {
            icon: Eye,
            title: "2. Finalidade do Tratamento",
            content: [
              "Processamento e entrega de pedidos realizados na plataforma.",
              "Comunicações transacionais: confirmações de pedido, atualizações de entrega.",
              "Suporte técnico e atendimento ao cliente.",
              "Melhoria contínua dos serviços e personalização da experiência.",
              "Cumprimento de obrigações legais e regulatórias aplicáveis."
            ]
          },
          {
            icon: Lock,
            title: "3. Base Legal para Tratamento (Art. 7º, LGPD)",
            content: [
              "Execução de contrato: tratamento necessário para cumprimento dos pedidos realizados.",
              "Consentimento: para envio de comunicações de marketing, quando aplicável.",
              "Legítimo interesse: para prevenção de fraudes e melhoria dos serviços.",
              "Cumprimento de obrigação legal: retenção de dados fiscais conforme exigido por lei."
            ]
          },
          {
            icon: Globe,
            title: "4. Compartilhamento de Dados",
            content: [
              "Stripe Inc.: processamento seguro de pagamentos (certificação PCI-DSS).",
              "Supabase Inc.: armazenamento seguro de dados na nuvem (servidores no Brasil/EUA).",
              "Transportadoras parceiras: dados de entrega necessários para despacho.",
              "Não vendemos, alugamos ou comercializamos seus dados pessoais com terceiros.",
              "Compartilhamento somente mediante ordem judicial ou exigência legal expressa."
            ]
          },
          {
            icon: UserCheck,
            title: "5. Seus Direitos como Titular (Art. 18, LGPD)",
            content: [
              "Confirmação da existência de tratamento dos seus dados pessoais.",
              "Acesso aos dados que mantemos sobre você.",
              "Correção de dados incompletos, inexatos ou desatualizados.",
              "Anonimização, bloqueio ou eliminação de dados desnecessários.",
              "Portabilidade dos dados a outro fornecedor de serviço.",
              "Revogação do consentimento a qualquer momento.",
              "Para exercer seus direitos, entre em contato: privacidade@voidstore.com"
            ]
          },
          {
            icon: Lock,
            title: "6. Segurança dos Dados",
            content: [
              "Transmissão criptografada via HTTPS/TLS em todas as comunicações.",
              "Senhas armazenadas com hash seguro — nunca em texto plano.",
              "Acesso restrito aos dados por controle de permissões por função.",
              "Monitoramento contínuo para detecção de acessos não autorizados.",
              "Plano de resposta a incidentes conforme Art. 48 da LGPD."
            ]
          },
          {
            icon: Database,
            title: "7. Retenção e Exclusão",
            content: [
              "Dados de conta: mantidos enquanto a conta estiver ativa.",
              "Histórico de pedidos: retido por 5 anos para fins fiscais e legais.",
              "Dados de navegação: retidos por até 12 meses.",
              "Após o período de retenção, os dados são anonimizados ou excluídos de forma segura.",
              "Solicite a exclusão da sua conta e dados pelo e-mail: privacidade@voidstore.com"
            ]
          },
          {
            icon: AlertTriangle,
            title: "8. Encarregado de Proteção de Dados (DPO)",
            content: [
              "Encarregado: Equipe de Conformidade VOID Technology",
              "E-mail: dpo@voidstore.com",
              "Este profissional é responsável por atender solicitações relacionadas à LGPD e pela comunicação com a ANPD (Autoridade Nacional de Proteção de Dados)."
            ]
          }
        ].map((section) => (
          <div key={section.title} className="border border-outline-variant/50 bg-surface-container rounded-xl overflow-hidden">
            <div className="px-5 py-4 bg-surface-container-high border-b border-outline-variant/40 flex items-center gap-2.5">
              <section.icon className="w-4 h-4 text-primary shrink-0" />
              <h2 className="font-bold text-sm text-white">{section.title}</h2>
            </div>
            <ul className="p-5 space-y-2">
              {section.content.map((item, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-on-surface-variant leading-relaxed">
                  <span className="w-1 h-1 rounded-full bg-primary mt-1.5 shrink-0" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div className="border border-outline-variant/40 rounded-xl p-5 flex items-start gap-3 text-xs text-outline">
          <Mail className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <p>Dúvidas sobre esta política? Entre em contato: <strong className="text-white">privacidade@voidstore.com</strong> · Autoridade Nacional de Proteção de Dados (ANPD): <strong className="text-white">www.gov.br/anpd</strong></p>
        </div>
      </div>
    </div>
  );
};
