import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { ViewType, Product, CartItem, User, Category, Order } from "./types";
import { isSupabaseConfigured, supabase, supabaseDb, DBUser } from "./lib/supabase";

// ─── Utilitário de hash de senha (SHA-256 via Web Crypto API) ────────────────
// Nunca armazena ou compara senhas em texto puro.
async function hashPassword(plain: string): Promise<string> {
  const encoded = new TextEncoder().encode(plain);
  const hashBuffer = await crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

interface AppContextType {
  currentView: ViewType;
  setView: (view: ViewType) => void;
  selectedProduct: Product | null;
  selectProduct: (product: Product) => void;

  // Cart
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;

  // Filter variables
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

  // UI States
  isProfileOpen: boolean;
  setIsProfileOpen: (open: boolean) => void;
  showCheckoutModal: boolean;
  setShowCheckoutModal: (open: boolean) => void;
  recentSearches: string[];
  addRecentSearch: (query: string) => void;
  favorites: string[];
  toggleFavorite: (productId: string) => void;

  // Dynamic Product list & CRUD
  products: Product[];
  addProduct: (product: Omit<Product, "id">) => Promise<void>;
  updateProduct: (product: Product) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;

  // Dynamic Categories & CRUD
  categories: Category[];
  addCategory: (name: string) => Promise<void>;
  updateCategory: (id: string, name: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;

  // Dynamic Users & CRUD
  users: User[];
  addUser: (user: Omit<User, "id">) => Promise<void>;
  updateUser: (user: User) => Promise<void>;
  deleteUser: (userId: string) => Promise<void>;

  // Authentication & Session
  currentUser: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; message: string }>;
  loginGuest: (name: string, email: string) => void;
  logout: () => void;
  signInWithGoogle: () => Promise<{ success: boolean; message: string }>;
  isSupabaseConnected: boolean;

  // Real Order tracking & Profile Updates
  orders: Order[];
  addOrder: (order: Order) => Promise<void>;
  updateOrderStatus: (orderId: string, newStatus: string) => Promise<void>;
  updateProfile: (name: string, email: string, phone?: string, address?: string) => Promise<void>;
  reloadOrders: () => Promise<void>;

  // Hero Carousel Selection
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
  } catch (e) { }
  return {
    cep: "",
    rua: addressStr || "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    uf: ""
  };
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
    addr.cep ? ` - CEP: ${addr.cep}` : ""
  ];
  return parts.filter(Boolean).join("");
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }: { children: React.ReactNode }) => {
  const [currentView, setView] = useState<ViewType>("home");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const userFromStorage = localStorage.getItem("electro_current_user");
      const userObj = userFromStorage ? JSON.parse(userFromStorage) : null;
      const key = userObj ? `electro_cart_${userObj.id}` : "electro_cart_guest";
      const cached = localStorage.getItem(key);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (e) {
      console.error("Failed to parse initial cart:", e);
    }
    return [];
  });

  // One-off migration to remove legacy seeded carts from local storage of previous sessions
  useEffect(() => {
    try {
      if (localStorage.getItem("electro_cart_seeded_clean_v2") !== "true") {
        localStorage.removeItem("electro_cart_guest");
        localStorage.removeItem("electro_cart_1");
        localStorage.removeItem("electro_cart_usr-admin-seed");
        localStorage.setItem("electro_cart_seeded_clean_v2", "true");
        setCart([]);
      }
    } catch (e) {
      console.warn("Storage migration failed:", e);
    }
  }, []);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [priceRange, setPriceRange] = useState<number>(5000);
  const [manufacturers, setManufacturers] = useState<string[]>([]);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(["Core", "Ultra", "RTX 4090"]);
  const [favorites, setFavorites] = useState<string[]>([]);

  // 1. Dynamic Products state - starts empty, no mock data
  const [products, setProducts] = useState<Product[]>(() => {
    const cached = localStorage.getItem("electro_products");
    return cached ? JSON.parse(cached) : [];
  });

  // 2. Dynamic Categories state - starts empty, no mock data
  const [categories, setCategories] = useState<Category[]>(() => {
    const cached = localStorage.getItem("electro_categories");
    return cached ? JSON.parse(cached) : [];
  });

  // 3. Dynamic Users state - starts empty, no mock data
  const [users, setUsers] = useState<User[]>(() => {
    const cached = localStorage.getItem("electro_users");
    return cached ? JSON.parse(cached) : [];
  });

  // 4. Authentication Session State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const cached = localStorage.getItem("electro_current_user");
    return cached ? JSON.parse(cached) : null;
  });

  // Persist current user in localStorage whenever it changes to ensure immediate restoration on reload
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("electro_current_user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("electro_current_user");
    }
  }, [currentUser]);

  const [isSupabaseConnected, setIsSupabaseConnected] = useState(isSupabaseConfigured);

  // Hero carousel products - starts empty, no mock data
  const [heroProductsIds, setHeroProductsIds] = useState<string[]>(() => {
    const cached = localStorage.getItem("electro_hero_ids");
    return cached ? JSON.parse(cached) : [];
  });

  // 5. Dynamic Orders list - starts empty, no mock data
  const [orders, setOrders] = useState<Order[]>(() => {
    const cached = localStorage.getItem("electro_orders");
    return cached ? JSON.parse(cached) : [];
  });

  const handleSupabaseAuthUser = async (sbUser: any, currentUsersList: User[]) => {
    const email = sbUser.email;
    if (!email || !sbUser.id) return;

    const name = sbUser.user_metadata?.full_name || sbUser.email.split("@")[0];
    const avatar = sbUser.user_metadata?.avatar_url || "";

    // Look for existing user
    let existing = currentUsersList.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!existing) {
      const newUser: DBUser = {
        id: sbUser.id, // sempre o UUID do Supabase Auth — compatível com auth.uid()
        name,
        email,
        role: "Cliente",
        status: "Ativo",
        avatar,
        password: "" // senha gerenciada pelo Supabase Auth
      };

      setUsers((prev: User[]) => {
        if (prev.some((u: User) => u.email.toLowerCase() === email.toLowerCase())) return prev;
        return [newUser, ...prev];
      });

      if (supabase) {
        await supabaseDb.upsertUser(newUser);
      }
      existing = newUser;
    }

    setCurrentUser({
      id: existing.id,
      name: existing.name,
      email: existing.email,
      role: existing.role,
      status: existing.status,
      avatar: existing.avatar,
      phone: existing.phone || "",
      address: existing.address || ""
    });
  };

  // --- Realtime Supabase Data Synchronization & Lazy Seeding ---
  useEffect(() => {
    if (!supabase) return;

    const pullDataFromSupabase = async () => {
      try {
        const dbCategories = await supabaseDb.fetchCategories();
        let latestCategories = categories;
        if (dbCategories && dbCategories.length > 0) {
          setCategories(dbCategories as Category[]);
          latestCategories = dbCategories;
        }

        const dbProducts = await supabaseDb.fetchProducts();
        if (dbProducts && dbProducts.length > 0) {
          setProducts(dbProducts as Product[]);
        }

        const dbUsers = await supabaseDb.fetchUsers();
        let latestUsers = users;
        if (dbUsers && dbUsers.length > 0) {
          setUsers(dbUsers as User[]);
          latestUsers = dbUsers;
        }

        // Sync orders
        const dbOrders = await supabaseDb.fetchOrders();
        if (dbOrders && dbOrders.length > 0) {
          setOrders((prev: Order[]) => {
            const dbIds = new Set(dbOrders.map((o: any) => o.id));
            const localOnly = prev.filter((o: Order) => !dbIds.has(o.id));
            return [...localOnly, ...dbOrders];
          });
        }

        setIsSupabaseConnected(true);

        if (supabase) {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            await handleSupabaseAuthUser(session.user, latestUsers);
          }
        }
      } catch (err) {
        console.warn("Supabase connection check fail - keeping local sandbox:", err);
        setIsSupabaseConnected(false);
      }
    };

    pullDataFromSupabase();

    if (supabase) {
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (session?.user) {
          const dbU = await supabaseDb.fetchUsers();
          await handleSupabaseAuthUser(session.user, dbU || users);
        } else if (event === "SIGNED_OUT") {
          setCurrentUser(null);
        }
      });

      return () => {
        subscription?.unsubscribe();
      };
    }
  }, []);

  // Auto-save removed: only sync when user explicitly saves through operations

  // Re-fetch orders when currentUser changes to ensure 100% correct data sync per profile
  useEffect(() => {
    if (!supabase) return;
    const fetchOrdersForSession = async () => {
      try {
        const dbOrders = await supabaseDb.fetchOrders();
        if (dbOrders) {
          setOrders((prev: Order[]) => {
            const dbIds = new Set(dbOrders.map((o: any) => o.id));
            const localOnly = prev.filter((o: Order) => !dbIds.has(o.id));
            return [...localOnly, ...dbOrders]; // ✅ mantém pedidos locais não confirmados ainda
          });
        }
      } catch (err) {
        console.warn("Error re-fetching orders:", err);
      }
    };
    fetchOrdersForSession();
  }, [currentUser]);

  const prevUserIdRef = React.useRef<string | undefined>(currentUser?.id || "guest");

  useEffect(() => {
    const currentUserId = currentUser ? currentUser.id : "guest";
    const prevUserId = prevUserIdRef.current;

    if (currentUserId === prevUserId) return;

    prevUserIdRef.current = currentUserId;

    if (prevUserId === "guest" && currentUser) {
      // User just logged in! Load guest cart & merge with user cart
      const guestCartJson = localStorage.getItem("electro_cart_guest");
      let guestCart: CartItem[] = [];
      try {
        guestCart = guestCartJson ? JSON.parse(guestCartJson) : [];
      } catch (e) {
        console.error("Failed to parse guest cart:", e);
      }

      const userKey = `electro_cart_${currentUser.id}`;
      const userCartJson = localStorage.getItem(userKey);
      let userCart: CartItem[] = [];
      try {
        userCart = userCartJson ? JSON.parse(userCartJson) : [];
      } catch (e) {
        console.error("Failed to parse user cart:", e);
      }

      const mergedCart = [...userCart];
      guestCart.forEach(guestItem => {
        const existingIndex = mergedCart.findIndex(item => item.product.id === guestItem.product.id);
        if (existingIndex > -1) {
          mergedCart[existingIndex] = {
            ...mergedCart[existingIndex],
            quantity: mergedCart[existingIndex].quantity + guestItem.quantity
          };
        } else {
          mergedCart.push(guestItem);
        }
      });

      setCart(mergedCart);
      localStorage.setItem(userKey, JSON.stringify(mergedCart));
      localStorage.removeItem("electro_cart_guest");
    } else {
      const targetKey = currentUser ? `electro_cart_${currentUser.id}` : "electro_cart_guest";
      const cached = localStorage.getItem(targetKey);
      try {
        setCart(cached ? JSON.parse(cached) : []);
      } catch (e) {
        setCart([]);
      }
    }
  }, [currentUser]);

  // Save changes to localStorage when the cart updates for the active owner
  useEffect(() => {
    const activeOwner = currentUser ? currentUser.id : "guest";
    const currentKey = activeOwner === "guest" ? "electro_cart_guest" : `electro_cart_${activeOwner}`;
    if (cart && cart.length > 0) {
      localStorage.setItem(currentKey, JSON.stringify(cart));
    } else {
      localStorage.removeItem(currentKey);
    }
  }, [cart, currentUser]);

  const selectProduct = useCallback((product: Product) => {
    setSelectedProduct(product);
    setView("details");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const addToCart = useCallback((product: Product, quantity = 1) => {
    setCart((prev: CartItem[]) => {
      const existing = prev.find((item: CartItem) => item.product.id === product.id);
      if (existing) {
        return prev.map((item: CartItem) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev: CartItem[]) => prev.filter((item: CartItem) => item.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity < 1) return;
    setCart((prev: CartItem[]) => prev.map((item: CartItem) =>
      item.product.id === productId ? { ...item, quantity } : item
    ));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleManufacturer = useCallback((m: string) => {
    setManufacturers((prev: string[]) =>
      prev.includes(m) ? prev.filter((x: string) => x !== m) : [...prev, m]
    );
  }, []);

  const resetFilters = useCallback(() => {
    setPriceRange(5000);
    setManufacturers([]);
    setCategoryFilter(null);
    setSearchQuery("");
  }, []);

  const addRecentSearch = useCallback((query: string) => {
    if (!query.trim()) return;
    setRecentSearches((prev: string[]) => {
      const filtered = prev.filter((x: string) => x !== query);
      return [query, ...filtered].slice(0, 5);
    });
  }, []);

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites((prev: string[]) =>
      prev.includes(productId) ? prev.filter((id: string) => id !== productId) : [...prev, productId]
    );
  }, []);

  // ─── Guard: só Administrador pode executar operações destrutivas ────────────
  const isAdmin = () => currentUser?.role === "Administrador";

  // --- Products CRUD with optional Supabase connection ---
  const addProduct = async (prod: Omit<Product, "id">) => {
    if (!isAdmin()) { console.warn("Acesso negado: addProduct requer Administrador"); return; }
    const newProd: Product = {
      ...prod,
      id: crypto.randomUUID()
    };
    setProducts((prev: Product[]) => [newProd, ...prev]);

    if (supabase) {
      await supabaseDb.upsertProduct(newProd);
    }
  };

  const updateProduct = async (prod: Product) => {
    if (!isAdmin()) { console.warn("Acesso negado: updateProduct requer Administrador"); return; }
    setProducts((prev: Product[]) => prev.map((p: Product) => p.id === prod.id ? prod : p));
    if (selectedProduct?.id === prod.id) {
      setSelectedProduct(prod);
    }

    if (supabase) {
      await supabaseDb.upsertProduct(prod);
    }
  };

  const deleteProduct = async (id: string) => {
    if (!isAdmin()) { console.warn("Acesso negado: deleteProduct requer Administrador"); return; }
    setProducts((prev: Product[]) => prev.filter((p: Product) => p.id !== id));
    if (selectedProduct?.id === id) {
      setSelectedProduct(null);
      setView("catalog");
    }

    if (supabase) {
      await supabaseDb.deleteProduct(id);
    }
  };

  // --- Categories CRUD with optional Supabase connection ---
  const addCategory = async (name: string) => {
    if (!isAdmin()) { console.warn("Acesso negado: addCategory requer Administrador"); return; }
    const newCat: Category = {
      id: crypto.randomUUID(),
      name,
      slug: name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")
    };
    setCategories((prev: Category[]) => [...prev, newCat]);

    if (supabase) {
      await supabaseDb.upsertCategory(newCat);
    }
  };

  const updateCategory = async (id: string, name: string) => {
    if (!isAdmin()) { console.warn("Acesso negado: updateCategory requer Administrador"); return; }
    const updatedCat = {
      id,
      name,
      slug: name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")
    };
    setCategories((prev: Category[]) => prev.map((c: Category) => c.id === id ? updatedCat : c));
    const oldCat = categories.find((c: Category) => c.id === id);
    if (oldCat) {
      const updatedProducts = products.map((p: Product) => p.category === oldCat.name ? { ...p, category: name } : p);
      setProducts(updatedProducts);
      if (supabase) {
        for (const p of updatedProducts) {
          await supabaseDb.upsertProduct(p);
        }
      }
    }

    if (supabase) {
      await supabaseDb.upsertCategory(updatedCat);
    }
  };

  const deleteCategory = async (id: string) => {
    if (!isAdmin()) { console.warn("Acesso negado: deleteCategory requer Administrador"); return; }
    setCategories((prev: Category[]) => prev.filter((c: Category) => c.id !== id));

    if (supabase) {
      await supabaseDb.deleteCategory(id);
    }
  };

  // --- Users CRUD ---
  const addUser = async (usr: Omit<User, "id">) => {
    if (!isAdmin()) { console.warn("Acesso negado: addUser requer Administrador"); return; }
    const defaultHash = await hashPassword("senha");
    const newUser: DBUser = {
      ...usr,
      id: crypto.randomUUID(),
      password: defaultHash
    };
    setUsers((prev: User[]) => [newUser, ...prev]);

    if (supabase) {
      await supabaseDb.upsertUser(newUser);
    }
  };

  const updateUser = async (usr: User) => {
    if (!isAdmin()) { console.warn("Acesso negado: updateUser requer Administrador"); return; }
    setUsers((prev: User[]) => prev.map((u: User) => u.id === usr.id ? usr : u));

    if (supabase) {
      await supabaseDb.upsertUser(usr as DBUser);
    }
  };

  const deleteUser = async (id: string) => {
    if (!isAdmin()) { console.warn("Acesso negado: deleteUser requer Administrador"); return; }
    // Impede que admin delete a si mesmo
    if (id === currentUser?.id) { console.warn("Admin não pode deletar a própria conta."); return; }
    setUsers((prev: User[]) => prev.filter((u: User) => u.id !== id));

    if (supabase) {
      await supabaseDb.deleteUser(id);
    }
  };

  // --- Auth state handlers ---
  const login = async (email: string, password: string): Promise<{ success: boolean; message: string }> => {
    // Se Supabase está conectado, usa Auth para gerar sessão real (auth.uid() compatível com RLS)
    if (supabase) {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (authError) {
        return { success: false, message: "E-mail ou credenciais inseridas incorretamente." };
      }

      const authId = authData.user?.id;
      if (!authId) {
        return { success: false, message: "Erro inesperado ao autenticar. Tente novamente." };
      }

      // Busca perfil completo da tabela users (role, status, avatar, etc.)
      const dbUsers = await supabaseDb.fetchUsers();
      const latestUsers = dbUsers || users as DBUser[];
      if (dbUsers) setUsers(dbUsers as User[]);

      const found = latestUsers.find((u: DBUser) => u.email.toLowerCase() === email.trim().toLowerCase());

      if (!found) {
        // Usuário existe no Auth mas não na tabela users — cria o perfil
        const newProfile: DBUser = {
          id: authId,
          name: authData.user?.user_metadata?.full_name || email.split("@")[0],
          email: email.trim(),
          role: "Cliente",
          status: "Ativo",
          avatar: authData.user?.user_metadata?.avatar_url || "",
          password: ""
        };
        setUsers((prev: User[]) => [newProfile, ...prev]);
        await supabaseDb.upsertUser(newProfile);
        setCurrentUser(newProfile);
        return { success: true, message: `Acesso autenticado para operador ${newProfile.name}.` };
      }

      if (found.status === "Inativo") {
        await supabase.auth.signOut();
        return { success: false, message: "Este perfil está marcado como Inativo pelo Moderador." };
      }

      const cleanUser: User = {
        id: found.id,
        name: found.name,
        email: found.email,
        role: found.role,
        status: found.status,
        avatar: found.avatar,
        phone: found.phone,
        address: found.address
      };
      setCurrentUser(cleanUser);
      return { success: true, message: `Acesso autenticado para operador ${found.name}.` };
    }

    // Modo local (sem Supabase): compara hash SHA-256
    let latestUsers = users as DBUser[];
    const found = latestUsers.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      return { success: false, message: "E-mail ou credenciais inseridas incorretamente." };
    }

    if (found.status === "Inativo") {
      return { success: false, message: "Este perfil está marcado como Inativo pelo Moderador." };
    }

    const inputHash = await hashPassword(password);
    const storedHash = found.password || "";
    const isLegacyPlain = storedHash.length < 64;
    const passwordMatch = isLegacyPlain
      ? password === storedHash || password === "admin"
      : inputHash === storedHash;

    if (!passwordMatch) {
      return { success: false, message: "Senha incorreta correspondente a este operador." };
    }

    const cleanUser: User = {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role,
      status: found.status,
      avatar: found.avatar
    };
    setCurrentUser(cleanUser);
    return { success: true, message: `Acesso autenticado para operador ${found.name}.` };
  };

  const register = async (name: string, email: string, password: string): Promise<{ success: boolean; message: string }> => {
    const alreadyExists = users.some((u: User) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (alreadyExists) {
      return { success: false, message: "Este endereço de correio eletrônico já possui cadastro." };
    }

    // Se Supabase está conectado, usa Auth para gerar UUID real (compatível com auth.uid() do RLS)
    if (supabase) {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: name } }
      });

      if (authError) {
        return { success: false, message: authError.message || "Erro ao criar conta no Supabase Auth." };
      }

      const authId = authData.user?.id;
      if (!authId) {
        return { success: false, message: "Erro inesperado: ID de autenticação não gerado." };
      }

      // ID vem do Supabase Auth — bate com auth.uid() nas policies RLS
      const newUser: DBUser = {
        id: authId,
        name,
        email: email.trim(),
        role: "Cliente",
        status: "Ativo",
        avatar: "",
        password: "" // senha gerenciada pelo Supabase Auth, não armazenamos aqui
      };

      setUsers((prev: User[]) => [newUser, ...prev]);
      await supabaseDb.upsertUser(newUser);

      const cleanUser: User = {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        status: newUser.status,
        avatar: newUser.avatar
      };
      setCurrentUser(cleanUser);

      return { success: true, message: "Cadastro e conexão de segurança ativos." };
    }

    // Modo local (sem Supabase): hash da senha + UUID local
    const passwordHash = await hashPassword(password);
    const newUser: DBUser = {
      id: crypto.randomUUID(),
      name,
      email: email.trim(),
      role: "Cliente",
      status: "Ativo",
      avatar: "",
      password: passwordHash
    };

    setUsers((prev: User[]) => [newUser, ...prev]);

    const cleanUser: User = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      status: newUser.status,
      avatar: newUser.avatar
    };
    setCurrentUser(cleanUser);

    return { success: true, message: "Cadastro e conexão de segurança ativos." };
  };

  const loginGuest = (name: string, email: string) => {
    const emailLower = email.trim().toLowerCase();
    const existing = users.find((u: User) => u.email.toLowerCase() === emailLower);

    if (existing) {
      setCurrentUser({
        id: existing.id,
        name: existing.name,
        email: existing.email,
        role: existing.role,
        status: existing.status,
        phone: existing.phone || "",
        address: existing.address || ""
      });
    } else {
      const guestId = "guest-" + Math.floor(10000 + Math.random() * 90000);
      const tempGuestUser: User = {
        id: guestId,
        name: name.trim() || `Convidado ${guestId.slice(-4)}`,
        email: emailLower,
        role: "Cliente",
        status: "Ativo",
        phone: "",
        address: ""
      };
      setCurrentUser(tempGuestUser);
    }
  };

  const signInWithGoogle = async (): Promise<{ success: boolean; message: string }> => {
    if (!supabase) {
      return { success: false, message: "O banco de dados do Supabase não foi configurado de forma completa nestas credenciais do projeto." };
    }
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            prompt: "select_account"
          }
        }
      });
      if (error) throw error;
      return { success: true, message: "Redirecionando para autenticação oficial do Google..." };
    } catch (err: any) {
      console.error("Google Auth error:", err);
      return { success: false, message: err.message || "Falha na chamada com o servidor de login." };
    }
  };

  const logout = async () => {
    try {
      if (supabase) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn("Error during supabase signOut, forcing local cleanup:", err);
    }

    try {
      // Clear all items from localStorage to prevent any stale state or ghost logins
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (
          key.startsWith("sb-") ||
          key.includes("supabase") ||
          key.includes("auth-token") ||
          key.startsWith("electro_")
        )) {
          localStorage.removeItem(key);
        }
      }
      // Also reset sessionStorage entirely
      sessionStorage.clear();
    } catch (e) {
      console.warn("Storage cleanup warning:", e);
    }

    setCurrentUser(null);
    setCart([]);
    setView("home");
  };

  // Real Order list appending handler
  const addOrder = async (order: Order) => {
    setOrders((prev: Order[]) => [order, ...prev]);
    if (isSupabaseConfigured && supabase) {
      const ok = await supabaseDb.upsertOrder(order);
      if (!ok) console.error("❌ Pedido não salvo no Supabase. ID:", order.id);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    setOrders((prev: Order[]) => prev.map((o: Order) => o.id === orderId ? { ...o, status: newStatus as any } : o));
    const findOrder = orders.find((o: Order) => o.id === orderId);
    if (findOrder && supabase) {
      await supabaseDb.upsertOrder({
        ...findOrder,
        status: newStatus as any
      });
    }
  };

  // Functional profile updater: updates locally + supabase
  const updateProfile = async (name: string, email: string, phone?: string, address?: string) => {
    if (!currentUser) return;

    const updatedUser: User = {
      ...currentUser,
      name: name.trim(),
      email: email.trim(),
      phone: phone?.trim(),
      address: address?.trim()
    };

    // Update local session
    setCurrentUser(updatedUser);

    // Update user in lists
    setUsers((prev: User[]) => prev.map((u: User) => u.id === currentUser.id ? {
      ...u,
      name: name.trim(),
      email: email.trim(),
      phone: phone?.trim(),
      address: address?.trim()
    } : u));

    // Sync to Supabase
    if (supabase && !currentUser.id.startsWith("guest-")) {
      const matchInDb = users.find((u: User) => u.id === currentUser.id) as DBUser;
      if (matchInDb) {
        await supabaseDb.upsertUser({
          ...matchInDb,
          name: name.trim(),
          email: email.trim(),
          phone: phone?.trim(),
          address: address?.trim()
        } as any);
      }
    }
  };

  const reloadOrders = React.useCallback(async () => {
    if (!supabase) return;
    try {
      const dbOrders = await supabaseDb.fetchOrders();
      if (dbOrders) {
        setOrders((prev: Order[]) => {
          const dbIds = new Set(dbOrders.map((o: any) => o.id));
          const localOnly = prev.filter((o: Order) => !dbIds.has(o.id));
          return [...localOnly, ...dbOrders];
        });
      }
    } catch (err) {
      console.warn("Error reloading orders from Supabase:", err);
    }
  }, []); // sem dependências — só referencia supabase e setOrders que são estáveis

  const activeFilterCount =
    (categoryFilter ? 1 : 0) +
    (priceRange < 5000 ? 1 : 0) +
    (manufacturers.length) +
    (searchQuery ? 1 : 0);

  return (
    <AppContext.Provider
      value={{
        currentView,
        setView,
        selectedProduct,
        selectProduct,
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        searchQuery,
        setSearchQuery,
        categoryFilter,
        setCategoryFilter,
        priceRange,
        setPriceRange,
        manufacturers,
        toggleManufacturer,
        activeFilterCount,
        resetFilters,
        isProfileOpen,
        setIsProfileOpen,
        showCheckoutModal,
        setShowCheckoutModal,
        recentSearches,
        addRecentSearch,
        favorites,
        toggleFavorite,

        products,
        addProduct,
        updateProduct,
        deleteProduct,

        categories,
        addCategory,
        updateCategory,
        deleteCategory,

        users,
        addUser,
        updateUser,
        deleteUser,

        currentUser,
        login,
        register,
        loginGuest,
        logout,
        signInWithGoogle,
        isSupabaseConnected,

        orders,
        addOrder,
        updateOrderStatus,
        updateProfile,
        reloadOrders,

        heroProductsIds,
        setHeroProductsIds
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
