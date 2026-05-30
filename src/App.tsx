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

const preloadAllViews = () =>
  Promise.all([
    import("./components/HomeView"),
    import("./components/CatalogView"),
    import("./components/CartView"),
    import("./components/ProductDetailsView"),
    import("./components/AdminView"),
    import("./components/AuthView"),
    import("./components/OrdersHistoryView"),
    import("./components/TermsView"),
    import("./components/SecurityDataView"),
    import("./components/AboutView"),
    import("./components/ShippingPolicyView"),
    import("./components/RefundPolicyView"),
  ]);

const waitWindowLoaded = () =>
  new Promise<void>((resolve) => {
    if (document.readyState === "complete") {
      resolve();
      return;
    }
    const done = () => {
      window.removeEventListener("load", done);
      resolve();
    };
    window.addEventListener("load", done, { once: true });
  });

const AppBootLoader = memo(() => (
  <div className="fixed inset-0 z-[999] flex items-center justify-center bg-background">
    <div className="relative flex h-28 w-28 items-center justify-center">
      <div className="absolute inset-0 rounded-full border-2 border-primary/20" />
      <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary animate-spin" />
      <span className="text-3xl font-extrabold tracking-tight text-[#0f3f2e]">VX</span>
    </div>
  </div>
));
AppBootLoader.displayName = "AppBootLoader";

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
  <footer className="mt-auto cv-auto border-t border-[#0f5a3f] bg-[#003f2d]">
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-8 py-14 md:grid-cols-4">
      <div className="space-y-4">
        <h4 className="text-2xl font-extrabold uppercase tracking-wide text-white">VOID TECH</h4>
        <p className="max-w-xs text-sm leading-relaxed text-[#b7d7cb]">
          Elevando o padrão do hardware enthusiast no Brasil através de curadoria técnica e engenharia de excelência.
        </p>
      </div>

      <div className="space-y-3">
        <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#d6efe6]">Support</h5>
        <div className="space-y-2 text-sm text-[#d6efe6]">
          <button onClick={() => onNavigate("shipping-policy")} className="block text-left hover:text-white">Shipping Info</button>
          <button onClick={() => onNavigate("refund-policy")} className="block text-left hover:text-white">Returns</button>
          <button onClick={() => onNavigate("security-data")} className="block text-left hover:text-white">FAQ</button>
        </div>
      </div>

      <div className="space-y-3">
        <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#d6efe6]">Company</h5>
        <div className="space-y-2 text-sm text-[#d6efe6]">
          <button onClick={() => onNavigate("shipping-policy")} className="block text-left hover:text-white">Privacy Policy</button>
          <button onClick={() => onNavigate("terms")} className="block text-left hover:text-white">Terms of Service</button>
          <button onClick={() => onNavigate("about")} className="block text-left hover:text-white">Affiliates</button>
        </div>
      </div>

      <div className="space-y-3">
        <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#d6efe6]">Newsletter</h5>
        <div className="flex w-full max-w-xs overflow-hidden rounded">
          <input
            type="email"
            placeholder="Email address"
            className="h-10 flex-1 border border-[#1f5f4a] bg-[#124b3a] px-3 text-sm text-white placeholder:text-[#81ab9d] focus:outline-none"
          />
          <button className="h-10 bg-[#B7F34B] px-4 text-xs font-extrabold uppercase tracking-wide text-[#113b2d] hover:brightness-95">
            Join
          </button>
        </div>
        <div className="flex items-center gap-3 pt-1 text-[#b7d7cb]">
          <button className="flex h-6 w-6 items-center justify-center rounded-full border border-[#2a6b55] text-[10px]">
            @
          </button>
        </div>
      </div>
    </div>

    <div className="border-t border-[#0f5a3f]">
      <div className="mx-auto max-w-7xl px-8 py-6 text-center text-xs text-[#b7d7cb]">
        © 2024 VoidX. Engineering Excellence. All rights reserved.
      </div>
    </div>
  </footer>
));
Footer.displayName = "Footer";

const AppContent: React.FC = () => {
  const { currentView, currentUser, clearCart, reloadOrders, setView, isProfileOpen, setIsProfileOpen } = useApp();
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "info"; text: string } | null>(null);
  const [appReady, setAppReady] = useState(false);
  const handleToastClose = useCallback(() => setToastMessage(null), []);

  useEffect(() => {
    let active = true;
    const minDelay = new Promise((resolve) => setTimeout(resolve, 420));
    const fontsReady = "fonts" in document ? (document as Document & { fonts: { ready: Promise<unknown> } }).fonts.ready : Promise.resolve();

    void Promise.all([preloadAllViews(), waitWindowLoaded(), fontsReady, minDelay]).then(() => {
      if (!active) return;
      setAppReady(true);
    });

    return () => {
      active = false;
    };
  }, []);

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
            setToastMessage({ type: "info", text: err?.message || "Pagamento aprovado, mas a confirmacao do pedido falhou." });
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

  if (!appReady) return <AppBootLoader />;

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col justify-between font-sans selection:bg-primary/30 selection:text-white relative">
      <div>
        <Toast message={toastMessage} onClose={handleToastClose} />
        <Header />
        <div className="h-16" aria-hidden />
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



