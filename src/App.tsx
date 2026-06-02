/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect, lazy, Suspense, memo, useCallback } from "react";
import { AppProvider, useApp } from "./context";
import { Header } from "./components/Header";
import { ProfileDrawer } from "./components/ProfileDrawer";
import { CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { getAccessTokenWithRetry } from "./lib/supabase";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { pathToView, slugify, viewToPath } from "./lib/routes";
import { useSeoMeta } from "./lib/seo";
import { buildProductSeoDescription, buildProductSeoTitle, getProductSlug } from "./lib/productSeo";
import { getCatalogCategoryLabel, normalizeCatalogCategorySlug } from "./lib/blog";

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
const SupportView = lazy(() => import("./components/SupportView").then((m) => ({ default: m.SupportView })));
const BlogIndexView = lazy(() => import("./components/BlogIndexView").then((m) => ({ default: m.BlogIndexView })));
const BlogPostView = lazy(() => import("./components/BlogPostView").then((m) => ({ default: m.BlogPostView })));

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
    import("./components/SupportView"),
    import("./components/BlogIndexView"),
    import("./components/BlogPostView"),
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

const trackPageView = (pathname: string) => {
  const gtag = (window as any).gtag;
  if (typeof gtag !== "function") return;
  gtag("event", "page_view", {
    page_title: document.title,
    page_location: window.location.href,
    page_path: pathname,
  });
};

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

const Footer = memo(() => (
  <footer className="mt-auto cv-auto border-t border-[#0f5a3f] bg-[#003f2d]">
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-8 py-14 md:grid-cols-4">
      <div className="space-y-4">
        <h4 className="text-2xl font-extrabold uppercase tracking-wide text-white">VOID TECH</h4>
        <p className="max-w-xs text-sm leading-relaxed text-[#b7d7cb]">Elevando o padrão do hardware enthusiast no Brasil através de curadoria técnica e engenharia de excelência.</p>
      </div>

      <div className="space-y-3">
        <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#d6efe6]">Support</h5>
        <div className="space-y-2 text-sm text-[#d6efe6]">
          <Link to="/contato" className="block text-left hover:text-white">Contato</Link>
          <Link to="/trocas-e-devolucoes" className="block text-left hover:text-white">Trocas e devoluções</Link>
          <Link to="/politica-de-privacidade" className="block text-left hover:text-white">Privacidade</Link>
        </div>
      </div>

      <div className="space-y-3">
        <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#d6efe6]">Company</h5>
        <div className="space-y-2 text-sm text-[#d6efe6]">
          <Link to="/termos-de-uso" className="block text-left hover:text-white">Termos de uso</Link>
          <Link to="/sobre" className="block text-left hover:text-white">Affiliates</Link>
        </div>
      </div>

      <div className="space-y-3">
        <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#d6efe6]">Newsletter</h5>
        <div className="flex w-full max-w-xs overflow-hidden rounded">
          <input type="email" placeholder="Email address" className="h-10 flex-1 border border-[#1f5f4a] bg-[#124b3a] px-3 text-sm text-white placeholder:text-[#81ab9d] focus:outline-none" />
          <button className="h-10 bg-[#B7F34B] px-4 text-xs font-extrabold uppercase tracking-wide text-[#113b2d] hover:brightness-95">Join</button>
        </div>
      </div>
    </div>

    <div className="border-t border-[#0f5a3f]">
      <div className="mx-auto max-w-7xl px-8 py-6 text-center text-xs text-[#b7d7cb]">© 2024 VoidX. Engineering Excellence. All rights reserved.</div>
    </div>
  </footer>
));
Footer.displayName = "Footer";

const ScrollRestoration = () => {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);
  return null;
};

const Breadcrumbs = () => {
  const location = useLocation();
  const parts = location.pathname.split("/").filter(Boolean);
  if (parts.length === 0) return null;

  const labelMap: Record<string, string> = {
    catalogo: "Catálogo",
    produto: "Produto",
    blog: "Blog",
    perfil: "Perfil",
    carrinho: "Carrinho",
    checkout: "Checkout",
    sucesso: "Sucesso",
    cancelado: "Cancelado",
    "minha-conta": "Minha conta",
    pedidos: "Pedidos",
    login: "Login",
    cadastro: "Cadastro",
    favoritos: "Favoritos",
    promocoes: "Promoções",
    categoria: "Categoria",
    busca: "Busca",
    contato: "Contato",
    sobre: "Sobre",
    admin: "Admin",
    termos: "Termos",
    "termos-de-uso": "Termos de uso",
    seguranca: "Segurança",
    "politica-de-privacidade": "Privacidade",
    entrega: "Entrega",
    reembolso: "Reembolso",
    "trocas-e-devolucoes": "Trocas e devoluções",
    pedido: "Pedido",
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-2 text-xs text-on-surface-variant md:px-8">
      <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
        <Link to="/" className="hover:text-primary">Home</Link>
        {parts.map((part, idx) => {
          const path = `/${parts.slice(0, idx + 1).join("/")}`;
          const label = labelMap[part] || decodeURIComponent(part);
          const isLast = idx === parts.length - 1;
          return (
            <React.Fragment key={path}>
              <span>/</span>
              {isLast ? <span className="text-on-surface">{label}</span> : <Link to={path} className="hover:text-primary">{label}</Link>}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

const NotFound = () => (
  <div className="mx-auto max-w-3xl px-6 py-20 text-center">
    <p className="text-sm uppercase tracking-[0.2em] text-primary">404</p>
    <h1 className="mt-3 text-4xl font-extrabold text-on-surface">Página não encontrada</h1>
    <p className="mt-3 text-on-surface-variant">A rota solicitada não existe.</p>
    <Link to="/" className="mt-6 inline-flex items-center gap-2 rounded-lg border border-outline-variant px-4 py-2 text-sm hover:border-primary hover:text-primary">
      Voltar ao início <ArrowRight className="h-4 w-4" />
    </Link>
  </div>
);

const RouteProductLoader = () => {
  const { slug } = useParams();
  const { products, selectProductFromRoute } = useApp();
  const location = useLocation();
  const matchedProduct = products.find((p) => getProductSlug(p) === String(slug || "") || slugify(p.name) === String(slug || "")) || null;
  useSeoMeta({
    title: matchedProduct ? buildProductSeoTitle(matchedProduct) : "Produto",
    description: matchedProduct ? buildProductSeoDescription(matchedProduct) : "Detalhes do produto da VOID Shop.",
    canonicalPath: location.pathname,
    image: matchedProduct?.image || null,
    type: "product",
  });

  useEffect(() => {
    selectProductFromRoute(matchedProduct);
  }, [matchedProduct, selectProductFromRoute]);

  return <ProductDetailsView />;
};

const RouteCategoryLoader = () => {
  const { slug } = useParams();
  const { categories, setCategoryFilter } = useApp();
  const location = useLocation();
  const canonicalSlug = normalizeCatalogCategorySlug(String(slug || ""));
  if (slug && canonicalSlug && canonicalSlug !== slug) {
    return <Navigate to={`/catalogo/${canonicalSlug}`} replace />;
  }
  const matchedCategory = categories.find((c) => c.slug === canonicalSlug || c.slug === slug) || null;
  useSeoMeta({
    title: matchedCategory?.name || "Catálogo",
    description: matchedCategory
      ? `Encontre ${matchedCategory.name.toLowerCase()} com curadoria, comparação e compra rápida.`
      : "Explore o catálogo da VOID Shop com periféricos, acessórios e tecnologia para setup e produtividade.",
    canonicalPath: location.pathname,
    type: "website",
  });

  useEffect(() => {
    const fallbackLabel = canonicalSlug ? getCatalogCategoryLabel(canonicalSlug) : null;
    setCategoryFilter(matchedCategory?.name || fallbackLabel || null);
  }, [canonicalSlug, matchedCategory, setCategoryFilter]);

  return <CatalogView />;
};

const LegacyCategoryRedirect = () => {
  const { slug } = useParams();
  return <Navigate to={slug ? `/catalogo/${slug}` : "/catalogo"} replace />;
};

const AdminRoute = () => {
  const { currentUser } = useApp();
  useSeoMeta({
    title: "Admin",
    description: "Painel administrativo VOID Shop.",
    canonicalPath: "/admin",
    noIndex: true,
    type: "website",
  });
  return currentUser?.role === "Administrador" ? <AdminView /> : <Navigate to="/login" replace />;
};

const RouteSearchLoader = () => {
  const { setSearchQuery } = useApp();
  const location = useLocation();

  useEffect(() => {
    const q = new URLSearchParams(location.search).get("q") || "";
    setSearchQuery(q);
  }, [location.search, setSearchQuery]);

  return <CatalogView />;
};

const CheckoutSuccessPage = () => {
  const { clearCart, reloadOrders } = useApp();
  const navigate = useNavigate();
  const [confirming, setConfirming] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const ranRef = React.useRef(false);
  useSeoMeta({
    title: "Checkout confirmado",
    description: "Pedido confirmado com sucesso.",
    canonicalPath: "/checkout/sucesso",
    noIndex: true,
    type: "website",
  });

  React.useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;
    const run = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const sessionId = params.get("session_id");
        if (!sessionId) { setConfirming(false); return; }
        const accessToken = await getAccessTokenWithRetry(4000);
        const res = await fetch("/api/confirm-checkout-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, accessToken }),
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(result.error || "Falha ao confirmar pedido.");
        clearCart();
        await reloadOrders();
        navigate("/perfil/pedidos", { replace: true });
      } catch (err: any) {
        setError(err?.message || "Erro ao confirmar pedido.");
        setConfirming(false);
      }
    };
    void run();
  }, [clearCart, reloadOrders, navigate]);

  if (confirming) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16 text-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4" />
        <p className="text-on-surface-variant text-sm">Confirmando pagamento...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-16 text-center">
      <h1 className="text-3xl font-extrabold text-on-surface">Pagamento confirmado</h1>
      {error ? <p className="mt-3 text-red-400 text-sm">{error}</p> : <p className="mt-3 text-on-surface-variant">Seu pedido foi confirmado com sucesso.</p>}
      <Link to="/perfil/pedidos" className="mt-6 inline-flex rounded-lg bg-primary px-5 py-3 text-sm font-bold text-on-primary">Ver pedidos</Link>
    </div>
  );
};

const CheckoutCanceledPage = () => {
  useSeoMeta({
    title: "Checkout cancelado",
    description: "Seu carrinho foi preservado para tentar novamente.",
    canonicalPath: "/checkout/cancelado",
    noIndex: true,
    type: "website",
  });
  return (
    <div className="mx-auto max-w-3xl px-6 py-16 text-center">
      <h1 className="text-3xl font-extrabold text-on-surface">Pagamento cancelado</h1>
      <p className="mt-3 text-on-surface-variant">Seu carrinho foi preservado para tentar novamente.</p>
      <Link to="/carrinho" className="mt-6 inline-flex rounded-lg border border-outline-variant px-5 py-3 text-sm font-bold hover:border-primary hover:text-primary">Voltar ao carrinho</Link>
    </div>
  );
};

const PlaceholderPage = ({ title }: { title: string }) => {
  const location = useLocation();
  useSeoMeta({
    title,
    description: `${title} da VOID Shop.`,
    canonicalPath: location.pathname,
    noIndex: true,
    type: "website",
  });
  return (
    <div className="mx-auto max-w-4xl px-6 py-16">
      <h1 className="text-3xl font-extrabold text-on-surface">{title}</h1>
      <p className="mt-2 text-on-surface-variant">Página em transição para roteamento completo.</p>
    </div>
  );
};

const ProfilePage = () => <AuthView />;
const LegacyOrderRedirect = () => {
  const { id } = useParams();
  return <Navigate to={id ? `/perfil/pedidos/${id}` : "/perfil/pedidos"} replace />;
};

const AppContent: React.FC = () => {
  const { currentUser, clearCart, reloadOrders, setView, syncViewFromRoute, selectedProduct, isProfileOpen, setIsProfileOpen } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [toastMessage, setToastMessage] = useState<{ type: "success" | "info"; text: string } | null>(null);
  const [appReady, setAppReady] = useState(false);
  const trackedInitialPageViewRef = React.useRef(false);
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
            const accessToken = await getAccessTokenWithRetry(4000);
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
            navigate("/perfil/pedidos");
          } catch (err: any) {
            setToastMessage({ type: "info", text: err?.message || "Pagamento aprovado, mas a confirmação do pedido falhou." });
          } finally {
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        }
      } else if (status === "cancel") {
        setToastMessage({ type: "info", text: "Checkout cancelado. Seus itens continuam no carrinho." });
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };
    void run();
  }, [clearCart, reloadOrders, navigate]);

  useEffect(() => {
    syncViewFromRoute(pathToView(location.pathname));
  }, [location.pathname, syncViewFromRoute]);

  useEffect(() => {
    if (!trackedInitialPageViewRef.current) {
      trackedInitialPageViewRef.current = true;
      return;
    }
    trackPageView(location.pathname + location.search);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ view?: string; source?: string; product?: any }>).detail;
      const view = detail?.view;
      if (!view) return;
      const productForRoute = detail?.product ?? selectedProduct;
      const target = viewToPath(view as any, productForRoute);
      if (target !== location.pathname) navigate(target);
    };
    window.addEventListener("voidnav", handler as EventListener);
    return () => window.removeEventListener("voidnav", handler as EventListener);
  }, [navigate, location.pathname, selectedProduct]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(handleToastClose, 7000);
    return () => clearTimeout(timer);
  }, [toastMessage, handleToastClose]);

  if (!appReady) return <AppBootLoader />;

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col justify-between font-sans selection:bg-primary/30 selection:text-white relative">
      <div>
        <Toast message={toastMessage} onClose={handleToastClose} />
        <Header />
        <div className="h-16" aria-hidden />
        <ProfileDrawer isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
        <Breadcrumbs />
        <main className="relative">
          <ScrollRestoration />
          <Suspense fallback={<ViewSkeleton />}>
            <Routes>
              <Route path="/" element={<HomeView />} />
              <Route path="/catalogo" element={<CatalogView />} />
              <Route path="/catalogo/:slug" element={<RouteCategoryLoader />} />
              <Route path="/categoria/:slug" element={<LegacyCategoryRedirect />} />
              <Route path="/busca" element={<RouteSearchLoader />} />
              <Route path="/produto/:slug" element={<RouteProductLoader />} />
              <Route path="/blog" element={<BlogIndexView />} />
              <Route path="/blog/:slug" element={<BlogPostView />} />
              <Route path="/carrinho" element={<CartView />} />
              <Route path="/checkout" element={<CartView />} />
              <Route path="/checkout/sucesso" element={<CheckoutSuccessPage />} />
              <Route path="/checkout/cancelado" element={<CheckoutCanceledPage />} />
              <Route path="/perfil" element={<ProfilePage />} />
              <Route path="/perfil/pedidos" element={<OrdersHistoryView />} />
              <Route path="/perfil/pedidos/:id" element={<PlaceholderPage title="Detalhes do pedido" />} />
              <Route path="/pedido/:id" element={<LegacyOrderRedirect />} />
              <Route path="/login" element={<AuthView />} />
              <Route path="/cadastro" element={<AuthView />} />
              <Route path="/favoritos" element={<PlaceholderPage title="Favoritos" />} />
              <Route path="/promocoes" element={<PlaceholderPage title="Promoções" />} />
              <Route path="/contato" element={<SupportView />} />
              <Route path="/sobre" element={<AboutView />} />
              <Route path="/trocas-e-devolucoes" element={<ShippingPolicyView />} />
              <Route path="/politica-de-privacidade" element={<SecurityDataView />} />
              <Route path="/termos-de-uso" element={<TermsView />} />
              <Route path="/entrega" element={<Navigate to="/trocas-e-devolucoes" replace />} />
              <Route path="/reembolso" element={<Navigate to="/trocas-e-devolucoes" replace />} />
              <Route path="/seguranca" element={<Navigate to="/politica-de-privacidade" replace />} />
              <Route path="/termos" element={<Navigate to="/termos-de-uso" replace />} />
              <Route path="/minha-conta" element={<Navigate to="/perfil" replace />} />
              <Route path="/minha-conta/pedidos" element={<Navigate to="/perfil/pedidos" replace />} />
              <Route path="/minha-conta/pedidos/:id" element={<LegacyOrderRedirect />} />
              <Route path="/admin" element={<AdminRoute />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
      </div>
      <Footer />
    </div>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </BrowserRouter>
  );
}
