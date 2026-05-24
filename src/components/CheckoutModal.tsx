import React, { useState } from "react";
import { useApp } from "../context";
import { X, CheckCircle, Package, Truck, Check, AlertCircle, User } from "lucide-react";

export const CheckoutModal: React.FC = () => {
  const {
    showCheckoutModal,
    setShowCheckoutModal,
    cart,
    clearCart,
    setView,
    addOrder,
    currentUser,
    setIsProfileOpen
  } = useApp();

  const [finished, setFinished] = useState(false);

  if (!showCheckoutModal) return null;

  const totalQty = cart.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
  const taxes = subtotal * 0.0825;
  const shipping = subtotal > 500 ? 0 : 25;
  const grandTotal = subtotal + taxes + shipping;

  const missingPhone = !currentUser?.phone;
  const missingAddress = !currentUser?.address;
  const hasMissingInfo = missingPhone || missingAddress;

  const handleConclude = async () => {
    if (hasMissingInfo) return; // Button is disabled anyway

    const orderItems = cart.map(item => ({
      id: item.product.id,
      name: item.product.name,
      quantity: item.quantity,
      price: item.product.price,
      image: item.product.image
    }));

    const newOrder = {
      id: "PED-" + Math.floor(10000 + Math.random() * 90000),
      date: new Date().toISOString().split("T")[0],
      items: orderItems,
      subtotal,
      grandTotal,
      status: "Confirmado" as const,
      userId: currentUser?.id,
      userEmail: currentUser?.email
    };

    await addOrder(newOrder);

    setFinished(true);
    setTimeout(() => {
      clearCart();
      setShowCheckoutModal(false);
      setFinished(false);
      setView("home");
    }, 3200);
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
      {/* Overlay escuro de fundo */}
      <div
        onClick={() => { if (!finished) setShowCheckoutModal(false); }}
        className="absolute inset-0 bg-black/85 backdrop-blur-sm transition-opacity"
      ></div>

      {/* Container principal do diálogo */}
      <div className="bg-surface border border-outline-variant rounded-xl max-w-lg w-full p-8 relative z-10 shadow-2xl overflow-y-auto max-h-[90vh] animate-fade-in space-y-6">

        {/* Ícone de fechar */}
        {!finished && (
          <button
            onClick={() => setShowCheckoutModal(false)}
            className="absolute top-4 right-4 p-1 hover:bg-surface-container-high rounded-full text-outline hover:text-on-surface cursor-pointer transition-colors"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {finished ? (
          <div className="text-center py-8 space-y-4 animate-fade-in">
            <div className="w-16 h-16 bg-success/15 border border-success/30 text-green-400 rounded-full flex items-center justify-center mx-auto animate-pulse">
              <Check className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold font-mono tracking-tight text-white uppercase">Pedido Transmitido!</h3>
            <p className="text-xs text-on-surface-variant max-w-sm mx-auto leading-relaxed">
              Os componentes de alta fidelidade foram designados para a fila de produção. Você será redirecionado para a página inicial operacional.
            </p>
            <div className="w-12 h-1 bg-primary/20 rounded mx-auto overflow-hidden">
              <div className="h-full bg-primary w-6 rounded animate-pulse"></div>
            </div>
          </div>
        ) : (
          <>
            {/* Título de Confirmação */}
            <div className="text-center space-y-2">
              <CheckCircle className="w-16 h-16 text-primary mx-auto animate-bounce shrink-0" />
              <h2 className="text-2xl font-black text-on-surface tracking-tight uppercase font-display">Especificações Aprovadas</h2>
              <p className="font-body-md text-xs text-on-surface-variant max-w-sm mx-auto">
                Seu payload de componentes premium está verificado e pronto para montagem rápida na linha de produção.
              </p>
            </div>

            <div className="border-t border-outline-variant/60"></div>

            {/* Alerta de perfil incompleto */}
            {hasMissingInfo && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs font-mono text-amber-300 leading-relaxed">
                    <p className="font-bold uppercase tracking-wider mb-1">Perfil incompleto</p>
                    <p>Para finalizar a compra, complete seu perfil com:</p>
                    <ul className="mt-1 space-y-0.5 text-amber-400/80">
                      {missingPhone && <li>• Telefone de contato</li>}
                      {missingAddress && <li>• Endereço de entrega</li>}
                    </ul>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowCheckoutModal(false);
                    setIsProfileOpen(true);
                  }}
                  className="w-full py-2 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-mono text-[11px] font-bold uppercase rounded-lg flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <User className="w-3.5 h-3.5" /> Completar Perfil Agora
                </button>
              </div>
            )}

            {/* Lista dos componentes sendo adquiridos */}
            <div className="space-y-3">
              <span className="font-mono text-[11px] text-outline font-bold tracking-wider block flex items-center gap-1">
                <Package className="w-3.5 h-3.5 text-primary" /> COMPONENTES EM PROCESSAMENTO ({totalQty})
              </span>
              <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                {cart.map(item => (
                  <div key={item.product.id} className="flex justify-between items-center text-xs bg-surface-container-low p-2.5 rounded border border-outline-variant/40">
                    <span className="font-semibold text-on-surface-variant truncate max-w-[280px]">
                      {item.product.name} <span className="text-primary font-mono ml-1 font-bold">x{item.quantity}</span>
                    </span>
                    <span className="font-mono text-outline">${(item.product.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recibo e Despesas Financeiras */}
            <div className="space-y-2 bg-surface-container-lowest border border-outline-variant/50 p-4 rounded-lg text-xs leading-relaxed">
              <div className="flex justify-between">
                <span className="text-outline">Custo de Alocação (Subtotal)</span>
                <span className="font-mono">${subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-outline">Impostos de Consumo (8.25%)</span>
                <span className="font-mono">${taxes.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-outline">Rota de Transporte (Frete)</span>
                <span className="font-mono">{shipping === 0 ? "GRÁTIS" : `$${shipping.toFixed(2)}`}</span>
              </div>
              <div className="border-t border-outline-variant/50 pt-2 flex justify-between font-bold text-sm text-primary">
                <span>TOTAL ESTIMADO DO BLUEPRINT</span>
                <span className="font-mono">${grandTotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            {/* Informação sobre o Frete */}
            <div className="flex items-center gap-3 bg-primary/10 border border-primary/20 p-3.5 rounded-lg text-xs font-mono text-on-surface leading-tight">
              <Truck className="w-4 h-4 text-primary shrink-0 animate-pulse" />
              <span>Coleta prioritária em andamento. O empacotamento premium é finalizado em até 24 horas úteis.</span>
            </div>

            {/* Botão de Finalização */}
            <button
              onClick={handleConclude}
              disabled={hasMissingInfo}
              className="w-full py-3.5 bg-primary disabled:opacity-40 disabled:cursor-not-allowed text-on-primary font-bold text-xs rounded-lg cursor-pointer hover:opacity-95 transition-all font-mono tracking-wider uppercase text-center"
            >
              {hasMissingInfo ? "COMPLETE O PERFIL PARA CONTINUAR" : "CONCLUIR MONTAGEM DO PEDIDO"}
            </button>
          </>
        )}

      </div>
    </div>
  );
};
