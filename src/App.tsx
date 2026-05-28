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
const TermsView = lazy(() => import("./components/TermsView").then((m) => ({ default: m.TermsView })));
const SecurityDataView = lazy(() => import("./components/SecurityDataView").then((m) => ({ default: m.SecurityDataView })));
const AboutView = lazy(() => import("./components/AboutView").then((m) => ({ default: m.AboutView })));
const ShippingPolicyView = lazy(() => import("./components/ShippingPolicyView").then((m) => ({ default: m.ShippingPolicyView })));
const RefundPolicyView = lazy(() => import("./components/RefundPolicyView").then((m) => ({ default: m.RefundPolicyView })));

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

const Footer = memo(({ onNavigate }: { onNavigate: (view: string) => void }) => (
  <footer className="bg-background border-t border-outline-variant/40 mt-auto cv-auto">
    <div className="max-w-7xl mx-auto px-6 md:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
      <div className="space-y-5">
        <img src="/branding/voidx-logo-cropped.svg" alt="VoidX" className="w-12 h-12 object-contain" />
        <p className="text-on-surface-variant text-sm leading-relaxed max-w-xs">
          Elevando o padrão do hardware enthusiast no Brasil através de curadoria técnica e engenharia de excelência.
        </p>
        <div className="flex items-center gap-3">
          <button className="w-10 h-10 rounded bg-surface-container-low border border-outline-variant text-on-surface-variant flex items-center justify-center hover:border-primary hover:text-primary transition-colors">
            <ShieldCheck className="w-4 h-4" />
          </button>
          <button className="w-10 h-10 rounded bg-surface-container-low border border-outline-variant text-on-surface-variant flex items-center justify-center hover:border-primary hover:text-primary transition-colors">
            <Calendar className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-white font-black text-xs tracking-[0.16em] uppercase">Navegação</h4>
        <div className="space-y-3 text-on-surface text-sm">
          <button onClick={() => onNavigate("catalog")} className="block hover:text-primary transition-colors text-left">Catálogo Completo</button>
          <button onClick={() => onNavigate("catalog")} className="block hover:text-primary transition-colors text-left">Lançamentos</button>
          <button onClick={() => onNavigate("auth")} className="block hover:text-primary transition-colors text-left">Meu Perfil</button>
          <button onClick={() => onNavigate("orders-history")} className="block hover:text-primary transition-colors text-left">Rastreio</button>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-white font-black text-xs tracking-[0.16em] uppercase">Institucional</h4>
        <div className="space-y-3 text-on-surface text-sm">
          <button onClick={() => onNavigate("about")} className="block hover:text-primary transition-colors text-left">Sobre a VoidX</button>
          <button onClick={() => onNavigate("shipping-policy")} className="block hover:text-primary transition-colors text-left">Políticas de Envio</button>
          <button onClick={() => onNavigate("security-data")} className="block hover:text-primary transition-colors text-left">Segurança & Dados</button>
          <button onClick={() => onNavigate("terms")} className="block hover:text-primary transition-colors text-left">Termos de Uso</button>
          <button onClick={() => onNavigate("refund-policy")} className="block hover:text-primary transition-colors text-left">Estorno e Reembolso</button>
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-white font-black text-xs tracking-[0.16em] uppercase">Newsletter</h4>
        <p className="text-on-surface text-sm leading-relaxed">
          Receba drops exclusivos e descontos técnicos direto no seu e-mail.
        </p>
        <div className="space-y-2">
          <input
            type="email"
            placeholder="seu@email.com"
            className="w-full h-11 rounded bg-surface-container-low border border-outline-variant px-4 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
          />
          <button className="w-full h-10 rounded bg-primary text-on-primary font-bold text-sm hover:bg-primary/90 transition-colors">
            Inscrever-se
          </button>
        </div>
      </div>
    </div>

    <div className="border-t border-outline-variant/40">
      <div className="max-w-7xl mx-auto px-6 md:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <p className="text-on-surface-variant text-xs sm:text-sm">© 2024 VoidX. Engineering Excellence. All rights reserved.</p>
        <div className="flex items-center gap-5 text-outline">
          <span>◉</span>
          <span>◎</span>
          <span>▭</span>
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
      case "terms": return <TermsView />;
      case "security-data": return <SecurityDataView />;
      case "about": return <AboutView />;
      case "shipping-policy": return <ShippingPolicyView />;
      case "refund-policy": return <RefundPolicyView />;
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
      <Footer onNavigate={(view) => setView(view as any)} />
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
