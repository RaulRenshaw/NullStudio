/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, lazy, Suspense, memo, useCallback } from "react";
import { AppProvider, useApp } from "./context";
import { Header } from "./components/Header";
import { ProfileDrawer } from "./components/ProfileDrawer";
import { ShieldCheck, Calendar, CheckCircle2, AlertCircle } from "lucide-react";
import { supabase } from "./lib/supabase";

const HomeView = lazy(() => import("./components/HomeView").then((m) => ({ default: m.HomeView })));
const CatalogView = lazy(() => import("./components/CatalogView").then((m) => ({ default: m.CatalogView })));
const CartView = lazy(() => import("./components/CartView").then((m) => ({ default: m.CartView })));
const ProductDetailsView = lazy(() => import("./components/ProductDetailsView").then((m) => ({ default: m.ProductDetailsView })));
const AdminView = lazy(() => import("./components/AdminView").then((m) => ({ default: m.AdminView })));
const AuthView = lazy(() => import("./components/AuthView").then((m) => ({ default: m.AuthView })));
const OrdersHistoryView = lazy(() => import("./components/OrdersHistoryView").then((m) => ({ default: m.OrdersHistoryView })));

const ViewSkeleton = memo(() => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      <span className="text-xs font-mono text-outline">Carregando...</span>
    </div>
  </div>
));
ViewSkeleton.displayName = "ViewSkeleton";

interface ToastProps {
  message: { type: "success" | "info"; text: string } | null;
  onClose: () => void;
}
const Toast = memo(({ message, onClose }: ToastProps) => {
  if (!message) return null;
  return (
    <div className={`fixed top-4 right-4 z-[200] max-w-md p-4 rounded-xl border shadow-2xl animate-shake flex items-start gap-3 backdrop-blur-md ${message.type === "success" ? "bg-green-950/90 border-green-500/30 text-green-200" : "bg-surface-container border-outline-variant/55 text-on-surface"}`}>
      {message.type === "success" ? <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />}
      <div className="space-y-1 text-left">
        <h4 className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#a8a8a8]">
          {message.type === "success" ? "TRANSACAO CONCLUIDA" : "MENSAGEM DO CHECKOUT"}
        </h4>
        <p className="text-xs leading-relaxed font-semibold">{message.text}</p>
      </div>
      <button onClick={onClose} className="px-1 text-sm hover:text-white transition-all hover:scale-110 font-bold self-start">&times;</button>
    </div>
  );
});
Toast.displayName = "Toast";

const Footer = memo(() => (
  <footer className="bg-surface-container-low border-t border-outline-variant py-12 text-xs text-outline font-mono mt-auto cv-auto">
    <div className="max-w-7xl mx-auto px-6 md:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
      <div className="space-y-4">
        <h4 className="text-white font-bold text-sm tracking-wider">VOID</h4>
        <p className="text-on-surface-variant font-sans leading-relaxed text-xs">Marca de eletronicos premium.</p>
        <div className="flex items-center gap-2 pt-1 text-primary">
          <ShieldCheck className="w-4 h-4" />
          <span className="text-[10px] uppercase font-bold tracking-wider">SELO DE CONFIANCA</span>
        </div>
      </div>
      <div className="space-y-3">
        <h4 className="text-white font-bold text-xs uppercase tracking-wider">DIVISAO</h4>
        <ul className="space-y-1.5 font-sans">
          <li><a href="#laptops" className="hover:text-primary transition-colors text-xs">Computadores</a></li>
          <li><a href="#phones" className="hover:text-primary transition-colors text-xs">Celulares</a></li>
          <li><a href="#audio" className="hover:text-primary transition-colors text-xs">Audio</a></li>
          <li><a href="#gaming" className="hover:text-primary transition-colors text-xs">Gaming</a></li>
        </ul>
      </div>
      <div className="space-y-3">
        <h4 className="text-white font-bold text-xs uppercase tracking-wider">INFRA</h4>
        <p className="text-on-surface-variant font-sans leading-relaxed text-xs">Pipeline com Supabase e Stripe.</p>
      </div>
      <div className="space-y-3">
        <h4 className="text-white font-bold text-xs uppercase tracking-wider">STATUS</h4>
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 p-1 bg-surface-container rounded font-mono text-[10px] text-primary w-fit border border-outline-variant/30">
            <Calendar className="w-3.5 h-3.5" /> <span>SNC: VOID ONLINE</span>
          </div>
        </div>
      </div>
    </div>
  </footer>
));
Footer.displayName = "Footer";

const AppContent: React.FC = () => {
  const { currentView, currentUser, clearCart, reloadOrders, setView, isProfileOpen, setIsProfileOpen } = useApp();
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "info"; text: string } | null>(null);
  const handleToastClose = useCallback(() => setToastMessage(null), []);

  useEffect(() => {
    const run = async () => {
      const params = new URLSearchParams(window.location.search);
      const status = params.get("payment");
      if (!status) return;
      if (status === "success") {
        const sessionId = params.get("session_id");
        setToastMessage({ type: "info", text: "Pagamento aprovado. Confirmando pedido..." });
        if (sessionId) {
          try {
            const { data } = supabase ? await supabase.auth.getSession() : { data: { session: null as any } };
            const accessToken = data?.session?.access_token || null;
            const response = await fetch("/api/confirm-checkout-session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ sessionId, accessToken }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.error || "Falha ao confirmar pedido.");
            clearCart();
            await reloadOrders();
            setToastMessage({ type: "success", text: "Pedido confirmado com sucesso." });
            setView("orders-history");
          } catch (err: any) {
            setToastMessage({ type: "info", text: err?.message || "Pagamento aprovado, mas a confirmação do pedido falhou." });
          } finally {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        } else {
          setToastMessage({ type: "info", text: "Pagamento aprovado sem session_id na URL." });
        }
      } else if (status === "cancel") {
        setToastMessage({ type: "info", text: "Checkout cancelado. Seus itens continuam no carrinho." });
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };
    run();
  }, [clearCart, reloadOrders, setView]);

  useEffect(() => {
    const handler = (e: Event) => {
      const view = (e as CustomEvent).detail;
      setView(view);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("voidnav", handler);
    return () => window.removeEventListener("voidnav", handler);
  }, [setView]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(handleToastClose, 7000);
    return () => clearTimeout(timer);
  }, [toastMessage, handleToastClose]);

  const renderView = useCallback(() => {
    switch (currentView) {
      case "home": return <HomeView />;
      case "catalog": return <CatalogView />;
      case "cart": return <CartView />;
      case "details": return <ProductDetailsView />;
      case "auth": return <AuthView />;
      case "orders-history": return <OrdersHistoryView />;
      case "admin": return currentUser?.role === "Administrador" ? <AdminView /> : <AuthView fallbackView="admin" />;
      default: return <HomeView />;
    }
  }, [currentView, currentUser?.role]);

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col justify-between font-sans selection:bg-primary/30 selection:text-white relative">
      <div>
        <Toast message={toastMessage} onClose={handleToastClose} />
        <Header />
        <ProfileDrawer isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
        <main className="relative">
          <Suspense fallback={<ViewSkeleton />}>
            {renderView()}
          </Suspense>
        </main>
      </div>
      <Footer />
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
