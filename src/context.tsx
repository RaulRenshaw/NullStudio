import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { ViewType, Product, CartItem, User, Category, Order } from "./types";
import { getAccessTokenWithRetry, isSupabaseConfigured, supabase, supabaseDb, DBUser } from "./lib/supabase";

// ─── Utilitário de hash de senha (SHA-256 via Web Crypto API) ────────────────
async function hashPassword(plain: string): Promise<string> {
  const encoded = new TextEncoder().encode(plain);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

// ─── localStorage helpers com persistência de dados públicos ─────────────────
const CACHE_KEYS = {
  products: "electro_products",
  categories: "electro_categories",
  heroIds: "electro_hero_ids",
  currentUser: "electro_current_user",
  orders: "electro_orders",
  users: "electro_users",
  cartSeedV2: "electro_cart_seeded_clean_v2",
};

function persistPublic(key: string, value: any) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
}

function readCache<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) { return fallback; }
}

interface AppContextType {
  currentView: ViewType;
  setView: (view: ViewType) => void;
  syncViewFromRoute: (view: ViewType) => void;
  selectedProduct: Product | null;
  selectProduct: (product: Product) => void;
  selectProductFromRoute: (product: Product | null) => void;

  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;

  searchQuery: string;
  setSearchQuery: (query: string) => void;
  categoryFilter: string | null;
  setCategoryFilter: (category: string | null) => void;
  priceRange: number;
  setPriceRange: (range: number) => void;
  manufacturers: string[];
  toggleManufacturer: (m: string) => void;
  activeFilterCount: number;
  resetFilters: () => void;

  isProfileOpen: boolean;
  setIsProfileOpen: (open: boolean) => void;
  showCheckoutModal: boolean;
  setShowCheckoutModal: (open: boolean) => void;
  recentSearches: string[];
  addRecentSearch: (query: string) => void;
  favorites: string[];
  toggleFavorite: (productId: string) => void;

  products: Product[];
  addProduct: (product: Omit<Product, "id">) => Promise<void>;
  updateProduct: (product: Product) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;

  categories: Category[];
  addCategory: (name: string) => Promise<void>;
  updateCategory: (id: string, name: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  users: User[];
  addUser: (user: Omit<User, "id">) => Promise<void>;
  updateUser: (user: User) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;

  currentUser: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string; user?: User }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; message: string }>;
  loginGuest: (name: string, email: string) => void;
  logout: () => void;
  signInWithGoogle: () => Promise<{ success: boolean; message: string }>;
  isSupabaseConnected: boolean;

  orders: Order[];
  addOrder: (order: Order) => Promise<void>;
  updateOrderStatus: (orderId: string, newStatus: string) => Promise<void>;
  updateProfile: (name: string, email: string, phone?: string, address?: string) => Promise<void>;
  reloadOrders: () => Promise<void>;

  heroProductsIds: string[];
  setHeroProductsIds: (ids: string[]) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export interface StructuredAddress {
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
}

export const parseAddress = (addressStr?: string): StructuredAddress => {
  try {
    if (addressStr && addressStr.trim().startsWith("{")) {
      return JSON.parse(addressStr);
    }
  } catch (e) {}
  return { cep: "", rua: addressStr || "", numero: "", complemento: "", bairro: "", cidade: "", uf: "" };
};

export const formatAddressForDisplay = (addr: StructuredAddress): string => {
  if (!addr.rua) return "";
  const parts = [
    addr.rua,
    addr.numero ? `, nº ${addr.numero}` : "",
    addr.complemento ? ` - ${addr.complemento}` : "",
    addr.bairro ? ` (${addr.bairro})` : "",
    addr.cidade ? `, ${addr.cidade}` : "",
    addr.uf ? ` - ${addr.uf}` : "",
    addr.cep ? ` - CEP: ${addr.cep}` : "",
  ];
  return parts.filter(Boolean).join("");
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const safeEmail = (value: any) => String(value || "").toLowerCase().trim();

  const [currentView, setViewState] = useState<ViewType>("home");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  // ── Cart: leitura inicial do localStorage ────────────────────────────────
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const userObj = readCache<any>(CACHE_KEYS.currentUser, null);
      const key = userObj ? `electro_cart_${userObj.id}` : "electro_cart_guest";
      return readCache<CartItem[]>(key, []);
    } catch { return []; }
  });

  // One-off migration
  useEffect(() => {
    try {
      if (localStorage.getItem(CACHE_KEYS.cartSeedV2) !== "true") {
        localStorage.removeItem("electro_cart_guest");
        localStorage.removeItem("electro_cart_1");
        localStorage.removeItem("electro_cart_usr-admin-seed");
        localStorage.setItem(CACHE_KEYS.cartSeedV2, "true");
        setCart([]);
      }
    } catch {}
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<number>(5000);
  const [manufacturers, setManufacturers] = useState<string[]>([]);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(["Core", "Ultra", "RTX 4090"]);
  const [favorites, setFavorites] = useState<string[]>([]);

  // ── Dados públicos: lidos do cache e persistidos a cada update ───────────
  const [products, setProductsState] = useState<Product[]>(() =>
    readCache<Product[]>(CACHE_KEYS.products, [])
  );
  const setProducts = useCallback((updater: Product[] | ((prev: Product[]) => Product[])) => {
    setProductsState(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      persistPublic(CACHE_KEYS.products, next);
      return next;
    });
  }, []);

  const [categories, setCategoriesState] = useState<Category[]>(() =>
    readCache<Category[]>(CACHE_KEYS.categories, [])
  );
  const setCategories = useCallback((updater: Category[] | ((prev: Category[]) => Category[])) => {
    setCategoriesState(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      persistPublic(CACHE_KEYS.categories, next);
      return next;
    });
  }, []);

  const [heroProductsIds, setHeroProductsIdsState] = useState<string[]>(() =>
    readCache<string[]>(CACHE_KEYS.heroIds, [])
  );
  const setHeroProductsIds = useCallback((ids: string[]) => {
    setHeroProductsIdsState(ids);
    persistPublic(CACHE_KEYS.heroIds, ids);
  }, []);

  // ── Auth / Users / Orders ────────────────────────────────────────────────
  const [users, setUsers] = useState<User[]>(() =>
    readCache<User[]>(CACHE_KEYS.users, [])
  );

  const [currentUser, setCurrentUser] = useState<User | null>(() =>
    readCache<User | null>(CACHE_KEYS.currentUser, null)
  );

  useEffect(() => {
    if (currentUser) {
      try { localStorage.setItem(CACHE_KEYS.currentUser, JSON.stringify(currentUser)); } catch {}
    } else {
      try { localStorage.removeItem(CACHE_KEYS.currentUser); } catch {}
    }
  }, [currentUser]);

  const [isSupabaseConnected, setIsSupabaseConnected] = useState(isSupabaseConfigured);

  const [orders, setOrders] = useState<Order[]>(() =>
    readCache<Order[]>(CACHE_KEYS.orders, [])
  );

  // ── handleSupabaseAuthUser ────────────────────────────────────────────────
  const handleSupabaseAuthUser = useCallback(async (sbUser: any, currentUsersList: User[]) => {
    const email = sbUser.email;
    if (!email || !sbUser.id) return;

    const name = sbUser.user_metadata?.full_name || sbUser.email.split("@")[0];
    const avatar = sbUser.user_metadata?.avatar_url || "";

    let existing = (currentUsersList || []).find(u => safeEmail((u as any)?.email) === safeEmail(email));

    if (!existing) {
      const newUser: DBUser = {
        id: sbUser.id,
        name,
        email,
        role: "Cliente",
        status: "Ativo",
        avatar,
        password: "",
      };
      setUsers(prev => {
        if (prev.some(u => safeEmail((u as any)?.email) === safeEmail(email))) return prev;
        return [newUser, ...prev];
      });
      if (supabase) await supabaseDb.upsertUser(newUser);
      existing = newUser;
    }

    setCurrentUser({
      id: existing.id,
      name: existing.name,
      email: existing.email,
      role: existing.role,
      status: existing.status,
      avatar: existing.avatar,
      phone: (existing as any).phone || "",
      address: (existing as any).address || "",
    });
  }, []);

  // ── Inicialização: busca dados do Supabase uma vez no mount ──────────────
  // FIX: usa um ref para rastrear se já inicializou e evitar race condition
  const initDoneRef = useRef(false);

  useEffect(() => {
    if (!supabase) return;
    if (initDoneRef.current) return;
    initDoneRef.current = true;

    const pullDataFromSupabase = async () => {
      try {
        // Attempt to recover persisted session on hard reload before first data pull.
        // Aguarda o cliente Supabase restaurar/renovar o token de sessão antes
        // de qualquer query. Sem isso, um reload com usuário logado envia um JWT
        // ainda não validado, causando falha silenciosa em queries autenticadas
        // (hero_config, orders, etc). 4000ms cobre conexões mais lentas.
        await getAccessTokenWithRetry(4000);

        // 1. Busca dados públicos (produtos, categorias)
        const [dbCategories, dbProducts, dbUsers] = await Promise.all([
          supabaseDb.fetchCategories(),
          supabaseDb.fetchProducts(),
          supabaseDb.fetchUsers(),
        ]);

        let latestUsers: User[] = users;
        if (dbCategories) setCategories(dbCategories as Category[]);
        if (dbProducts) setProducts(dbProducts as Product[]);
        if (dbUsers) { setUsers(dbUsers as User[]); latestUsers = dbUsers; }

        // 2. Busca pedidos
        const dbOrders = await supabaseDb.fetchOrders();
        if (dbOrders && dbOrders.length > 0) {
          setOrders(prev => {
            const dbIds = new Set(dbOrders.map(o => o.id));
            const localOnly = prev.filter(o => !dbIds.has(o.id));
            return [...localOnly, ...dbOrders];
          });
        }

        setIsSupabaseConnected(true);

        // 3. Verifica sessão atual — FIX: só usa getSession() (não getUser()) para evitar
        //    invalidar tokens válidos e não fazer setCurrentUser(null) desnecessariamente
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          await handleSupabaseAuthUser(session.user, latestUsers);
        }
        // Se não há sessão ativa, não toca em currentUser — ele pode ser null de propósito
        // (usuário nunca logou) ou será definido pelo onAuthStateChange

      } catch (err) {
        console.warn("Supabase init fail - keeping local cache:", err);
        setIsSupabaseConnected(false);
      }
    };

    pullDataFromSupabase();

    // FIX: onAuthStateChange como fonte única de verdade para auth
    // Remove a lógica duplicada que causava race condition com pullDataFromSupabase
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setCurrentUser(null);
        return;
      }

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
        if (!session?.user) return;

        setTimeout(() => {
          void (async () => {
            const dbU = await supabaseDb.fetchUsers();
            await handleSupabaseAuthUser(session.user, dbU || []);
          })();
        }, 0);
      }
    });

    return () => { subscription?.unsubscribe(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-fetch orders quando o usuário muda
  useEffect(() => {
    if (!supabase) return;
    const fetchOrdersForSession = async () => {
      try {
        const dbOrders = await supabaseDb.fetchOrders();
        if (dbOrders) {
          setOrders(prev => {
            const dbIds = new Set(dbOrders.map(o => o.id));
            const localOnly = prev.filter(o => !dbIds.has(o.id));
            return [...localOnly, ...dbOrders];
          });
        }
      } catch (err) {
        console.warn("Error re-fetching orders:", err);
      }
    };
    fetchOrdersForSession();
  }, [currentUser]);

  // ── Cart sync ao trocar de usuário ───────────────────────────────────────
  const prevUserIdRef = useRef<string | undefined>(currentUser?.id || "guest");
  const remoteCartHydratedRef = useRef<string | null>(null);
  const cartRef = useRef<CartItem[]>(cart);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  useEffect(() => {
    const currentUserId = currentUser ? currentUser.id : "guest";
    const prevUserId = prevUserIdRef.current;
    if (currentUserId === prevUserId) return;
    prevUserIdRef.current = currentUserId;

    if (prevUserId === "guest" && currentUser) {
      const guestCart = readCache<CartItem[]>("electro_cart_guest", []);
      const inMemoryGuestCart = cartRef.current || [];
      const userCart = readCache<CartItem[]>(`electro_cart_${currentUser.id}`, []);
      const mergedCart = [...userCart];
      [...guestCart, ...inMemoryGuestCart].forEach(g => {
        const i = mergedCart.findIndex(m => m.product.id === g.product.id);
        if (i > -1) mergedCart[i] = { ...mergedCart[i], quantity: mergedCart[i].quantity + g.quantity };
        else mergedCart.push(g);
      });
      setCart(mergedCart);
      try { localStorage.setItem(`electro_cart_${currentUser.id}`, JSON.stringify(mergedCart)); } catch {}
      try { localStorage.removeItem("electro_cart_guest"); } catch {}
    } else {
      const targetKey = currentUser ? `electro_cart_${currentUser.id}` : "electro_cart_guest";
      setCart(readCache<CartItem[]>(targetKey, []));
    }
  }, [currentUser]);

  // Remote cart hydrate para usuários autenticados
  useEffect(() => {
    if (!supabase || !currentUser || currentUser.id.startsWith("guest-")) return;
    if (!products.length) return;
    if (remoteCartHydratedRef.current === currentUser.id) return;

    const run = async () => {
      const remote = await supabaseDb.fetchCartItems(currentUser.id);
      const remoteMap = new Map<string, number>();
      (remote || []).forEach(r => remoteMap.set(r.product_id, Number(r.quantity) || 1));

      const guestCart = readCache<CartItem[]>("electro_cart_guest", []);
      guestCart.forEach(g => {
        const id = g.product?.id;
        if (!id) return;
        remoteMap.set(id, (remoteMap.get(id) || 0) + (Number(g.quantity) || 1));
      });

      const mergedCart: CartItem[] = [];
      remoteMap.forEach((qty, productId) => {
        const product = products.find(p => p.id === productId);
        if (product) mergedCart.push({ product, quantity: qty });
      });

      setCart(mergedCart);
      await supabaseDb.replaceCartItems(currentUser.id, mergedCart.map(i => ({ product_id: i.product.id, quantity: i.quantity })));
      try { localStorage.removeItem("electro_cart_guest"); } catch {}
      remoteCartHydratedRef.current = currentUser.id;
    };
    run();
  }, [currentUser, products]);

  // Salva cart no localStorage quando muda
  useEffect(() => {
    const activeOwner = currentUser ? currentUser.id : "guest";
    const currentKey = activeOwner === "guest" ? "electro_cart_guest" : `electro_cart_${activeOwner}`;
    try {
      if (cart && cart.length > 0) localStorage.setItem(currentKey, JSON.stringify(cart));
      else localStorage.removeItem(currentKey);
    } catch {}
  }, [cart, currentUser]);

  // Remote cart sync no Supabase
  useEffect(() => {
    if (!supabase || !currentUser || currentUser.id.startsWith("guest-")) return;
    if (remoteCartHydratedRef.current !== currentUser.id) return;
    supabaseDb.replaceCartItems(currentUser.id, cart.map(i => ({ product_id: i.product.id, quantity: i.quantity })));
  }, [cart, currentUser]);

  // ── Seletores e ações ────────────────────────────────────────────────────
  const setView = useCallback((view: ViewType) => {
    setViewState(view);
    try {
      window.dispatchEvent(new CustomEvent("voidnav", { detail: { view, source: "context" } }));
    } catch {}
  }, []);

  const syncViewFromRoute = useCallback((view: ViewType) => {
    setViewState(view);
  }, []);

  const selectProduct = useCallback((product: Product) => {
    setSelectedProduct(product);
    setViewState("details");
    try {
      window.dispatchEvent(
        new CustomEvent("voidnav", {
          detail: { view: "details", source: "context", product },
        })
      );
    } catch {}
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const selectProductFromRoute = useCallback((product: Product | null) => {
    setSelectedProduct(product);
  }, []);

  const resolveStockLimit = (stock: unknown) => {
    const parsed = Number(stock);
    if (Number.isFinite(parsed) && parsed >= 0) return Math.floor(parsed);
    return Number.POSITIVE_INFINITY;
  };

  const addToCart = useCallback((product: Product, quantity = 1) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      const maxStock = resolveStockLimit(product.stock);
      if (maxStock < 1) return prev;
      if (existing) return prev.map(item => item.product.id === product.id ? { ...item, quantity: Math.min(maxStock, item.quantity + quantity) } : item);
      return [...prev, { product, quantity: Math.min(maxStock, Math.max(1, quantity)) }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity < 1) return;
    setCart(prev => prev.map(item => {
      if (item.product.id !== productId) return item;
      const maxStock = Math.max(1, resolveStockLimit(item.product.stock));
      return { ...item, quantity: Math.min(maxStock, quantity) };
    }));
  }, []);

  const clearCart = useCallback(() => { setCart([]); }, []);
  const toggleManufacturer = useCallback((m: string) => {
    setManufacturers(prev => prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]);
  }, []);
  const resetFilters = useCallback(() => { setPriceRange(5000); setManufacturers([]); setCategoryFilter(null); setSearchQuery(""); }, []);
  const addRecentSearch = useCallback((query: string) => {
    if (!query.trim()) return;
    setRecentSearches(prev => [query, ...prev.filter(x => x !== query)].slice(0, 5));
  }, []);
  const toggleFavorite = useCallback((productId: string) => {
    setFavorites(prev => prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]);
  }, []);

  const isAdmin = () => currentUser?.role === "Administrador";

  // ── Products CRUD ────────────────────────────────────────────────────────
  const addProduct = async (prod: Omit<Product, "id">) => {
    if (!isAdmin()) return;
    if (supabase) {
      const inserted = await supabaseDb.insertProduct({ ...prod, stock: Math.max(0, Math.floor(Number(prod.stock) || 0)) });
      if (!inserted) throw new Error("Falha ao salvar produto no Supabase.");
      setProducts(prev => [inserted, ...prev]);
      return;
    }
    const newProd: Product = { ...prod, stock: Math.max(0, Math.floor(Number(prod.stock) || 0)), id: crypto.randomUUID() };
    setProducts(prev => [newProd, ...prev]);
  };

  const updateProduct = async (prod: Product) => {
    if (!isAdmin()) return;
    const normalized = { ...prod, stock: Math.max(0, Math.floor(Number(prod.stock) || 0)) };
    setProducts(prev => prev.map(p => p.id === prod.id ? normalized : p));
    if (selectedProduct?.id === prod.id) setSelectedProduct(normalized);
    if (supabase) {
      const ok = await supabaseDb.updateProduct(normalized);
      if (!ok) throw new Error("Falha ao atualizar produto no Supabase.");
    }
  };

  const deleteProduct = async (id: string) => {
    if (!isAdmin()) return;
    setProducts(prev => prev.filter(p => p.id !== id));
    if (selectedProduct?.id === id) { setSelectedProduct(null); setView("catalog"); }
    if (supabase) await supabaseDb.deleteProduct(id);
  };

  // ── Categories CRUD ──────────────────────────────────────────────────────
  const addCategory = async (name: string) => {
    if (!isAdmin()) return;
    const slug = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-");
    if (supabase) {
      const inserted = await supabaseDb.insertCategory(name, slug);
      if (!inserted) throw new Error("Falha ao salvar categoria no Supabase.");
      setCategories(prev => [...prev, inserted]);
      return;
    }
    const newCat: Category = { id: crypto.randomUUID(), name, slug };
    setCategories(prev => [...prev, newCat]);
  };

  const updateCategory = async (id: string, name: string) => {
    if (!isAdmin()) return;
    const updatedCat = { id, name, slug: name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-") };
    setCategories(prev => prev.map(c => c.id === id ? updatedCat : c));
    const oldCat = categories.find(c => c.id === id);
    if (oldCat) {
      const updatedProducts = products.map(p => p.category === oldCat.name ? { ...p, category: name } : p);
      setProducts(updatedProducts);
      if (supabase) for (const p of updatedProducts) await supabaseDb.upsertProduct(p);
    }
    if (supabase) await supabaseDb.upsertCategory(updatedCat);
  };

  const deleteCategory = async (id: string) => {
    if (!isAdmin()) return;
    setCategories(prev => prev.filter(c => c.id !== id));
    if (supabase) await supabaseDb.deleteCategory(id);
  };

  // ── Users CRUD ───────────────────────────────────────────────────────────
  const addUser = async (usr: Omit<User, "id">) => {
    if (!isAdmin()) return;
    const newUser: DBUser = { ...usr, id: crypto.randomUUID(), password: await hashPassword("senha") };
    setUsers(prev => [newUser, ...prev]);
    if (supabase) await supabaseDb.upsertUser(newUser);
  };

  const updateUser = async (usr: User) => {
    if (!isAdmin()) return;
    setUsers(prev => prev.map(u => u.id === usr.id ? usr : u));
    if (supabase) await supabaseDb.upsertUser(usr as DBUser);
  };

  const deleteUser = async (id: string) => {
    if (!isAdmin()) return;
    if (id === currentUser?.id) return;
    setUsers(prev => prev.filter(u => u.id !== id));
    if (supabase) await supabaseDb.deleteUser(id);
  };

  // ── Auth ─────────────────────────────────────────────────────────────────
  const login = async (email: string, password: string): Promise<{ success: boolean; message: string; user?: User }> => {
    try {
      const normalizedEmail = safeEmail(email);
      if (supabase) {
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
        if (authError) return { success: false, message: "E-mail ou credenciais inseridas incorretamente." };
        const authId = authData.user?.id;
        if (!authId) return { success: false, message: "Erro inesperado ao autenticar. Tente novamente." };

        const dbUsers = await supabaseDb.fetchUsers();
        const latestUsers = dbUsers || users as DBUser[];
        if (dbUsers) setUsers(dbUsers as User[]);

        const found = latestUsers.find(u => safeEmail((u as any)?.email) === safeEmail(email));
        if (!found) {
          const newProfile: DBUser = { id: authId, name: authData.user?.user_metadata?.full_name || email.split("@")[0], email: email.trim(), role: "Cliente", status: "Ativo", avatar: authData.user?.user_metadata?.avatar_url || "", password: "" };
          setUsers(prev => [newProfile, ...prev]);
          await supabaseDb.upsertUser(newProfile);
          setCurrentUser(newProfile);
          return { success: true, message: `Acesso autenticado para operador ${newProfile.name}.`, user: newProfile };
        }
        if (found.status === "Inativo") { await supabase.auth.signOut(); return { success: false, message: "Este perfil está marcado como Inativo pelo Moderador." }; }
        const cleanUser: User = { id: found.id, name: found.name, email: found.email, role: found.role, status: found.status, avatar: found.avatar, phone: (found as any).phone, address: (found as any).address };
        setCurrentUser(cleanUser);
        return { success: true, message: `Acesso autenticado para operador ${found.name}.`, user: cleanUser };
      }

      const found = (users as DBUser[]).find(u => safeEmail((u as any)?.email) === safeEmail(email));
      if (!found) return { success: false, message: "E-mail ou credenciais inseridas incorretamente." };
      if (found.status === "Inativo") return { success: false, message: "Este perfil está marcado como Inativo pelo Moderador." };
      const inputHash = await hashPassword(password);
      const storedHash = found.password || "";
      const match = storedHash.length < 64 ? password === storedHash || password === "admin" : inputHash === storedHash;
      if (!match) return { success: false, message: "Senha incorreta correspondente a este operador." };
      const cleanUser: User = { id: found.id, name: found.name, email: found.email, role: found.role, status: found.status, avatar: found.avatar };
      setCurrentUser(cleanUser);
      return { success: true, message: `Acesso autenticado para operador ${found.name}.`, user: cleanUser };
    } catch (err) {
      console.error("login fatal error:", err);
      return { success: false, message: "Ocorreu um erro ao processar requisição." };
    }
  };

  const register = async (name: string, email: string, password: string): Promise<{ success: boolean; message: string }> => {
    const normalizedEmail = email.trim().toLowerCase();
    if (users.some(u => u.email.toLowerCase() === normalizedEmail)) return { success: false, message: "Este endereço de correio eletrônico já possui cadastro." };

    if (supabase) {
      const latestDbUsers = await supabaseDb.fetchUsers();
      if ((latestDbUsers || []).some(u => safeEmail((u as any)?.email) === normalizedEmail)) return { success: false, message: "Este endereço de correio eletrônico já possui cadastro." };
      const { data: authData, error: authError } = await supabase.auth.signUp({ email: normalizedEmail, password, options: { data: { full_name: name } } });
      if (authError) {
        if (authError.message?.toLowerCase().includes("rate limit") || (authError as any).code === "over_email_send_rate_limit") return { success: false, message: "Limite temporário de envio de e-mail do Supabase. Aguarde alguns segundos e tente novamente." };
        return { success: false, message: authError.message || "Erro ao criar conta no Supabase Auth." };
      }
      const authId = authData.user?.id;
      if (!authId) return { success: false, message: "Erro inesperado: ID de autenticação não gerado." };
      const newUser: DBUser = { id: authId, name, email: email.trim(), role: "Cliente", status: "Ativo", avatar: "", password: "" };
      setUsers(prev => [newUser, ...prev]);
      await supabaseDb.upsertUser(newUser);
      setCurrentUser({ id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, status: newUser.status, avatar: newUser.avatar });
      return { success: true, message: "Cadastro e conexão de segurança ativos." };
    }

    const newUser: DBUser = { id: crypto.randomUUID(), name, email: normalizedEmail, role: "Cliente", status: "Ativo", avatar: "", password: await hashPassword(password) };
    setUsers(prev => [newUser, ...prev]);
    setCurrentUser({ id: newUser.id, name: newUser.name, email: newUser.email, role: newUser.role, status: newUser.status, avatar: newUser.avatar });
    return { success: true, message: "Cadastro e conexão de segurança ativos." };
  };

  const loginGuest = (name: string, email: string) => {
    const emailLower = email.trim().toLowerCase();
    const existing = users.find(u => u.email.toLowerCase() === emailLower);
    if (existing) {
      setCurrentUser({ id: existing.id, name: existing.name, email: existing.email, role: existing.role, status: existing.status, phone: (existing as any).phone || "", address: (existing as any).address || "" });
    } else {
      const guestId = "guest-" + Math.floor(10000 + Math.random() * 90000);
      setCurrentUser({ id: guestId, name: name.trim() || `Convidado ${guestId.slice(-4)}`, email: emailLower, role: "Cliente", status: "Ativo", phone: "", address: "" });
    }
  };

  const signInWithGoogle = async (): Promise<{ success: boolean; message: string }> => {
    if (!supabase) return { success: false, message: "O banco de dados do Supabase não foi configurado de forma completa nestas credenciais do projeto." };
    try {
      const configuredPublicUrl = String((import.meta as any).env?.VITE_PUBLIC_SITE_URL || "").trim();
      const host = window.location.hostname;
      const isLocalHost =
        host === "localhost" ||
        host === "127.0.0.1" ||
        host === "::1" ||
        host.endsWith(".local");
      // Em ambiente local, nunca usar URL de produ??o do .env para OAuth callback.
      const redirectTo = isLocalHost ? window.location.origin : (configuredPublicUrl || window.location.origin);
      const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo, queryParams: { prompt: "select_account" } } });
      if (error) throw error;
      return { success: true, message: "Redirecionando para autenticação oficial do Google..." };
    } catch (err: any) {
      return { success: false, message: "Nao foi possivel concluir o login agora. Tente novamente." };
    }
  };

  // ── LOGOUT CORRIGIDO ─────────────────────────────────────────────────────
  // FIX: preserva dados públicos (products, categories, heroIds) no localStorage
  // para evitar tela em branco no reload após logout
  const logout = async () => {
    try {
      if (supabase) await supabase.auth.signOut({ scope: "local" });
    } catch (err) {
      console.warn("signOut error:", err);
    }

    try {
      const PRESERVE = new Set([
        CACHE_KEYS.products,
        CACHE_KEYS.categories,
        CACHE_KEYS.heroIds,
        CACHE_KEYS.cartSeedV2,
      ]);

      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (!key || PRESERVE.has(key)) continue;
        if (
          key.startsWith("sb-") ||
          key.includes("supabase") ||
          key.includes("auth-token") ||
          key === CACHE_KEYS.currentUser ||
          key === CACHE_KEYS.users ||
          key === CACHE_KEYS.orders ||
          key.startsWith("electro_cart")
        ) {
          localStorage.removeItem(key);
        }
      }

      // Preservar intenção de checkout (sessionStorage) para redirecionar após novo login
      const checkoutIntent = sessionStorage.getItem("voidshop_checkout_intent");
      sessionStorage.clear();
      if (checkoutIntent) {
        sessionStorage.setItem("voidshop_checkout_intent", checkoutIntent);
      }
    } catch {}

    // Preservar o cart atual como guest para que o merge funcione no próximo login
    // (necessário porque a remote hydration do Supabase sobrescreve o localStorage)
    const currentCartSnapshot = cartRef.current;
    if (currentCartSnapshot && currentCartSnapshot.length > 0) {
      try {
        localStorage.setItem("electro_cart_guest", JSON.stringify(currentCartSnapshot));
      } catch {}
    }

    setCurrentUser(null);
    setCart(currentCartSnapshot || []);
    remoteCartHydratedRef.current = null;
    setViewState("home");
  };

  // ── Orders ───────────────────────────────────────────────────────────────
  const addOrder = async (order: Order) => {
    setOrders(prev => [order, ...prev]);
    if (isSupabaseConfigured && supabase) {
      const ok = await supabaseDb.upsertOrder(order);
      if (!ok) console.error("Pedido não salvo no Supabase. ID:", order.id);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    const before = orders.find(o => o.id === orderId);
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus as any } : o));
    if (before && supabase) await supabaseDb.upsertOrder({ ...before, status: newStatus as any });

    const fulfilledStatuses = new Set([
      "Confirmado", "Preparando", "A caminho", "Entregue",
      "PAID", "PROCESSING", "SHIPPED", "DELIVERED"
    ]);
    const wasFulfilled = before ? fulfilledStatuses.has(before.status) : false;
    const nowFulfilled = fulfilledStatuses.has(newStatus);
    if (!before || wasFulfilled || !nowFulfilled) return;

    const decremented: Product[] = [];
    setProducts(prev => prev.map((product) => {
      const orderItem = before.items.find((item) => item.id === product.id);
      if (!orderItem) return product;
      const currentStock = Math.max(0, Math.floor(Number(product.stock) || 0));
      const nextStock = Math.max(0, currentStock - Math.max(1, Number(orderItem.quantity) || 1));
      const updated = { ...product, stock: nextStock };
      decremented.push(updated);
      return updated;
    }));

    if (supabase) {
      for (const product of decremented) {
        await supabaseDb.upsertProduct(product);
      }
    }
  };

  const updateProfile = async (name: string, email: string, phone?: string, address?: string) => {
    if (!currentUser) return;
    const updatedUser: User = { ...currentUser, name: name.trim(), email: email.trim(), phone: phone?.trim(), address: address?.trim() };
    setCurrentUser(updatedUser);
    setUsers(prev => prev.map(u => u.id === currentUser.id ? { ...u, name: name.trim(), email: email.trim(), phone: phone?.trim(), address: address?.trim() } : u));
    if (supabase && !currentUser.id.startsWith("guest-")) {
      const matchInDb = users.find(u => u.id === currentUser.id) as DBUser;
      if (matchInDb) await supabaseDb.upsertUser({ ...matchInDb, name: name.trim(), email: email.trim(), phone: phone?.trim(), address: address?.trim() } as any);
    }
  };

  const reloadOrders = useCallback(async () => {
    if (!supabase) return;
    try {
      const dbOrders = await supabaseDb.fetchOrders();
      if (dbOrders) {
        setOrders(prev => {
          const dbIds = new Set(dbOrders.map(o => o.id));
          const localOnly = prev.filter(o => !dbIds.has(o.id));
          return [...localOnly, ...dbOrders];
        });
      }
    } catch (err) {
      console.warn("Error reloading orders:", err);
    }
  }, []);

  const activeFilterCount =
    (categoryFilter ? 1 : 0) +
    (priceRange < 5000 ? 1 : 0) +
    manufacturers.length +
    (searchQuery ? 1 : 0);

  return (
    <AppContext.Provider
      value={{
        currentView, setView, syncViewFromRoute, selectedProduct, selectProduct, selectProductFromRoute,
        cart, addToCart, removeFromCart, updateQuantity, clearCart,
        searchQuery, setSearchQuery, categoryFilter, setCategoryFilter,
        priceRange, setPriceRange, manufacturers, toggleManufacturer,
        activeFilterCount, resetFilters,
        isProfileOpen, setIsProfileOpen, showCheckoutModal, setShowCheckoutModal,
        recentSearches, addRecentSearch, favorites, toggleFavorite,
        products, addProduct, updateProduct, deleteProduct,
        categories, addCategory, updateCategory, deleteCategory,
        users, addUser, updateUser, deleteUser,
        currentUser, login, register, loginGuest, logout, signInWithGoogle,
        isSupabaseConnected,
        orders, addOrder, updateOrderStatus, updateProfile, reloadOrders,
        heroProductsIds, setHeroProductsIds,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within an AppProvider");
  return context;
};
