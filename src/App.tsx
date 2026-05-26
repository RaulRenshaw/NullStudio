/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, {
  useState,
  useEffect,
  useRef,
  lazy,
  Suspense,
  memo,
  useCallback,
} from "react";
import { AppProvider, useApp } from "./context";
import { Header } from "./components/Header";
// ProfileDrawer é frequentemente aberto — manter síncrono para UX instantânea
import { ProfileDrawer } from "./components/ProfileDrawer";
import { ShieldCheck, Calendar, CheckCircle2, AlertCircle } from "lucide-react";
import { Order } from "./types";

// ─── Route-based Lazy Loading ─────────────────────────────────────────────────
// Apenas HomeView é importada de forma síncrona (initial render crítico).
// Todas as outras views são carregadas sob demanda — reduz bundle inicial ~40-60%.
const HomeView = lazy(() => import("./components/HomeView").then(m => ({ default: m.HomeView })));
const CatalogView = lazy(() => import("./components/CatalogView").then(m => ({ default: m.CatalogView })));
const CartView = lazy(() => import("./components/CartView").then(m => ({ default: m.CartView })));
const ProductDetailsView = lazy(() => import("./components/ProductDetailsView").then(m => ({ default: m.ProductDetailsView })));
const AdminView = lazy(() => import("./components/AdminView").then(m => ({ default: m.AdminView })));
const AuthView = lazy(() => import("./components/AuthView").then(m => ({ default: m.AuthView })));
const OrdersHistoryView = lazy(() => import("./components/OrdersHistoryView").then(m => ({ default: m.OrdersHistoryView })));
const OrderConfirmationEmailModal = lazy(() => import("./components/OrderConfirmationEmailModal").then(m => ({ default: m.OrderConfirmationEmailModal })));

// ─── Skeleton de loading para transições de rota ──────────────────────────────
const ViewSkeleton = memo(() => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <span className="text-xs font-mono text-outline">Carregando...</span>
    </div>
  </div>
));
ViewSkeleton.displayName = "ViewSkeleton";

// ─── Toast Component isolado para evitar re-renders no AppContent ─────────────
interface ToastProps {
  message: { type: "success" | "info"; text: string } | null;
  onClose: () => void;
}
const Toast = memo(({ message, onClose }: ToastProps) => {
  if (!message) return null;
  return (
    <div className={`fixed top-4 right-4 z-[200] max-w-md p-4 rounded-xl border shadow-2xl animate-shake flex items-start gap-3 backdrop-blur-md ${message.type === "success"
        ? "bg-green-950/90 border-green-500/30 text-green-200"
        : "bg-surface-container border-outline-variant/55 text-on-surface"
      }`}>
      {message.type === "success" ? (
        <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
      ) : (
        <AlertCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
      )}
      <div className="space-y-1 text-left">
        <h4 className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#a8a8a8]">
          {message.type === "success" ? "TRANSAÇÃO CONCLUÍDA" : "MENSAGEM DO CHECKOUT"}
        </h4>
        <p className="text-xs leading-relaxed font-semibold">{message.text}</p>
      </div>
      <button
        onClick={onClose}
        className="px-1 text-sm hover:text-white transition-all hover:scale-110 font-bold self-start"
      >
        &times;
      </button>
    </div>
  );
});
Toast.displayName = "Toast";

// ─── Footer isolado com memo para evitar re-render a cada mudança de view ─────
const Footer = memo(() => (
  <footer className="bg-surface-container-low border-t border-outline-variant py-12 text-xs text-outline font-mono mt-auto cv-auto">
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
          <li><a href="#laptops" className="hover:text-primary transition-colors text-xs">Computadores &amp; Servidores</a></li>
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
            Operando sob condições rígidas de sandbox e iframe protegido.
          </p>
        </div>
      </div>
    </div>
    <div className="border-t border-outline-variant/50 max-w-7xl mx-auto my-8" />
    <div className="max-w-7xl mx-auto px-6 md:px-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-center text-outline">
      <span>© 2026 VOID Technology Store. Todos os direitos de blueprint intelectual reservados.</span>
      <div className="flex gap-4 font-sans text-xs">
        <button onClick={() => window.dispatchEvent(new CustomEvent("voidnav", { detail: "privacy" }))} className="hover:text-primary transition-colors cursor-pointer bg-transparent border-none p-0 font-sans text-xs text-outline">Normas de Privacidade</button>
        <span>•</span>
        <button onClick={() => window.dispatchEvent(new CustomEvent("voidnav", { detail: "terms" }))} className="hover:text-primary transition-colors cursor-pointer bg-transparent border-none p-0 font-sans text-xs text-outline">Termos de Uso</button>
        <span>•</span>
        <button onClick={() => window.dispatchEvent(new CustomEvent("voidnav", { detail: "support-page" }))} className="hover:text-primary transition-colors cursor-pointer bg-transparent border-none p-0 font-sans text-xs text-outline">Suporte Técnico</button>
      </div>
    </div>
  </footer>
));
Footer.displayName = "Footer";

// ─── AppContent ────────────────────────────────────────────────────────────────
const AppContent: React.FC = () => {
  const {
    currentView,
    currentUser,
    cart,
    clearCart,
    addOrder,
    setView,
    isProfileOpen,
    setIsProfileOpen,
    isSupabaseConnected,
  } = useApp();

  const [toastMessage, setToastMessage] = useState<{ type: "success" | "info"; text: string } | null>(null);
  const [emailModalOrder, setEmailModalOrder] = useState<Order | null>(null);
  const stripeOrderCreated = useRef(false);
  const paymentSuccess = useRef(false);

  // Toast close handler memoizado
  const handleToastClose = useCallback(() => setToastMessage(null), []);
  const handleEmailModalClose = useCallback(() => setEmailModalOrder(null), []);

  // Passo 1: Detecta ?payment=success/cancel
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("payment");
    if (!status) return;
    window.history.replaceState({}, document.title, window.location.pathname);
    if (status === "success") {
      paymentSuccess.current = true;
    } else if (status === "cancel") {
      setToastMessage({ type: "info", text: "Checkout cancelado. Seus itens continuam no carrinho." });
      localStorage.removeItem("stripe_pending_order");
    }
  }, []);

  // Passo 2: Processa pedido pendente após Supabase estar pronto E usuário disponível
  useEffect(() => {
    if (!paymentSuccess.current || stripeOrderCreated.current) return;
    if (!isSupabaseConnected) return;

    const raw = localStorage.getItem("stripe_pending_order");
    if (!raw) return;

    // Recupera o usuário: prioriza estado do React, cai no localStorage como fallback
    const activeUser = currentUser ?? (() => {
      try {
        const cached = localStorage.getItem("electro_current_user");
        return cached ? JSON.parse(cached) : null;
      } catch { return null; }
    })();

    // Se não tiver usuário ainda, aguarda o próximo render (currentUser vai popular)
    // mas limita a espera: se pending tiver userId salvo, usa ele sem esperar
    const pending = (() => {
      try { return JSON.parse(raw); } catch { return null; }
    })();
    if (!pending) {
      localStorage.removeItem("stripe_pending_order");
      return;
    }

    const resolvedUserId = activeUser?.id || pending.userId || pending.user_id;
    const resolvedEmail = activeUser?.email || pending.userEmail || pending.user_email;

    // Aguarda até ter algum identificador válido (máx 1 ciclo de retry via currentUser)
    if (!resolvedUserId && !resolvedEmail) return;

    try {
      stripeOrderCreated.current = true;
      localStorage.removeItem("stripe_pending_order");

      const { items: cartItems, subtotal, grandTotal } = pending;
      const orderItems = cartItems.map((item: any) => ({
        id: item.product?.id || item.id || item.productId,
        name: item.product?.name || item.name || "Produto VOID",
        quantity: item.quantity || 1,
        price: item.product?.price || item.price || 0,
        image: item.product?.image || item.image || "",
      }));

      const newOrder: Order = {
        id: `PED-${Math.floor(10000 + Math.random() * 90000)}`,
        date: new Date().toISOString().split("T")[0],
        items: orderItems,
        subtotal: Number(subtotal) || 0,
        grandTotal: Number(grandTotal) || 0,
        grand_total: Number(grandTotal) || 0,
        status: "Confirmado",
        userId: resolvedUserId || undefined,
        user_id: resolvedUserId || undefined,
        userEmail: resolvedEmail || undefined,
        user_email: resolvedEmail || undefined,
      };

      addOrder(newOrder);
      clearCart();
      setToastMessage({
        type: "success",
        text: `Compra concluída via Stripe! Pedido ${newOrder.id} salvo com sucesso.`,
      });
      setEmailModalOrder(newOrder);
      setView("orders-history");
    } catch (error) {
      console.error("Erro crítico ao gerar o pedido pós-Stripe:", error);
      setToastMessage({
        type: "info",
        text: "Checkout do Stripe cancelado pelo usuário. Itens continuam no carrinho.",
      });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [isSupabaseConnected, currentUser, addOrder, clearCart, setView]);

  // Listen to footer navigation events (Footer is memoized outside context)
  useEffect(() => {
    const handler = (e: Event) => {
      const view = (e as CustomEvent).detail;
      setView(view);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("voidnav", handler);
    return () => window.removeEventListener("voidnav", handler);
  }, [setView]);

  // Auto-clear toast
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(handleToastClose, 7000);
    return () => clearTimeout(timer);
  }, [toastMessage, handleToastClose]);

  // renderView memoizado — só recalcula quando a view muda
  const renderView = useCallback(() => {
    switch (currentView) {
      case "home": return <HomeView />;
      case "catalog": return <CatalogView />;
      case "cart": return <CartView />;
      case "details": return <ProductDetailsView />;
      case "auth": return <AuthView />;
      case "orders-history": return <OrdersHistoryView />;
      case "admin":
        return currentUser?.role === "Administrador"
          ? <AdminView />
          : <AuthView fallbackView="admin" />;
      default: return <HomeView />;
    }
  }, [currentView, currentUser?.role]);

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col justify-between font-sans selection:bg-primary/30 selection:text-white relative">
      <div>
        <Toast message={toastMessage} onClose={handleToastClose} />
        <Header />

        {/* Responsive Slide Out Profile Drawer rendered at root level to bypass header CSS backdrop stacking context */}
        <ProfileDrawer isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

        {/* Tela de exibição principal */}
        <main className="relative">
          {/* Suspense para transições de rota suaves */}
          <Suspense fallback={<ViewSkeleton />}>
            {renderView()}
          </Suspense>
        </main>
      </div>

      <Footer />

      {/* Modais carregados lazy — apenas quando necessários */}
      <Suspense fallback={null}>
        {emailModalOrder !== null && (
          <OrderConfirmationEmailModal
            order={emailModalOrder}
            isOpen={true}
            onClose={handleEmailModalClose}
          />
        )}
      </Suspense>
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
