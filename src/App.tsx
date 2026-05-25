/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, useRef } from "react";
import { AppProvider, useApp } from "./context";
import { Header } from "./components/Header";
import { ProfileDrawer } from "./components/ProfileDrawer";
import { HomeView } from "./components/HomeView";
import { CatalogView } from "./components/CatalogView";
import { CartView } from "./components/CartView";
import { ProductDetailsView } from "./components/ProductDetailsView";
import { AdminView } from "./components/AdminView";
import { AuthView } from "./components/AuthView";
import { OrdersHistoryView } from "./components/OrdersHistoryView";
import { CheckoutModal } from "./components/CheckoutModal";
import { OrderConfirmationEmailModal } from "./components/OrderConfirmationEmailModal";
import { ShieldCheck, Calendar, CheckCircle2, AlertCircle } from "lucide-react";
import { Order } from "./types";

// O controlador externo para a nossa lógica de visualização
const AppContent: React.FC = () => {
  const { currentView, currentUser, cart, clearCart, addOrder, setView, isProfileOpen, setIsProfileOpen, isSupabaseConnected } = useApp();
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "info"; text: string } | null>(null);
  const [emailModalOrder, setEmailModalOrder] = useState<Order | null>(null);

  // Flag para garantir que o pedido Stripe seja criado uma única vez
  const stripeOrderCreated = useRef(false);

  // Passo 1: detecta ?payment=success/cancel na URL e limpa imediatamente.
  // A criação do pedido acontece no Passo 2, que aguarda o contexto estar pronto.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("payment");
    if (!status) return;
    window.history.replaceState({}, document.title, window.location.pathname);

    if (status === "cancel") {
      setToastMessage({ type: "info", text: "Checkout cancelado. Seus itens continuam no carrinho." });
      localStorage.removeItem("stripe_pending_order");
    }
    // Se "success": o CheckoutModal já salvou stripe_pending_order antes do redirect.
    // O Passo 2 vai processar quando isSupabaseConnected ficar true.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

 // Passo 2: processa o pedido pendente assim que o contexto terminar de inicializar.
  useEffect(() => {
    // Se já criou nesta sessão, ignora
    if (stripeOrderCreated.current) return;
    
    const raw = localStorage.getItem("stripe_pending_order");
    if (!raw) return;
    
    // Aguarda o contexto do Supabase estar 100% pronto e carregado
    if (!isSupabaseConnected) return; 

    let pending: any;
    try { 
      pending = JSON.parse(raw); 
    } catch (e) {
      console.error("Erro ao parsear pedido pendente:", e);
      localStorage.removeItem("stripe_pending_order");
      return;
    }

    try {
      // Evita disparos duplicados em ambientes StrictMode
      stripeOrderCreated.current = true;
      localStorage.removeItem("stripe_pending_order");

      const { items: cartItems, subtotal, grandTotal } = pending;

      // Garantia de mapeamento resiliente tanto para produto aninhado quanto direto
      const orderItems = cartItems.map((item: any) => {
        const prodId = item.product?.id || item.id || item.productId;
        const prodName = item.product?.name || item.name || "Produto VOID";
        const prodPrice = item.product?.price || item.price || 0;
        const prodImage = item.product?.image || item.image || "";
        
        return {
          id: prodId,
          name: prodName,
          quantity: item.quantity || 1,
          price: prodPrice,
          image: prodImage,
        };
      });

      const newOrder: Order = {
        id: `PED-${Math.floor(10000 + Math.random() * 90000)}`,
        date: new Date().toISOString().split("T")[0],
        items: orderItems,
        subtotal: Number(subtotal) || 0,
        
        // Envie em ambas as propriedades para garantir compatibilidade 100% com o banco
        grandTotal: Number(grandTotal) || 0,
        grand_total: Number(grandTotal) || 0, 
        
        status: "Confirmado",
        userId: currentUser?.id || pending.userId || undefined,
        user_id: currentUser?.id || pending.userId || undefined,
        userEmail: currentUser?.email || pending.userEmail || undefined,
        user_email: currentUser?.email || pending.userEmail || undefined,
      };

      // Executa as ações no contexto global
      addOrder(newOrder);
      clearCart();

      // Atualiza os estados locais do layout de sucesso
      setToastMessage({
        type: "success",
        text: `Compra concluída via Stripe! Pedido ${newOrder.id} salvo com sucesso.`,
      });
      setEmailModalOrder(newOrder);
      setView("orders-history");

    } catch (error) {
      console.error("Erro crítico ao gerar o pedido pós-Stripe:", error);
      // Se quebrar aqui, pelo menos o usuário sabe o que houve
      setToastMessage({
        type: "info",
        text: "O pagamento foi aprovado, mas houve um erro ao sincronizar o pedido. Entre em contato com o suporte.",
      });
    }
  }, [isSupabaseConnected, currentUser, addOrder, clearCart, setView]); // 👈 Dependências completas mapeadas

  const renderView = () => {
    switch (currentView) {
      case "home":
        return <HomeView />;
      case "catalog":
        return <CatalogView />;
      case "cart":
        return <CartView />;
      case "details":
        return <ProductDetailsView />;
      case "auth":
        return <AuthView />;
      case "orders-history":
        return <OrdersHistoryView />;
      case "admin":
        if (currentUser && currentUser.role === "Administrador") {
          return <AdminView />;
        } else {
          return <AuthView fallbackView="admin" />;
        }
      default:
        return <HomeView />;
    }
  };

  // Auto-clear Stripe toast notifications after 7 seconds
  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
      }, 7000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col justify-between font-sans selection:bg-primary/30 selection:text-white relative">
      <div>
        {/* Toast Alert Banner for Stripe transaction updates */}
        {toastMessage && (
          <div className={`fixed top-4 right-4 z-[200] max-w-md p-4 rounded-xl border shadow-2xl animate-shake flex items-start gap-3 backdrop-blur-md ${toastMessage.type === "success"
              ? "bg-green-950/90 border-green-500/30 text-green-200"
              : "bg-surface-container border-outline-variant/55 text-on-surface"
            }`}>
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1 text-left">
              <h4 className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#a8a8a8]">
                {/* CORREÇÃO BUG 13: "MENSAGEM" Corrigido com apenas um S */}
                {toastMessage.type === "success" ? "TRANSAÇÃO CONCLUÍDA" : "MENSAGEM DO CHECKOUT"}
              </h4>
              <p className="text-xs leading-relaxed font-semibold">{toastMessage.text}</p>
            </div>
            <button
              onClick={() => setToastMessage(null)}
              className="px-1 text-sm hover:text-white transition-all hover:scale-110 font-bold self-start"
            >
              &times;
            </button>
          </div>
        )}

        <Header />
        <ProfileDrawer isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

        <main className="relative">
          {renderView()}
        </main>
      </div>

      <footer className="bg-surface-container-low border-t border-outline-variant py-12 text-xs text-outline font-mono mt-auto">
        {/* ... Resto do Footer mantido exatamente igual ... */}
        <div className="max-w-7xl mx-auto px-6 md:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <h4 className="text-white font-bold text-sm tracking-wider">VOID</h4>
            <p className="text-on-surface-variant font-sans leading-relaxed text-xs">
              Marca de eletrônicos de consumer premium, combinando design minimalista futurista a especificações técnicas brutais e alto isolamento acústico.
            </p>
            <div className="flex items-center gap-2 pt-1 text-primary">
              <ShieldCheck className="w-4 h-4" />
              <span className="text-[10px] uppercase font-bold tracking-wider">SELO DE CONFIANÇA CERTIFICADO</span>
            </div>
          </div>
          <div className="space-y-3">
            <h4 className="text-white font-bold text-xs uppercase tracking-wider">DIVISÃO DO ECOSSISTEMA</h4>
            <ul className="space-y-1.5 font-sans">
              <li><a href="#laptops" className="hover:text-primary transition-colors text-xs">Computadores & Servidores</a></li>
              <li><a href="#phones" className="hover:text-primary transition-colors text-xs">Tecnologia Móvel Flagship</a></li>
              <li><a href="#audio" className="hover:text-primary transition-colors text-xs">Áudio Hi-Fi com Isolamento</a></li>
              <li><a href="#gaming" className="hover:text-primary transition-colors text-xs">Periféricos de Jogos de Precisão</a></li>
            </ul>
          </div>
          <div className="space-y-3">
            <h4 className="text-white font-bold text-xs uppercase tracking-wider">TRANSPARÊNCIA DE ESPECIFICAÇÃO</h4>
            <p className="text-on-surface-variant font-sans leading-relaxed text-xs">
              Todas as imagens apresentadas nesta plataforma contêm URLs protegidas e verificadas com segurança originadas dos pipelines do Google Cloud Storage.
            </p>
          </div>
          <div className="space-y-3">
            <h4 className="text-white font-bold text-xs uppercase tracking-wider">SISTEMA ATIVO VERIFICADO</h4>
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 p-1 bg-surface-container rounded font-mono text-[10px] text-primary w-fit border border-outline-variant/30">
                <Calendar className="w-3.5 h-3.5" /> <span>SNC: VOID ONLINE</span>
              </div>
              <p className="text-[11px] text-on-surface-variant pt-1 font-sans">
                Operando sob condições rígidas de sandbox e iframe protegido. Imagens diretas ativas.
              </p>
            </div>
          </div>
        </div>
        <div className="border-t border-outline-variant/50 max-w-7xl mx-auto my-8"></div>
        <div className="max-w-7xl mx-auto px-6 md:px-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-center text-outline">
          <span>© 2026 VOID Technology Store. Todos os direitos de blueprint intelectual reservados.</span>
          <div className="flex gap-4 font-sans text-xs">
            <a href="#privacy" className="hover:text-primary transition-colors">Normas de Privacidade</a>
            <span>•</span>
            <a href="#terms" className="hover:text-primary transition-colors">Termos de Uso</a>
            <span>•</span>
            <a href="#support" className="hover:text-primary transition-colors">Suporte Técnico</a>
          </div>
        </div>
      </footer>

      <CheckoutModal />
      <OrderConfirmationEmailModal
        order={emailModalOrder}
        isOpen={emailModalOrder !== null}
        onClose={() => setEmailModalOrder(null)}
      />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}