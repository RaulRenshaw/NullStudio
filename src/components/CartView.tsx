import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Clock, Loader2, Minus, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { useApp, parseAddress } from "../context";
import { getAccessTokenWithRetry } from "../lib/supabase";
import { useNavigate } from "react-router-dom";

type PaymentMethod = "stripe" | "pix";

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ localStorage helpers para intenÃƒÂ§ÃƒÂ£o de checkout Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
const CHECKOUT_INTENT_KEY = "voidshop_checkout_intent";
const PIX_PENDING_KEY = "voidshop_pix_pending";

export interface CheckoutIntent {
  redirectAfterLogin: string;
  selectedPaymentMethod: PaymentMethod;
}

export function saveCheckoutIntent(method: PaymentMethod) {
  try {
    const intent: CheckoutIntent = {
      redirectAfterLogin: "/carrinho",
      selectedPaymentMethod: method,
    };
    sessionStorage.setItem(CHECKOUT_INTENT_KEY, JSON.stringify(intent));
  } catch {}
}

export function loadCheckoutIntent(): CheckoutIntent | null {
  try {
    const raw = sessionStorage.getItem(CHECKOUT_INTENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearCheckoutIntent() {
  try {
    sessionStorage.removeItem(CHECKOUT_INTENT_KEY);
  } catch {}
}

type PersistedPixState = {
  orderId: string;
  brCode: string;
  brCodeBase64: string;
  expiresAt: string;
  lifecycle: "pending" | "paid" | "cancelled" | "idle";
};

// Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬ CartView Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
export const CartView: React.FC = () => {
  const location = useLocation();
  const {
    cart,
    removeFromCart,
    updateQuantity,
    setView,
    setCategoryFilter,
    currentUser,
    updateProfile,
    clearCart,
    reloadOrders,
  } = useApp();

  const navigate = useNavigate();
  useSeoMeta({
    title: location.pathname.startsWith("/checkout") ? "Checkout" : "Carrinho",
    description: "Finalize sua compra com segurança na VOID Shop.",
    canonicalPath: location.pathname,
    noIndex: true,
    type: "website",
  });

  const [checkingOut, setCheckingOut] = useState(false);
  const [checkingPending, setCheckingPending] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("stripe");
  const [pixModalOpen, setPixModalOpen] = useState(false);
  const [pixData, setPixData] = useState<{
    orderId: string;
    brCode: string;
    brCodeBase64: string;
    expiresAt: string;
  } | null>(null);
  const [pixLifecycle, setPixLifecycle] = useState<"idle" | "pending" | "paid" | "cancelled">("idle");
  const [pixPolling, setPixPolling] = useState(false);
  const [pixCopied, setPixCopied] = useState(false);
  const [pixStatusMessage, setPixStatusMessage] = useState<string | null>(null);

  const [isCheckoutInfoModalOpen, setIsCheckoutInfoModalOpen] = useState(false);
  const [checkoutProfileReady, setCheckoutProfileReady] = useState(false);
  const [checkoutSavedFeedback, setCheckoutSavedFeedback] = useState<string | null>(null);
  const [checkoutForm, setCheckoutForm] = useState({
    name: "",
    email: "",
    phone: "",
    cep: "",
    rua: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    uf: "",
  });
  const [loadingCep, setLoadingCep] = useState(false);

  // Flag anti-duplicata: impede mÃƒÂºltiplas chamadas simultÃƒÂ¢neas
  const checkoutInProgress = useRef(false);

  const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
  const estimatedShipping = subtotal > 500 ? 0 : 0;
  const finalTotal = subtotal + estimatedShipping;

  // pixLocked = true quando hÃƒÂ¡ PIX ativo Ã¢â‚¬â€ bloqueia carrinho, forma de pagamento e add/remover itens
  const pixLocked = pixLifecycle === "pending" && !!pixData;

  const buyButtonLabel = checkingOut
    ? "Processando..."
    : checkingPending
      ? "Verificando PIX..."
      : pixLocked
        ? "Continuar com PIX"
        : paymentMethod === "pix"
          ? "Gerar PIX"
          : "Continuar compra";

  const hasCompleteProfile = useMemo(() => {
    if (!currentUser) return false;
    const parsed = parseAddress(currentUser.address);
    return Boolean(
      currentUser.name &&
        currentUser.email &&
        currentUser.phone &&
        parsed.cep &&
        parsed.rua &&
        parsed.numero
    );
  }, [currentUser]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(PIX_PENDING_KEY);
      if (!raw) return;
      const persisted = JSON.parse(raw) as PersistedPixState;
      if (!persisted?.orderId || persisted.lifecycle !== "pending") return;

      if (persisted.expiresAt) {
        const expiresAtMs = new Date(persisted.expiresAt).getTime();
        if (Number.isFinite(expiresAtMs) && Date.now() >= expiresAtMs) {
          sessionStorage.removeItem(PIX_PENDING_KEY);
          return;
        }
      }

      setPixData({
        orderId: persisted.orderId,
        brCode: persisted.brCode || "",
        brCodeBase64: persisted.brCodeBase64 || "",
        expiresAt: persisted.expiresAt || "",
      });
      setPixLifecycle("pending");
      setPaymentMethod("pix");
      setPixStatusMessage("Você tem um PIX pendente. Clique em \"Continuar com PIX\".");
    } catch {}
  }, []);

  useEffect(() => {
    try {
      if (pixLifecycle === "pending" && pixData?.orderId) {
        const payload: PersistedPixState = {
          orderId: pixData.orderId,
          brCode: pixData.brCode || "",
          brCodeBase64: pixData.brCodeBase64 || "",
          expiresAt: pixData.expiresAt || "",
          lifecycle: "pending",
        };
        sessionStorage.setItem(PIX_PENDING_KEY, JSON.stringify(payload));
      } else {
        sessionStorage.removeItem(PIX_PENDING_KEY);
      }
    } catch {}
  }, [pixData, pixLifecycle]);

  // Sem verificação automática de PIX ao entrar no carrinho.
  // O fluxo de criar/recuperar PIX ocorre apenas ao clicar no botão de checkout.

  // Ã¢â€â‚¬Ã¢â€â‚¬ Restaurar intenÃƒÂ§ÃƒÂ£o de checkout apÃƒÂ³s login Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const intentRestoredRef = useRef(false);
  useEffect(() => {
    if (!currentUser) return;
    if (intentRestoredRef.current) return;
    intentRestoredRef.current = true;

    const intent = loadCheckoutIntent();
    if (!intent) return;

    if (intent.selectedPaymentMethod) {
      setPaymentMethod(intent.selectedPaymentMethod);
    }

    clearCheckoutIntent();
  }, [currentUser]);

  // Ã¢â€â‚¬Ã¢â€â‚¬ Sync de perfil Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  useEffect(() => {
    if (!currentUser) {
      setCheckoutProfileReady(false);
      return;
    }
    const parsed = parseAddress(currentUser.address);
    setCheckoutForm({
      name: currentUser.name || "",
      email: currentUser.email || "",
      phone: currentUser.phone || "",
      cep: parsed.cep || "",
      rua: parsed.rua || "",
      numero: parsed.numero || "",
      complemento: parsed.complemento || "",
      bairro: parsed.bairro || "",
      cidade: parsed.cidade || "",
      uf: parsed.uf || "",
    });
    setCheckoutProfileReady(hasCompleteProfile);
  }, [currentUser, hasCompleteProfile]);

  // Ã¢â€â‚¬Ã¢â€â‚¬ Formatters Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const formatCep = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  };

  const formatPhone = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 11);
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  };

  const handleCepLookup = async (input: string) => {
    const masked = formatCep(input);
    setCheckoutForm((p) => ({ ...p, cep: masked }));
    const digits = masked.replace(/\D/g, "");
    if (digits.length !== 8) return;
    setLoadingCep(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await response.json();
      if (!data?.erro) {
        setCheckoutForm((p) => ({
          ...p,
          rua: data.logradouro || p.rua,
          bairro: data.bairro || p.bairro,
          cidade: data.localidade || p.cidade,
          uf: (data.uf || p.uf || "").toUpperCase().slice(0, 2),
        }));
      }
    } catch {
      // fallback manual
    } finally {
      setLoadingCep(false);
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ Etapa 1: validateAuth Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const validateAuth = (method: PaymentMethod): boolean => {
    if (!currentUser) {
      saveCheckoutIntent(method);
      navigate("/login");
      return false;
    }
    return true;
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ Etapa 2: validateAddress Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const validateAddress = (): boolean => {
    if (!checkoutProfileReady) {
      setValidationError("Complete seus dados de entrega para continuar.");
      setIsCheckoutInfoModalOpen(true);
      return false;
    }
    setValidationError(null);
    return true;
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ Etapa 3: getValidSession Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  async function getValidSession(maxWaitMs = 4000): Promise<string | null> {
    return getAccessTokenWithRetry(maxWaitMs);
  }

  // Ã¢â€â‚¬Ã¢â€â‚¬ Etapa 4: createPixPayment Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const createPixPayment = async () => {
    setCheckingOut(true);
    setApiError(null);
    setPixStatusMessage(null);
    try {
      const accessToken = await getValidSession();
      if (!accessToken) throw new Error("Sessao invalida. Faca login novamente.");
      const response = await fetch("/api/create-pix-charge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken,
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        if (data?.existingOrderId) {
          setPixData({
            orderId: String(data.existingOrderId),
            brCode: "",
            brCodeBase64: "",
            expiresAt: "",
          });
          setPixLifecycle("pending");
          setPaymentMethod("pix");
          setPixStatusMessage("Voce ja possui um PIX pendente. Clique em \"Continuar com PIX\" para retomar.");
          return;
        }
        throw new Error(data?.error || "Falha ao gerar cobranca PIX.");
      }

      // PIX jÃƒÂ¡ pago (detectado na criaÃƒÂ§ÃƒÂ£o)
      if (data?.existing && data?.alreadyPaid) {
        setPixStatusMessage("Esse PIX ja foi pago. Redirecionando para seus pedidos...");
        clearCart();
        await reloadOrders();
        setTimeout(() => setView("orders-history"), 1500);
        return;
      }

      // PIX pendente recuperado OU novo criado Ã¢â‚¬â€ ambos precisam de brCode
      if (!data?.orderId || !data?.brCode || !data?.brCodeBase64) {
        // PIX pendente sem QR Code (erro de comunicaÃƒÂ§ÃƒÂ£o com MP)
        if (data?.existing && data?.orderId) {
          setPixData({
            orderId: String(data.orderId),
            brCode: "",
            brCodeBase64: "",
            expiresAt: String(data.expiresAt || ""),
          });
          setPixLifecycle("pending");
          setPixStatusMessage(
            "Nao foi possivel recuperar o QR Code do PIX. Tente novamente em instantes."
          );
          return;
        }
        throw new Error(data?.error || "Falha ao gerar cobranca PIX.");
      }

      setPixData({
        orderId: String(data.orderId),
        brCode: String(data.brCode),
        brCodeBase64: String(data.brCodeBase64),
        expiresAt: String(data.expiresAt || ""),
      });
      setPixLifecycle("pending");
      setPixCopied(false);
      setPixModalOpen(true);

      if (data?.existing) {
        setPixStatusMessage("Voce ja tinha um PIX pendente. Continue o pagamento por aqui.");
      }
    } catch (err: any) {
      setApiError(err?.message || "Erro no checkout PIX.");
    } finally {
      setCheckingOut(false);
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ Etapa 4: createCardCheckout Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const createCardCheckout = async () => {
    setCheckingOut(true);
    setApiError(null);
    try {
      const accessToken = await getValidSession();
      if (!accessToken) throw new Error("Sessao invalida. Faca login novamente.");
      const response = await fetch("/api/create-checkout-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accessToken,
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
          successUrl: `${window.location.origin}/checkout/sucesso?session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${window.location.origin}/checkout/cancelado`,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.url) throw new Error(data.error || "Falha ao iniciar Stripe.");
      window.location.href = data.url;
    } catch (err: any) {
      setApiError(err?.message || "Erro no checkout Stripe.");
      setCheckingOut(false);
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ Orquestradora principal: handleCheckout Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const handleCheckout = async () => {
    // Se PIX travado, reabre o modal (ou informa que nÃƒÂ£o hÃƒÂ¡ QR disponÃƒÂ­vel)
    if (pixLocked && pixData) {
      if (pixData.brCode && pixData.brCodeBase64) {
        setPixModalOpen(true);
      } else {
        // Sem QR Code local: tenta recuperar do backend (sem criar novo se jÃ¡ houver pendente)
        await handleCheckoutContinue("pix");
      }
      return;
    }
    await handleCheckoutContinue(paymentMethod);
  };

  const handleCheckoutContinue = async (method: PaymentMethod) => {
    if (checkoutInProgress.current) return;
    checkoutInProgress.current = true;

    try {
      if (!validateAuth(method)) return;
      if (!validateAddress()) return;

      if (method === "pix") {
        await createPixPayment();
      } else {
        await createCardCheckout();
      }
    } finally {
      checkoutInProgress.current = false;
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ Salvar endereÃƒÂ§o e continuar checkout Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const saveCheckoutInfoAndProceed = async () => {
    if (!currentUser) return;
    const required = [
      checkoutForm.name,
      checkoutForm.email,
      checkoutForm.phone,
      checkoutForm.cep,
      checkoutForm.rua,
      checkoutForm.numero,
    ];
    if (required.some((f) => !String(f).trim())) {
      setValidationError("Preencha nome, e-mail, telefone, CEP, rua e numero.");
      return;
    }
    try {
      const serializedAddress = JSON.stringify({
        cep: checkoutForm.cep.trim(),
        rua: checkoutForm.rua.trim(),
        numero: checkoutForm.numero.trim(),
        complemento: checkoutForm.complemento.trim(),
        bairro: checkoutForm.bairro.trim(),
        cidade: checkoutForm.cidade.trim(),
        uf: checkoutForm.uf.trim().toUpperCase(),
      });
      await updateProfile(
        checkoutForm.name.trim(),
        checkoutForm.email.trim(),
        checkoutForm.phone.trim(),
        serializedAddress
      );
      setCheckoutProfileReady(true);
      setValidationError(null);
      setCheckoutSavedFeedback("Informacoes salvas.");

      setTimeout(async () => {
        setIsCheckoutInfoModalOpen(false);
        setCheckoutSavedFeedback(null);
        if (paymentMethod === "pix") {
          await createPixPayment();
        } else {
          await createCardCheckout();
        }
      }, 380);
    } catch {
      setValidationError("Nao foi possivel salvar seus dados. Tente novamente.");
    }
  };

  // Ã¢â€â‚¬Ã¢â€â‚¬ Copy PIX code Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  const copyPixCode = async () => {
    if (!pixData?.brCode) return;
    try {
      await navigator.clipboard.writeText(pixData.brCode);
      setPixCopied(true);
      setTimeout(() => setPixCopied(false), 1800);
    } catch {
      setApiError("Nao foi possivel copiar o codigo PIX.");
    }
  };

  // Checagem controlada: 1 request a cada 2s somente com modal PIX aberto.
  // Evita loop explosivo e permite refletir no frontend quando o webhook concluir o pedido.
  const pixPollAttemptsRef = useRef(0);
  useEffect(() => {
    if (!pixModalOpen || !pixData?.orderId || pixLifecycle !== "pending") return;
    let canceled = false;
    let intervalId: any = null;

    const tick = async () => {
      if (canceled) return;
      if (pixPollAttemptsRef.current >= 120) {
        // Para após ~4min (120 * 2s) para evitar tráfego contínuo.
        setPixPolling(false);
        return;
      }
      pixPollAttemptsRef.current += 1;

      try {
        const accessToken = await getValidSession();
        if (!accessToken || canceled) return;

        setPixPolling(true);
        const response = await fetch("/api/check-pix-charge", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ orderId: pixData.orderId }),
        });
        const data = await response.json().catch(() => ({}));
        if (canceled) return;

        const status = String(data?.status || "").toUpperCase();
        if (status === "PAID") {
          setPixStatusMessage("Pagamento confirmado. Finalizando pedido...");
          setPixLifecycle("paid");
          setPixModalOpen(false);
          setPixData(null);
          clearCart();
          await reloadOrders();
          setView("orders-history");
          setPixPolling(false);
          if (intervalId) clearInterval(intervalId);
          return;
        }
        if (status === "CANCELLED" || status === "REFUNDED") {
          setPixStatusMessage("Cobrança PIX cancelada/expirada.");
          setPixLifecycle("cancelled");
          setPixData(null);
          setPixModalOpen(false);
          setPixPolling(false);
          if (intervalId) clearInterval(intervalId);
        }
      } catch {
        if (!canceled) setPixStatusMessage("Falha ao verificar status do PIX.");
      } finally {
        if (!canceled) setPixPolling(false);
      }
    };

    pixPollAttemptsRef.current = 0;
    void tick();
    intervalId = setInterval(() => {
      void tick();
    }, 2000);

    return () => {
      canceled = true;
      if (intervalId) clearInterval(intervalId);
      setPixPolling(false);
    };
  }, [pixModalOpen, pixData?.orderId, pixLifecycle, clearCart, reloadOrders, setView]);

  // Ã¢â€â‚¬Ã¢â€â‚¬ Render Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬Ã¢â€â‚¬
  return (
    <div className="mx-auto max-w-7xl bg-background px-4 py-10 text-on-surface md:px-8">
      <button
        onClick={() => setView("home")}
        className="mb-8 inline-flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-1 text-xs font-mono text-on-surface-variant hover:border-primary hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> VOLTAR AO ECOSSISTEMA
      </button>

      <h1 className="mb-8 text-3xl font-extrabold tracking-tight">RESUMO DO PEDIDO</h1>

      {/* Banner de PIX pendente (exibido quando pixLocked mas modal fechado) */}
      {pixLocked && !pixModalOpen && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-primary/40 bg-primary/10 p-4">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div className="flex-1 text-sm">
            <p className="font-bold text-primary">PIX aguardando pagamento</p>
            <p className="mt-0.5 text-xs text-on-surface-variant">
              Voce tem um PIX pendente. Edicoes no carrinho e troca de forma de pagamento estao bloqueadas ate finalizar ou expirar.
            </p>
          </div>
        </div>
      )}

      {cart.length === 0 ? (
        <div className="rounded-lg border border-outline-variant bg-surface-container p-16 text-center">
          <Trash2 className="mx-auto h-12 w-12 text-outline" />
          <h2 className="mt-3 text-xl font-bold">Seu carrinho esta vazio</h2>
          <button
            onClick={() => {
              setCategoryFilter(null);
              setView("catalog");
            }}
            className="mt-5 rounded-lg bg-primary px-6 py-3 text-xs font-bold uppercase tracking-wider text-on-primary"
          >
            VER CATALOGO
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Ã¢â€â‚¬Ã¢â€â‚¬ Itens Ã¢â€â‚¬Ã¢â€â‚¬ */}
          <div className="space-y-4 lg:col-span-2">
            {cart.map((item) => (
              <div
                key={item.product.id}
                className={`flex flex-col gap-5 rounded-lg border bg-surface-container p-5 sm:flex-row sm:items-center sm:justify-between ${
                  pixLocked ? "border-primary/30 opacity-80" : "border-outline-variant"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border border-outline-variant/40 bg-surface-container p-1">
                    <img alt={item.product.name} className="max-h-full max-w-full object-contain" src={item.product.image} />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-primary">{item.product.category}</p>
                    <h3 className="text-sm font-bold">{item.product.name}</h3>
                    <p className="text-xs text-on-surface-variant">
                      R${item.product.price.toFixed(2).replace(".", ",")} por unidade
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    disabled={pixLocked}
                    onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                    className="rounded border border-outline-variant bg-surface-container-high p-1.5 disabled:cursor-not-allowed disabled:opacity-40"
                    title={pixLocked ? "Bloqueado: PIX pendente" : undefined}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center font-mono text-sm font-bold">{item.quantity}</span>
                  <button
                    disabled={pixLocked}
                    onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                    className="rounded border border-outline-variant bg-surface-container-high p-1.5 disabled:cursor-not-allowed disabled:opacity-40"
                    title={pixLocked ? "Bloqueado: PIX pendente" : undefined}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                  <span className="ml-2 font-mono text-sm font-bold text-primary">
                    R${(item.product.price * item.quantity).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </span>
                  <button
                    disabled={pixLocked}
                    onClick={() => removeFromCart(item.product.id)}
                    className="rounded-lg p-2 text-on-surface-variant hover:text-error disabled:cursor-not-allowed disabled:opacity-40"
                    title={pixLocked ? "Bloqueado: PIX pendente" : undefined}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Ã¢â€â‚¬Ã¢â€â‚¬ Painel lateral Ã¢â€â‚¬Ã¢â€â‚¬ */}
          <div className="space-y-6">
            <div className="rounded-lg border border-outline-variant bg-surface-container-low p-6">
              <h3 className="mb-4 border-b border-outline-variant/40 pb-2 text-xs font-mono uppercase text-on-surface-variant">
                Resumo de pagamento
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Subtotal</span>
                  <span className="font-mono">R${subtotal.toFixed(2).replace(".", ",")}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-on-surface-variant">Envio</span>
                  <span className="font-mono">
                    {estimatedShipping === 0 ? (
                      <span className="font-bold text-primary">GRATIS</span>
                    ) : (
                      `R$${estimatedShipping}`
                    )}
                  </span>
                </div>
                <div className="my-3 border-t border-outline-variant/60" />
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold uppercase">Despesa final</span>
                  <span className="font-mono text-lg font-extrabold text-primary">
                    R${finalTotal.toFixed(2).replace(".", ",")}
                  </span>
                </div>
              </div>

              {/* SeleÃƒÂ§ÃƒÂ£o de mÃƒÂ©todo de pagamento Ã¢â‚¬â€ bloqueada com PIX ativo */}
              <div className="mt-5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={pixLocked}
                  onClick={() => !pixLocked && setPaymentMethod("stripe")}
                  className={`rounded-lg border px-3 py-2 text-xs font-mono font-bold transition-opacity ${
                    pixLocked ? "cursor-not-allowed opacity-40" : ""
                  } ${
                    paymentMethod === "stripe"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-outline-variant text-on-surface-variant"
                  }`}
                  title={pixLocked ? "Bloqueado: cancele o PIX para trocar o metodo" : undefined}
                >
                  Cartao
                </button>
                <button
                  type="button"
                  disabled={pixLocked}
                  onClick={() => !pixLocked && setPaymentMethod("pix")}
                  className={`rounded-lg border px-3 py-2 text-xs font-mono font-bold transition-opacity ${
                    pixLocked ? "cursor-not-allowed opacity-40" : ""
                  } ${
                    paymentMethod === "pix"
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-outline-variant text-on-surface-variant"
                  }`}
                  title={pixLocked ? "Bloqueado: PIX ja ativo" : undefined}
                >
                  PIX
                </button>
              </div>

              {pixLocked && (
                <p className="mt-2 text-[11px] text-primary/80 font-mono">
                  Pagamento bloqueado em PIX ate finalizar ou expirar
                </p>
              )}

              <div className="mt-3 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs font-mono font-bold text-primary">
                {paymentMethod === "pix" ? "Pagamento com PIX (Mercado Pago)" : "Pagamento com cartao"}
              </div>

              <button
                onClick={handleCheckout}
                disabled={checkingOut || checkingPending}
                className="mt-5 w-full rounded-lg bg-primary py-3.5 text-center text-xs font-bold uppercase tracking-wider text-on-primary disabled:opacity-60"
              >
                {buyButtonLabel}
              </button>

              {validationError ? (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning)]/10 p-3 text-xs text-[color:var(--color-warning)]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  {validationError}
                </div>
              ) : null}
              {apiError ? (
                <div className="mt-4 rounded-lg border border-[color:var(--color-danger)]/30 bg-[color:var(--color-danger)]/10 p-3 text-xs text-[color:var(--color-danger)]">
                  {apiError}
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => setView("catalog")}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-outline-variant bg-surface-container py-2.5 text-xs font-mono font-bold uppercase text-on-surface hover:border-primary"
              >
                Continuar comprando
              </button>

              <div className="mt-4 flex items-center gap-2 rounded-lg border border-outline-variant bg-surface p-3 text-[11px] text-on-surface-variant">
                <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                <span>Protocolo de checkout encriptado com chaves SSL.</span>
              </div>
              {pixStatusMessage ? (
                <div className="mt-3 rounded-lg border border-primary/30 bg-primary/10 p-3 text-xs text-primary">
                  {pixStatusMessage}
                </div>
              ) : null}
            </div>

            {/* Ã¢â€â‚¬Ã¢â€â‚¬ Modal de endereÃƒÂ§o Ã¢â€â‚¬Ã¢â€â‚¬ */}
            {isCheckoutInfoModalOpen ? (
              <div className="fixed inset-0 z-[130] flex items-end justify-center p-0 sm:items-center sm:p-4">
                <button
                  type="button"
                  aria-label="Fechar cadastro"
                  className="absolute inset-0 bg-black/70 backdrop-blur-[1px]"
                  onClick={() => setIsCheckoutInfoModalOpen(false)}
                />
                <div className="relative w-full max-w-2xl rounded-t-2xl border border-outline-variant bg-surface p-4 shadow-2xl sm:rounded-2xl sm:p-6">
                  <button
                    onClick={() => setIsCheckoutInfoModalOpen(false)}
                    className="absolute right-3 top-3 rounded-md border border-outline-variant p-1.5 text-on-surface-variant hover:text-on-surface"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <h4 className="mb-4 text-sm font-bold uppercase tracking-wider">Cadastre as informacoes</h4>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 transition-all duration-200">
                    <input
                      value={checkoutForm.name}
                      onChange={(e) => setCheckoutForm((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Nome completo *"
                      className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm sm:col-span-2"
                    />
                    <input
                      value={checkoutForm.email}
                      onChange={(e) => setCheckoutForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="E-mail *"
                      className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm sm:col-span-2"
                    />
                    <input
                      value={checkoutForm.phone}
                      onChange={(e) =>
                        setCheckoutForm((p) => ({ ...p, phone: formatPhone(e.target.value) }))
                      }
                      placeholder="Telefone *"
                      className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm sm:col-span-2"
                    />
                    <div className="relative">
                      <input
                        value={checkoutForm.cep}
                        onChange={(e) => {
                          void handleCepLookup(e.target.value);
                        }}
                        placeholder="CEP *"
                        className="w-full rounded-lg border border-outline-variant bg-surface-container px-3 py-2 pr-9 text-sm"
                      />
                      {loadingCep ? (
                        <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-primary" />
                      ) : null}
                    </div>
                    <input
                      value={checkoutForm.uf}
                      onChange={(e) =>
                        setCheckoutForm((p) => ({
                          ...p,
                          uf: e.target.value.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 2),
                        }))
                      }
                      placeholder="UF"
                      className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm"
                    />
                    <input
                      value={checkoutForm.rua}
                      onChange={(e) => setCheckoutForm((p) => ({ ...p, rua: e.target.value }))}
                      placeholder="Rua *"
                      className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm sm:col-span-2"
                    />
                    <input
                      value={checkoutForm.numero}
                      onChange={(e) => setCheckoutForm((p) => ({ ...p, numero: e.target.value }))}
                      placeholder="Numero *"
                      className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm"
                    />
                    <input
                      value={checkoutForm.complemento}
                      onChange={(e) => setCheckoutForm((p) => ({ ...p, complemento: e.target.value }))}
                      placeholder="Complemento"
                      className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm"
                    />
                    <input
                      value={checkoutForm.bairro}
                      onChange={(e) => setCheckoutForm((p) => ({ ...p, bairro: e.target.value }))}
                      placeholder="Bairro"
                      className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm"
                    />
                    <input
                      value={checkoutForm.cidade}
                      onChange={(e) => setCheckoutForm((p) => ({ ...p, cidade: e.target.value }))}
                      placeholder="Cidade"
                      className="rounded-lg border border-outline-variant bg-surface-container px-3 py-2 text-sm"
                    />
                    <button
                      onClick={saveCheckoutInfoAndProceed}
                      className="mt-2 rounded-lg bg-primary px-4 py-3 text-xs font-bold uppercase tracking-wider text-on-primary sm:col-span-2"
                    >
                      Avancar
                    </button>
                    {checkoutSavedFeedback ? (
                      <div className="sm:col-span-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">
                        {checkoutSavedFeedback}
                      </div>
                    ) : null}
                    {validationError ? (
                      <div className="sm:col-span-2 flex items-start gap-2 rounded-lg border border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning)]/10 p-3 text-xs text-[color:var(--color-warning)]">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        {validationError}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {/* Ã¢â€â‚¬Ã¢â€â‚¬ Modal PIX Ã¢â€â‚¬Ã¢â€â‚¬ */}
            {pixModalOpen && pixData && pixData.brCode && pixData.brCodeBase64 ? (
              <div className="fixed inset-0 z-[140] flex items-end justify-center p-0 sm:items-center sm:p-4">
                <button
                  type="button"
                  aria-label="Fechar PIX"
                  className="absolute inset-0 bg-black/70 backdrop-blur-[1px]"
                  onClick={() => setPixModalOpen(false)}
                />
                <div className="relative w-full max-w-md rounded-t-2xl border border-outline-variant bg-surface p-4 shadow-2xl sm:rounded-2xl sm:p-6">
                  <button
                    onClick={() => setPixModalOpen(false)}
                    className="absolute right-3 top-3 rounded-md border border-outline-variant p-1.5 text-on-surface-variant hover:text-on-surface"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <h4 className="mb-3 text-sm font-bold uppercase tracking-wider">Pague com PIX</h4>
                  <p className="mb-4 text-xs text-on-surface-variant">
                    Escaneie o QR Code no app do banco ou copie o codigo.
                  </p>
                  <img
                    src={pixData.brCodeBase64}
                    alt="QR Code PIX"
                    className="mx-auto h-56 w-56 rounded-lg border border-outline-variant bg-white p-2"
                  />
                  <div className="mt-4 rounded-lg border border-outline-variant bg-surface-container p-3">
                    <p className="mb-2 text-[11px] font-mono text-on-surface-variant">PIX copia e cola</p>
                    <textarea
                      readOnly
                      value={pixData.brCode}
                      className="h-24 w-full resize-none rounded border border-outline-variant bg-surface px-2 py-1 text-[11px] font-mono"
                    />
                    <button
                      onClick={copyPixCode}
                      className="mt-2 w-full rounded-lg bg-primary py-2 text-xs font-bold uppercase tracking-wider text-on-primary"
                    >
                      {pixCopied ? "Copiado!" : "Copiar codigo PIX"}
                    </button>
                  </div>
                  <p className="mt-3 text-[11px] text-on-surface-variant">Pedido: {pixData.orderId}</p>
                  {pixData.expiresAt ? (
                    <p className="text-[11px] text-on-surface-variant">
                      Expira em: {new Date(pixData.expiresAt).toLocaleString("pt-BR")}
                    </p>
                  ) : null}
                  <p className="mt-2 text-[11px] text-primary">
                    {pixPolling
                      ? "Aguardando confirmacao do pagamento..."
                      : "Status do PIX indisponivel no momento."}
                  </p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};





import { useLocation } from "react-router-dom";
import { useSeoMeta } from "../lib/seo";
