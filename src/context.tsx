import { ViewType, Product, CartItem, User, Category, Order } from "./types";
import { PRODUCTS } from "./data";
import { isSupabaseConfigured, supabase, supabaseDb, DBUser } from "./lib/supabase";
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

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
  showCheckoutModal: boolean;
  setShowCheckoutModal: (show: boolean) => void;
  isProfileOpen: boolean;
  setIsProfileOpen: (open: boolean) => void;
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
  } catch (e) {}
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

const mapCategoryToPortuguese = (cat: string) => {
  if (cat === "Computers" || cat === "Computadores") return "Computadores";
  if (cat === "Phones" || cat === "Celulares") return "Celulares";
  if (cat === "Audio" || cat === "Áudio") return "Áudio";
  if (cat === "Gaming") return "Gaming";
  return cat;
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(["Core", "Ultra", "RTX 4090"]);
  const [favorites, setFavorites] = useState<string[]>([]);

  // 1. Dynamic Products state
  const [products, setProducts] = useState<Product[]>(() => {
    const cached = localStorage.getItem("electro_products");
    if (cached) return JSON.parse(cached);
    return PRODUCTS.map(p => ({
      ...p,
      category: mapCategoryToPortuguese(p.category)
    }));
  });

  // 2. Dynamic Categories state
  const [categories, setCategories] = useState<Category[]>(() => {
    const cached = localStorage.getItem("electro_categories");
    if (cached) return JSON.parse(cached);
    return [
      { id: "1", name: "Computadores", slug: "computadores" },
      { id: "2", name: "Celulares", slug: "celulares" },
      { id: "3", name: "Áudio", slug: "audio" },
      { id: "4", name: "Gaming", slug: "gaming" }
    ];
  });

  // 3. Dynamic Users state (loads credentials locally too)
  const [users, setUsers] = useState<User[]>(() => {
    const cached = localStorage.getItem("electro_users");
    if (cached) return JSON.parse(cached);
    return [
      { id: "1", name: "Raul Renshaw", email: "raulrenshaw@gmail.com", role: "Administrador", status: "Ativo", avatar: "", password: "admin" } as any,
      { id: "2", name: "Ana Silva", email: "ana.silva@example.com", role: "Cliente", status: "Ativo", avatar: "", password: "senha" } as any,
      { id: "3", name: "Lucas Souza", email: "lucas.souza@example.com", role: "Moderador", status: "Ativo", avatar: "", password: "senha" } as any
    ];
  });

  // 4. Authentication Session State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const cached = localStorage.getItem("electro_current_user");
    return cached ? JSON.parse(cached) : null;
  });

  const [isSupabaseConnected, setIsSupabaseConnected] = useState(isSupabaseConfigured);

  // Hero carousel products
  const [heroProductsIds, setHeroProductsIds] = useState<string[]>(() => {
    const cached = localStorage.getItem("electro_hero_ids");
    if (cached) return JSON.parse(cached);
    return ["phantom-x1", "apex-predator-x17", "zenith-zero-anc"];
  });

  // 5. Dynamic Orders list
  const [orders, setOrders] = useState<Order[]>(() => {
    const cached = localStorage.getItem("electro_orders");
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (error) {
        console.error("Erro ao ler ordens do localStorage:", error);
        // Se o dado local estiver corrompido, limpa para evitar erros futuros
        localStorage.removeItem("electro_orders"); 
      }
    }
    
    // Inicia totalmente vazio, esperando o Supabase carregar
    return [];
  });

  const handleSupabaseAuthUser = async (sbUser: any, currentUsersList: User[]) => {
    const email = sbUser.email;
    if (!email) return;

    const name = sbUser.user_metadata?.full_name || sbUser.email.split("@")[0];
    const avatar = sbUser.user_metadata?.avatar_url || "";

    // Look for existing user
    let existing = currentUsersList.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!existing) {
      const newUser: DBUser = {
        id: sbUser.id || "usr-" + Date.now().toString(),
        name,
        email,
        role: "Cliente",
        status: "Ativo",
        avatar,
        password: ""
      };

      setUsers(prev => {
        if (prev.some(u => u.email.toLowerCase() === email.toLowerCase())) return prev;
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
          setCategories(dbCategories);
          latestCategories = dbCategories;
        } else {
          for (const cat of categories) {
            await supabaseDb.upsertCategory(cat);
          }
        }

        const dbProducts = await supabaseDb.fetchProducts();
        if (dbProducts && dbProducts.length > 0) {
          setProducts(dbProducts);
        } else {
          for (const prod of products) {
            await supabaseDb.upsertProduct(prod);
          }
        }

        const dbUsers = await supabaseDb.fetchUsers();
        let latestUsers = users;
        if (dbUsers && dbUsers.length > 0) {
          setUsers(dbUsers);
          latestUsers = dbUsers;
        } else {
          for (const u of users) {
            await supabaseDb.upsertUser(u as DBUser);
          }
        }

        // Sync orders
        const dbOrders = await supabaseDb.fetchOrders();
        if (dbOrders && dbOrders.length > 0) {
          setOrders(prev => {
            const dbIds = new Set(dbOrders.map((o: any) => o.id));
            const localOnly = prev.filter(o => !dbIds.has(o.id));
            return [...localOnly, ...dbOrders];
          });
        } else {
          for (const order of orders) {
            await supabaseDb.upsertOrder(order);
          }
        }

        setIsSupabaseConnected(true);

        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          await handleSupabaseAuthUser(session.user, latestUsers);
        }
      } catch (err) {
        console.warn("Supabase connection check fail - keeping local sandbox:", err);
        setIsSupabaseConnected(false);
      }
    };

    pullDataFromSupabase();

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
  }, []);

  // Save states to localStorage when they change for instant fallbacks
  useEffect(() => {
    localStorage.setItem("electro_products", JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem("electro_categories", JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem("electro_users", JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem("electro_orders", JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem("electro_hero_ids", JSON.stringify(heroProductsIds));
  }, [heroProductsIds]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("electro_current_user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("electro_current_user");
    }
  }, [currentUser]);

  // Re-fetch orders when currentUser changes to ensure 100% correct data sync per profile
  useEffect(() => {
    if (!supabase) return;
    const fetchOrdersForSession = async () => {
      try {
        const dbOrders = await supabaseDb.fetchOrders();
        if (dbOrders) {
          setOrders(prev => {
            const dbIds = new Set(dbOrders.map((o: any) => o.id));
            const localOnly = prev.filter(o => !dbIds.has(o.id));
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
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity < 1) return;
    setCart(prev => prev.map(item => 
      item.product.id === productId ? { ...item, quantity } : item
    ));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleManufacturer = useCallback((m: string) => {
    setManufacturers(prev => 
      prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]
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
    setRecentSearches(prev => {
      const filtered = prev.filter(x => x !== query);
      return [query, ...filtered].slice(0, 5);
    });
  }, []);

  const toggleFavorite = useCallback((productId: string) => {
    setFavorites(prev => 
      prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
    );
  }, []);

  // --- Products CRUD with optional Supabase connection ---
  const addProduct = async (prod: Omit<Product, "id">) => {
    const newProd: Product = {
      ...prod,
      id: "prod-" + Date.now().toString()
    };
    setProducts(prev => [newProd, ...prev]);

    if (supabase) {
      await supabaseDb.upsertProduct(newProd);
    }
  };

  const updateProduct = async (prod: Product) => {
    setProducts(prev => prev.map(p => p.id === prod.id ? prod : p));
    if (selectedProduct?.id === prod.id) {
      setSelectedProduct(prod);
    }

    if (supabase) {
      await supabaseDb.upsertProduct(prod);
    }
  };

  const deleteProduct = async (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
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
    const newCat: Category = {
      id: "cat-" + Date.now().toString(),
      name,
      slug: name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")
    };
    setCategories(prev => [...prev, newCat]);

    if (supabase) {
      await supabaseDb.upsertCategory(newCat);
    }
  };

  const updateCategory = async (id: string, name: string) => {
    const updatedCat = {
      id,
      name,
      slug: name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "-")
    };
    setCategories(prev => prev.map(c => c.id === id ? updatedCat : c));
    const oldCat = categories.find(c => c.id === id);
    if (oldCat) {
      const updatedProducts = products.map(p => p.category === oldCat.name ? { ...p, category: name } : p);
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
    setCategories(prev => prev.filter(c => c.id !== id));

    if (supabase) {
      await supabaseDb.deleteCategory(id);
    }
  };

  // --- Users CRUD ---
  const addUser = async (usr: Omit<User, "id">) => {
    const newUser: DBUser = {
      ...usr,
      id: "usr-" + Date.now().toString(),
      password: "senha"
    };
    setUsers(prev => [newUser, ...prev]);

    if (supabase) {
      await supabaseDb.upsertUser(newUser);
    }
  };

  const updateUser = async (usr: User) => {
    setUsers(prev => prev.map(u => u.id === usr.id ? usr : u));

    if (supabase) {
      await supabaseDb.upsertUser(usr as DBUser);
    }
  };

  const deleteUser = async (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id));

    if (supabase) {
      await supabaseDb.deleteUser(id);
    }
  };

  // --- Auth state handlers ---
  const login = async (email: string, password: string): Promise<{ success: boolean; message: string }> => {
    let latestUsers = users as DBUser[];
    if (supabase) {
      const dbUsers = await supabaseDb.fetchUsers();
      if (dbUsers) {
        setUsers(dbUsers);
        latestUsers = dbUsers;
      }
    }

    const found = latestUsers.find(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) {
      return { success: false, message: "E-mail ou credenciais inseridas incorretamente." };
    }

    if (found.status === "Inativo") {
      return { success: false, message: "Este perfil está marcado como Inativo pelo Moderador." };
    }

    const expectedPassword = found.password || "admin";
    if (password !== expectedPassword) {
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
    const alreadyExists = users.some(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (alreadyExists) {
      return { success: false, message: "Este endereço de correio eletrônico já possui cadastro." };
    }

    const newUser: DBUser = {
      id: "usr-" + Date.now().toString(),
      name,
      email: email.trim(),
      role: "Cliente",
      status: "Ativo",
      avatar: "",
      password
    };

    setUsers(prev => [newUser, ...prev]);

    if (supabase) {
      await supabaseDb.upsertUser(newUser);
    }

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
    const existing = users.find(u => u.email.toLowerCase() === emailLower);
    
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
    // 1. Limpar estado React imediatamente (evita race condition com onAuthStateChange)
    setCurrentUser(null);
    setCart([]);
    setView("home");

    try {
      // 2. Remover apenas chaves de autenticação — preservar pedidos, produtos e categorias
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i);
        if (key && (
          key.startsWith("sb-") ||
          key.includes("supabase") ||
          key.includes("auth-token") ||
          key === "electro_current_user"
        )) {
          localStorage.removeItem(key);
        }
      }
      sessionStorage.clear();
    } catch (e) {
      console.warn("Storage cleanup warning:", e);
    }

    // 3. signOut por último, sem bloquear — listener onAuthStateChange já tratou o estado
    if (supabase) {
      supabase.auth.signOut().catch(err =>
        console.warn("Error during supabase signOut:", err)
      );
    }
  };

  // Real Order list appending handler
  const addOrder = async (order: Order) => {
    // Persistir imediatamente no localStorage — não depender só do useEffect
    // Isso garante que o pedido sobreviva mesmo se o Supabase falhar
    try {
      const existing = JSON.parse(localStorage.getItem("electro_orders") || "[]");
      localStorage.setItem("electro_orders", JSON.stringify([order, ...existing]));
    } catch (e) {
      console.warn("Falha ao salvar pedido localmente:", e);
    }

    setOrders(prev => [order, ...prev]);

    if (isSupabaseConfigured && supabase) {
      const ok = await supabaseDb.upsertOrder(order);
      if (!ok) console.error("❌ Pedido não salvo no Supabase:", order);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus as any } : o));
    const findOrder = orders.find(o => o.id === orderId);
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
    setUsers(prev => prev.map(u => u.id === currentUser.id ? { 
      ...u, 
      name: name.trim(), 
      email: email.trim(),
      phone: phone?.trim(),
      address: address?.trim()
    } : u));
    
    // Sync to Supabase
    if (supabase && !currentUser.id.startsWith("guest-")) {
      const matchInDb = users.find(u => u.id === currentUser.id) as DBUser;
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

  const reloadOrders = useCallback(async () => {
  if (!supabase) return;
  try {
    const dbOrders = await supabaseDb.fetchOrders();
    if (dbOrders) {
      setOrders(prev => {
        const dbIds = new Set(dbOrders.map((o: any) => o.id));
        const localOnly = prev.filter(o => !dbIds.has(o.id));
        return [...localOnly, ...dbOrders];
      });
    }
  } catch (err) {
    console.warn("Error reloading orders from Supabase:", err);
  }
}, []); // Array de dependências vazio garante que a referência da função nunca mude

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
        showCheckoutModal,
        setShowCheckoutModal,
        isProfileOpen,
        setIsProfileOpen,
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
