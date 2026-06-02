import React from "react";
import { useApp } from "../context";
import { ArrowLeft, ShoppingBag, Calendar, CheckCircle, Package, Truck, Clock, Mail } from "lucide-react";
import { OrderConfirmationEmailModal } from "./OrderConfirmationEmailModal";

export const OrdersHistoryView: React.FC = () => {
  const { orders, setView, currentUser, reloadOrders } = useApp();
  const location = useLocation();
  useSeoMeta({
    title: "Pedidos",
    description: "Acompanhe seus pedidos e status de entrega na VOID Shop.",
    canonicalPath: location.pathname,
    noIndex: true,
    type: "website",
  });
  const [selectedEmailOrder, setSelectedEmailOrder] = React.useState<any | null>(null);
  const [isSyncing, setIsSyncing] = React.useState(false);

  const hasSynced = React.useRef(false);

  React.useEffect(() => {
    if (hasSynced.current) return;
    hasSynced.current = true;

    const syncWithRetry = async (attemptsLeft = 3) => {
      setIsSyncing(true);
      try {
        await reloadOrders();
      } catch (err) {
        console.warn(`Falha ao sincronizar pedidos (tentativas restantes: ${attemptsLeft - 1}):`, err);
        if (attemptsLeft > 1) {
          setTimeout(() => syncWithRetry(attemptsLeft - 1), 2000);
          return;
        }
      } finally {
        setIsSyncing(false);
      }
    };

    syncWithRetry();
  }, []); // roda uma única vez na montagem

  const userOrders = orders.filter(o => {
    if (!currentUser) return false;
    return o.userId === currentUser.id || o.userEmail === currentUser.email;
  });

  const handleBack = () => {
    setView("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Status mapping for the visual stepper
  const getStatusStep = (status: string) => {
    const s = status.toLowerCase();
    if (["recebido", "pendente", "awaiting_payment", "cancelled", "canceled", "refunded"].includes(s)) return 1;
    if (["preparando", "confirmado", "paid", "processing"].includes(s)) return 2;
    if (["a caminho", "despachado", "shipped"].includes(s)) return 3;
    if (["entregue", "delivered"].includes(s)) return 4;
    return 1;
  };

  const getStatusTextAndColors = (status: string) => {
    let text = status;
    let badgeClass = "bg-primary/20 text-primary border-primary/40";
    let iconColor = "text-primary";

    const normalized = status.toLowerCase();
    if (status === "Recebido" || status === "Pendente" || ["awaiting_payment"].includes(normalized)) {
      text = "Recebido";
      badgeClass = "bg-cyan-950/60 text-cyan-200 border-cyan-700/60";
      iconColor = "text-cyan-300";
      if (["awaiting_payment"].includes(normalized)) text = "Aguardando pagamento";
    } else if (status === "Preparando" || status === "Confirmado" || ["paid", "processing"].includes(normalized)) {
      text = "Preparando Componentes";
      badgeClass = "bg-amber-950/70 text-amber-200 border-amber-700/60";
      iconColor = "text-amber-300";
      if (normalized === "paid") text = "Pagamento confirmado";
    } else if (status === "A caminho" || status === "Despachado" || normalized === "shipped") {
      text = "A caminho (Em Transporte)";
      badgeClass = "bg-violet-950/70 text-violet-200 border-violet-700/60";
      iconColor = "text-violet-300";
    } else if (status === "Entregue" || normalized === "delivered") {
      text = "Entregue com Sucesso";
      badgeClass = "bg-emerald-950/70 text-emerald-200 border-emerald-700/60";
      iconColor = "text-emerald-300";
    } else if (["cancelled", "canceled", "refunded"].includes(normalized)) {
      text = normalized === "refunded" ? "Pagamento estornado" : "Pedido cancelado";
      badgeClass = "bg-red-950/70 text-red-200 border-red-700/60";
      iconColor = "text-red-300";
    }

    return { text, badgeClass, iconColor };
  };

  return (
    <div className="bg-background text-on-surface select-none pb-24 leading-relaxed min-h-[80svh] relative">
      {/* Dynamic ambient overlays */}
      <div className="absolute top-[10%] left-[-5%] w-[350px] h-[350px] bg-primary/2 blur-[100px] rounded-full pointer-events-none"></div>
      <div className="absolute bottom-[20%] right-[-5%] w-[400px] h-[400px] bg-secondary/3 blur-[120px] rounded-full pointer-events-none"></div>

      <div className="max-w-4xl mx-auto px-6 md:px-8 pt-12 space-y-8 z-10 relative">
        {/* Navigation / Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant/60 pb-6">
          <div className="space-y-1.5 text-left">
            <button
              onClick={handleBack}
              className="group inline-flex items-center gap-1 text-xs font-mono text-outline hover:text-primary transition-colors uppercase cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" /> Voltar ao Início
            </button>
            <h1 className="text-2xl sm:text-3xl font-black uppercase text-on-surface font-display tracking-tight flex items-center gap-2.5">
              <ShoppingBag className="w-6.5 h-6.5 text-primary" /> Histórico de Pedidos
              {isSyncing && (
                <span className="inline-flex items-center gap-1.5 text-[10px] py-1 px-2.5 bg-green-500/10 text-green-400 border border-green-500/20 rounded-full font-mono font-bold animate-pulse lowercase shrink-0">
                  • sincronizando com banco
                </span>
              )}
            </h1>
          </div>
          <div className="text-left sm:text-right font-mono text-[10px] text-outline">
            STATUS OPERACIONAL EM TEMPO REAL • SISTEMA ATIVO
          </div>
        </div>

        {/* Orders list or empty state */}
        {userOrders.length === 0 ? (
          <div className="border border-outline-variant rounded-2xl bg-surface-container-low p-16 text-center space-y-5 shadow-xl max-w-xl mx-auto">
            <div className="w-16 h-16 bg-surface-container-high border border-outline-variant rounded-full flex items-center justify-center mx-auto text-outline/30 animate-pulse">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-on-surface font-bold text-lg">Sem Pedidos Registrados</h3>
              <p className="text-xs text-outline max-w-xs mx-auto leading-relaxed">
                Você ainda não finalizou nenhum pedido de hardware ou componentes de áudio na nossa plataforma.
              </p>
            </div>
            <button
              onClick={() => {
                setView("catalog");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="px-5 py-2.5 bg-primary text-on-primary font-bold font-mono text-xs rounded-xl hover:opacity-95 transition-all uppercase cursor-pointer shadow-lg"
            >
              Explorar Catálogo
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {userOrders.map((order) => {
              const currentStep = getStatusStep(order.status);
              const { text: formattedStatus, badgeClass, iconColor } = getStatusTextAndColors(order.status);

              return (
                <div
                  key={order.id}
                  className="border border-outline-variant bg-surface-container rounded-2xl overflow-hidden shadow-xl hover:border-outline-variant-high transition-all"
                >
                  {/* Order Top Ribbon */}
                  <div className="p-4 sm:p-5 bg-surface-container-high border-b border-outline-variant/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <span className="font-mono text-xs text-primary font-bold">
                        IDENTIFICADOR: {order.displayId || order.id}
                      </span>
                      <span className="text-outline-variant font-mono text-xs hidden sm:inline">|</span>
                      <span className="flex items-center gap-1.5 text-xs text-outline font-mono">
                        <Calendar className="w-3.5 h-3.5" /> {order.date}
                      </span>
                    </div>
                    <div>
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${badgeClass}`}>
                        <span className={iconColor}>●</span> {formattedStatus}
                      </span>
                    </div>
                  </div>

                  {/* Order Body Details */}
                  <div className="p-5 sm:p-6 space-y-6">
                    {/* Stepper Timeline Graphics */}
                    <div>
                      <div className="hidden sm:grid grid-cols-4 gap-2 relative z-10 text-center font-mono text-[9px] text-outline font-bold uppercase">
                        {/* Connecting Line */}
                        <div className="absolute top-2.5 left-[12.5%] right-[12.5%] h-0.5 bg-outline-variant/40 -z-10" />
                        <div
                          className="absolute top-2.5 left-[12.5%] h-0.5 bg-primary transition-all duration-500 -z-10"
                          style={{
                            width: `${currentStep === 1 ? 0 : currentStep === 2 ? 33.33 : currentStep === 3 ? 66.66 : 75}%`,
                          }}
                        />

                        {/* Steps */}
                        <div className="space-y-1.5">
                          <div className={`w-5.5 h-5.5 rounded-full border flex items-center justify-center mx-auto transition-all ${
                            currentStep >= 1 ? "bg-primary border-primary text-on-primary" : "bg-surface border-outline-variant text-outline"
                          }`}>
                            <Clock className="w-3 h-3" />
                          </div>
                          <span className={currentStep >= 1 ? "text-primary" : ""}>Recebido</span>
                        </div>

                        <div className="space-y-1.5 animate-fade-in">
                          <div className={`w-5.5 h-5.5 rounded-full border flex items-center justify-center mx-auto transition-all ${
                            currentStep >= 2 ? "bg-primary border-primary text-on-primary" : "bg-surface border-outline-variant text-outline"
                          }`}>
                            <CheckCircle className="w-3 h-3" />
                          </div>
                          <span className={currentStep >= 2 ? "text-primary" : ""}>Preparando</span>
                        </div>

                        <div className="space-y-1.5">
                          <div className={`w-5.5 h-5.5 rounded-full border flex items-center justify-center mx-auto transition-all ${
                            currentStep >= 3 ? "bg-primary border-primary text-on-primary" : "bg-surface border-outline-variant text-outline"
                          }`}>
                            <Truck className="w-3 h-3" />
                          </div>
                          <span className={currentStep >= 3 ? "text-primary" : ""}>A caminho</span>
                        </div>

                        <div className="space-y-1.5">
                          <div className={`w-5.5 h-5.5 rounded-full border flex items-center justify-center mx-auto transition-all ${
                            currentStep >= 4 ? "bg-primary border-primary text-on-primary" : "bg-surface border-outline-variant text-outline"
                          }`}>
                            <Package className="w-3 h-3" />
                          </div>
                          <span className={currentStep >= 4 ? "text-primary" : ""}>Entregue</span>
                        </div>
                      </div>

                      {/* Small compact mobile status */}
                      <div className="block sm:hidden bg-surface-container-low border border-outline-variant/40 p-3.5 rounded-xl font-mono text-xs">
                        <div className="flex items-center gap-2">
                          <LoaderIcon statusStep={currentStep} />
                          <div className="space-y-0.5 text-left">
                            <p className="text-outline text-[10px] uppercase font-bold">Estágio de Despacho</p>
                            <p className="font-sans font-bold text-on-surface">
                              {currentStep === 1 && "Estágio 1/4 - Recebido no Servidor"}
                              {currentStep === 2 && "Estágio 2/4 - Em Linha de Produção"}
                              {currentStep === 3 && "Estágio 3/4 - Carregado nos Correios"}
                              {currentStep === 4 && "Estágio 4/4 - Entregue no Destino"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Products Grid item listings */}
                    <div className="space-y-2.5">
                      <span className="font-mono text-[9px] text-outline font-bold tracking-widest block uppercase">
                        Especificações Adquiridas ({order.items.length})
                      </span>
                      <div className="divide-y divide-outline-variant/40 border border-outline-variant/40 rounded-xl overflow-hidden bg-surface-container-lowest">
                        {order.items.map((it, index) => (
                          <div key={index} className="p-3.5 flex items-center justify-between gap-4 hover:bg-surface-container-low/20 transition-all">
                            <div className="flex items-center gap-3">
                              {it.image ? (
                                <img
                                  src={it.image}
                                  alt={it.name}
                                  className="w-10 h-10 object-cover rounded bg-surface border border-outline-variant/60"
                                />
                              ) : (
                                <div className="w-10 h-10 bg-primary/10 rounded flex items-center justify-center text-primary border border-primary/20">
                                  <Package className="w-5 h-5" />
                                </div>
                              )}
                              <div className="text-left space-y-0.5">
                                <h4 className="text-xs sm:text-sm font-bold text-on-surface leading-snug">
                                  {it.name}
                                </h4>
                                <p className="font-mono text-[10px] text-outline flex items-center gap-1.5">
                                  <span>Quantidade: <span className="text-on-surface font-sans font-bold">{it.quantity}</span></span>
                                  <span>•</span>
                                  <span>Valor Unitário: <span className="text-on-surface font-sans font-bold">R${it.price.toFixed(2).replace(".", ",")}</span></span>
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-mono text-sm font-bold text-on-surface">
                                R${(it.price * it.quantity).toFixed(2).replace(".", ",")}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Financial summary breakdown list */}
                    <div className="bg-surface-container-low/50 border border-outline-variant/30 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs">
                      <div className="space-y-1 text-left">
                        <span className="text-[9px] font-mono text-outline uppercase tracking-wider font-bold block">
                          Metodologia de Envio
                        </span>
                        <p className="text-on-surface-variant text-xs">
                          Transportadora Privada Prioritária • Coleta em 24 horas úteis
                        </p>
                      </div>
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                        <button
                          onClick={() => setSelectedEmailOrder(order)}
                          className="px-3.5 py-1.5 bg-surface-container-highest hover:bg-surface-container-high active:scale-95 border border-outline-variant rounded-lg text-[10px] font-mono font-bold text-on-surface transition-all flex items-center gap-1.5 cursor-pointer uppercase tracking-wider shrink-0"
                          title="Visualizar e-mail de confirmação enviado para o cliente"
                        >
                          <Mail className="w-3.5 h-3.5 text-primary" /> Ver E-mail
                        </button>
                        <div className="flex sm:flex-col gap-x-4 justify-between items-center sm:items-end font-mono">
                        <span className="text-on-surface-variant text-xs sm:text-[10px] uppercase">Total Pago</span>
                          <span className="text-primary font-sans font-black text-lg">
                            R${order.grandTotal.toFixed(2).replace(".", ",")}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal E-mail de Confirmação de Compra */}
      <OrderConfirmationEmailModal 
        order={selectedEmailOrder}
        isOpen={selectedEmailOrder !== null}
        onClose={() => setSelectedEmailOrder(null)}
      />
    </div>
  );
};

// Compact loader animation helper for mobile viewports
const LoaderIcon: React.FC<{ statusStep: number }> = ({ statusStep }) => {
  return (
    <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 relative">
      <span className="absolute inset-0 border border-primary rounded-full animate-ping opacity-25"></span>
      {statusStep === 1 && <Clock className="w-4 h-4 text-cyan-400" />}
      {statusStep === 2 && <CheckCircle className="w-4 h-4 text-amber-400" />}
      {statusStep === 3 && <Truck className="w-4 h-4 text-purple-400" />}
      {statusStep >= 4 && <Package className="w-4 h-4 text-green-400" />}
    </div>
  );
};
import { useLocation } from "react-router-dom";
import { useSeoMeta } from "../lib/seo";
