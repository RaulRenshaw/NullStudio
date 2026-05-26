import React from "react";
import { useApp } from "../context";
import { ArrowLeft, FileText, ShoppingBag, CreditCard, Truck, AlertTriangle, Scale, RefreshCw, XCircle } from "lucide-react";

export const TermsView: React.FC = () => {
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
              <FileText className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-black uppercase text-white tracking-tight">Termos de Uso</h1>
              <p className="text-[11px] font-mono text-outline">Atualizado em: 25 de maio de 2026 · Versão 2.1</p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs text-on-surface-variant leading-relaxed">
            Ao acessar e utilizar a plataforma VOID Technology Store, você concorda com estes Termos de Uso. Caso discorde de qualquer condição, por favor, não utilize nossos serviços.
          </p>
        </div>

        {[
          {
            icon: FileText,
            title: "1. Aceitação dos Termos",
            content: [
              "Estes Termos de Uso regem o uso da plataforma VOID Technology Store (\"Plataforma\").",
              "Ao criar uma conta ou realizar uma compra, você confirma ter lido, entendido e aceito estes termos.",
              "Estes termos se aplicam a todos os usuários: visitantes, compradores e administradores.",
              "Reservamo-nos o direito de atualizar estes termos a qualquer momento, com notificação prévia de 30 dias."
            ]
          },
          {
            icon: ShoppingBag,
            title: "2. Cadastro e Conta de Usuário",
            content: [
              "O cadastro exige informações verdadeiras, precisas e atualizadas.",
              "Você é responsável pela confidencialidade de suas credenciais de acesso.",
              "É proibido criar contas com informações falsas ou se passar por outra pessoa.",
              "Cada pessoa física pode manter apenas uma conta ativa na Plataforma.",
              "Contas suspeitas de fraude podem ser suspensas ou encerradas sem aviso prévio."
            ]
          },
          {
            icon: CreditCard,
            title: "3. Pedidos e Pagamentos",
            content: [
              "Todos os preços são expressos em Reais (BRL) e incluem impostos aplicáveis.",
              "Os pedidos são processados mediante pagamento confirmado via Stripe.",
              "A VOID reserva-se o direito de cancelar pedidos em caso de indisponibilidade de estoque ou erro de preço.",
              "Promoções e cupons de desconto são válidos por prazo determinado e não acumuláveis.",
              "Em caso de estorno, o valor será devolvido ao método de pagamento original em até 10 dias úteis."
            ]
          },
          {
            icon: Truck,
            title: "4. Entrega e Logística",
            content: [
              "O prazo estimado de entrega é informado no momento da compra e pode variar conforme a região.",
              "A VOID não se responsabiliza por atrasos causados por transportadoras ou eventos de força maior.",
              "O endereço de entrega informado no cadastro é de responsabilidade exclusiva do usuário.",
              "Em caso de extravio, a VOID abrirá sinistro junto à transportadora parceira.",
              "Recuse encomendas com embalagem danificada e registre fotos antes de reportar o problema."
            ]
          },
          {
            icon: RefreshCw,
            title: "5. Trocas, Devoluções e Garantia",
            content: [
              "Prazo de arrependimento: 7 dias corridos após o recebimento, conforme Art. 49 do CDC.",
              "Produtos com defeito de fabricação têm garantia mínima de 90 dias (CDC) + garantia do fabricante.",
              "A devolução deve ser feita com produto na embalagem original e sem sinais de uso.",
              "Solicite trocas ou devoluções pelo suporte técnico com o número do pedido e descrição do problema.",
              "O reembolso será processado em até 10 dias úteis após aprovação da devolução."
            ]
          },
          {
            icon: XCircle,
            title: "6. Uso Proibido",
            content: [
              "É proibido usar a Plataforma para fins ilegais ou contrários a estes Termos.",
              "É vedado tentar acessar áreas restritas ou sistemas internos sem autorização.",
              "É proibido reproduzir, distribuir ou explorar comercialmente o conteúdo da Plataforma.",
              "Bots, scrapers e qualquer automação não autorizada são expressamente proibidos.",
              "A violação destes termos pode resultar em suspensão imediata da conta e ações legais cabíveis."
            ]
          },
          {
            icon: Scale,
            title: "7. Limitação de Responsabilidade",
            content: [
              "A VOID não garante disponibilidade ininterrupta da Plataforma.",
              "Não nos responsabilizamos por danos indiretos, lucros cessantes ou prejuízos decorrentes do uso.",
              "Nossa responsabilidade máxima é limitada ao valor do pedido específico em disputa.",
              "Eventos de força maior (desastres naturais, falhas de infraestrutura) excluem nossa responsabilidade."
            ]
          },
          {
            icon: Scale,
            title: "8. Foro e Legislação Aplicável",
            content: [
              "Estes Termos são regidos pelas leis brasileiras.",
              "Fica eleito o foro da Comarca de São Paulo/SP para dirimir eventuais controvérsias.",
              "Tentativa de resolução amigável deve ser buscada antes de qualquer ação judicial.",
              "Contato jurídico: juridico@voidstore.com"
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
      </div>
    </div>
  );
};
