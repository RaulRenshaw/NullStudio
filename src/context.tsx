import React, { createContext, useContext, useState, useEffect } from "react";
import { ViewType, Product, CartItem, User, Category, Order } from "./types";
import { PRODUCTS } from "./data";
import { isSupabaseConfigured, supabase, supabaseDb, DBUser } from "./lib/supabase";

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
  addProduct: (product: Omit<Product, "id">) => Promise<boolean>;
  updateProduct: (product: Product) => Promise<boolean>;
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
  logout: () => Promise<void>;
  signInWithGoogle: () => Promise<{ success: boolean; message: string }>;
  isSupabaseConnected: boolean;

  // Real Order tracking & Profile Updates
  orders: Order[];
  addOrder: (order: Order) => Promise<void>;
  updateOrderStatus: (orderId: string, newStatus: string) => void;
  updateProfile: (name: string, email: string, phone?: string, address?: string) => Promise<void>;

  // Hero Carousel Selection
  heroProductsIds: string[];
  setHeroProductsIds: (ids: string[]) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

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
  const [cart, setCart] = useState<CartItem[]>([]);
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
    if (cached) return JSON.parse(cached);
    
    // Seed initial past order for review
    return [
      {
        id: "PED-88402",
        date: "2026-05-20",
        items: [
          {
            id: "zenith-zero-anc",
            name: "Zenith Zero ANC Headset",
            quantity: 1,
            price: 349.99,
            image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=300&auto=format&fit=crop"
          }
        ],
        subtotal: 349.99,
        grandTotal: 378.86,
        status: "Despachado",
        userId: "1",
        userEmail: "raulrenshaw@gmail.com"
      }
    ];
  });

  // --- Realtime Supabase Data Synchronization & Lazy Seeding ---
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const pullDataFromSupabase = async () => {
      try {
        const dbCategories = await supabaseDb.fetchCategories();
        if (dbCategories && dbCategories.length > 0) {
          setCategories(dbCategories);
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
        if (dbUsers && dbUsers.length > 0) {
          setUsers(dbUsers);
        } else {
          for (const u of users) {
            await supabaseDb.upsertUser(u as DBUser);
          }
        }

        const dbOrders = await supabaseDb.fetchOrders();
        if (dbOrders && dbOrders.length > 0) {
          // Merge: mantém pedidos locais que ainda não chegaram ao banco
          setOrders(prev => {
            const dbIds = new Set(dbOrders.map((o: any) => o.id));
            const localOnly = prev.filter(o => !dbIds.has(o.id));
            return [...localOnly, ...dbOrders];
          });
        }

        setIsSupabaseConnected(true);
      } catch (err) {
        console.warn("Supabase connection check fail - keeping local sandbox:", err);
        setIsSupabaseConnected(false);
      }
    };

    pullDataFromSupabase();
  }, []);

  // --- Supabase Auth State Listener (Google OAuth redirect handling) ---
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    // Restore existing session on mount (e.g. user refreshes page after Google login)
    const restoreSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user && !currentUser) {
        const authUser = session.user;
        const isGoogle =
          authUser.app_metadata?.provider === "google" ||
          (authUser.identities ?? []).some((i: any) => i.provider === "google");
        if (!isGoogle) return;

        const googleName =
          authUser.user_metadata?.full_name ||
          authUser.user_metadata?.name ||
          authUser.email?.split("@")[0] ||
          "Usuário Google";
        const googleAvatar = authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture || "";
        const googleEmail = authUser.email ?? "";

        const dbUsers = await supabaseDb.fetchUsers();
        const existingUser = (dbUsers ?? []).find(
          (u) => u.email.toLowerCase() === googleEmail.toLowerCase()
        );

        setCurrentUser({
          id: existingUser?.id ?? authUser.id,
          name: existingUser?.name ?? googleName,
          email: googleEmail,
          role: existingUser?.role ?? "Cliente",
          status: existingUser?.status ?? "Ativo",
          avatar: existingUser?.avatar ?? googleAvatar,
          phone: (existingUser as any)?.phone,
          address: (existingUser as any)?.address,
        });
      }
    };

    restoreSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      // Ignore non-login events or when we already have a local user set
      if (!session?.user) {
        // SIGNED_OUT from Supabase Auth — clear local user too
        if (event === "SIGNED_OUT") {
          setCurrentUser(null);
        }
        return;
      }

      const authUser = session.user;

      // Only handle Google provider sign-ins (or initial session restore)
      const isGoogle = authUser.app_metadata?.provider === "google" ||
        (authUser.identities ?? []).some((i: any) => i.provider === "google");

      if (!isGoogle && event !== "SIGNED_IN") return;

      // Build name from Google metadata
      const googleName =
        authUser.user_metadata?.full_name ||
        authUser.user_metadata?.name ||
        authUser.email?.split("@")[0] ||
        "Usuário Google";

      const googleAvatar =
        authUser.user_metadata?.avatar_url ||
        authUser.user_metadata?.picture ||
        "";

      const googleEmail = authUser.email ?? "";

      // Check if user already exists in our users table
      let dbUsers = await supabaseDb.fetchUsers();
      let existingUser = (dbUsers ?? []).find(
        (u) => u.email.toLowerCase() === googleEmail.toLowerCase()
      );

      let userId: string;
      let userRole: string;
      let userStatus: string;

      if (existingUser) {
        // Update name/avatar if changed
        userId = existingUser.id;
        userRole = existingUser.role;
        userStatus = existingUser.status;

        if (
          existingUser.name !== googleName ||
          existingUser.avatar !== googleAvatar
        ) {
          const updated: DBUser = {
            ...existingUser,
            name: googleName,
            avatar: googleAvatar,
          };
          await supabaseDb.upsertUser(updated);
          setUsers((prev) =>
            prev.map((u) => (u.id === userId ? { ...u, name: googleName, avatar: googleAvatar } : u))
          );
        }
      } else {
        // New Google user — create record
        userId = authUser.id ?? "usr-google-" + Date.now();
        userRole = "Cliente";
        userStatus = "Ativo";

        const newUser: DBUser = {
          id: userId,
          name: googleName,
          email: googleEmail,
          role: userRole,
          status: userStatus,
          avatar: googleAvatar,
          password: "", // OAuth users have no password
        };

        setUsers((prev) => [newUser, ...prev]);
        await supabaseDb.upsertUser(newUser);
      }

      // Set as currentUser in app context
      const appUser: User = {
        id: userId,
        name: googleName,
        email: googleEmail,
        role: userRole,
        status: userStatus,
        avatar: googleAvatar,
        phone: existingUser ? (existingUser as any).phone : undefined,
        address: existingUser ? (existingUser as any).address : undefined,
      };

      setCurrentUser(appUser);

      // Redirect to home after successful OAuth login
      if (event === "SIGNED_IN") {
        setView("home");
      }
    });

    return () => {
      subscription.unsubscribe();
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

  // Ref tracking to swap and preserve cart state between users synchronously and avoid race condition overwrites
  const prevUserRef = React.useRef<User | null>(currentUser);

  useEffect(() => {
    // 1. Save previous user's cart state to their designated localStorage key
    const prevUser = prevUserRef.current;
    const prevKey = prevUser ? `electro_cart_${prevUser.id}` : "electro_cart_guest";
    localStorage.setItem(prevKey, JSON.stringify(cart));

    // 2. Load the newly active user's cart state
    const currentKey = currentUser ? `electro_cart_${currentUser.id}` : "electro_cart_guest";
    const cachedCart = localStorage.getItem(currentKey);
    if (cachedCart) {
      setCart(JSON.parse(cachedCart));
    } else {
      // If none cached for this user, seed default items if guest, otherwise start empty
      if (!currentUser) {
        const desktopCartItem = products.find(p => p.id === "apex-predator-x17");
        const headphonesCartItem = products.find(p => p.id === "zenith-zero-anc");
        const initialCart: CartItem[] = [];
        if (desktopCartItem) initialCart.push({ product: desktopCartItem, quantity: 1 });
        if (headphonesCartItem) initialCart.push({ product: headphonesCartItem, quantity: 1 });
        setCart(initialCart);
      } else {
        setCart([]);
      }
    }

    // 3. Keep ref in sync for next login/logout swap event
    prevUserRef.current = currentUser;
  }, [currentUser]);

  // Keep ongoing changes inside active user's database key
  useEffect(() => {
    const currentKey = currentUser ? `electro_cart_${currentUser.id}` : "electro_cart_guest";
    if (cart.length > 0) {
      localStorage.setItem(currentKey, JSON.stringify(cart));
    } else {
      localStorage.removeItem(currentKey);
    }
  }, [cart]);

  const selectProduct = (product: Product) => {
    setSelectedProduct(product);
    setView("details");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addToCart = (product: Product, quantity = 1) => {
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
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity < 1) return;
    setCart(prev => prev.map(item => 
      item.product.id === productId ? { ...item, quantity } : item
    ));
  };

  const clearCart = () => {
    setCart([]);
  };

  const toggleManufacturer = (m: string) => {
    setManufacturers(prev => 
      prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]
    );
  };

  const resetFilters = () => {
    setPriceRange(5000);
    setManufacturers([]);
    setCategoryFilter(null);
    setSearchQuery("");
  };

  const addRecentSearch = (query: string) => {
    if (!query.trim()) return;
    setRecentSearches(prev => {
      const filtered = prev.filter(x => x !== query);
      return [query, ...filtered].slice(0, 5);
    });
  };

  const toggleFavorite = (productId: string) => {
    setFavorites(prev => 
      prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
    );
  };

  // --- Products CRUD with optional Supabase connection ---
  const addProduct = async (prod: Omit<Product, "id">): Promise<boolean> => {
    const newProd: Product = {
      ...prod,
      id: "prod-" + Date.now().toString()
    };
    setProducts(prev => [newProd, ...prev]);

    if (isSupabaseConfigured) {
      const ok = await supabaseDb.upsertProduct(newProd);
      return ok;
    }
    return true;
  };

  const updateProduct = async (prod: Product): Promise<boolean> => {
    setProducts(prev => prev.map(p => p.id === prod.id ? prod : p));
    if (selectedProduct?.id === prod.id) {
      setSelectedProduct(prod);
    }

    if (isSupabaseConfigured) {
      const ok = await supabaseDb.upsertProduct(prod);
      return ok;
    }
    return true;
  };

  const deleteProduct = async (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    if (selectedProduct?.id === id) {
      setSelectedProduct(null);
      setView("catalog");
    }

    if (isSupabaseConfigured) {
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

    if (isSupabaseConfigured) {
      const ok = await supabaseDb.upsertCategory(newCat);
      if (!ok) {
        console.error("❌ Categoria não salva no Supabase:", newCat);
      }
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
      if (isSupabaseConfigured) {
        for (const p of updatedProducts) {
          await supabaseDb.upsertProduct(p);
        }
      }
    }

    if (isSupabaseConfigured) {
      await supabaseDb.upsertCategory(updatedCat);
    }
  };

  const deleteCategory = async (id: string) => {
    setCategories(prev => prev.filter(c => c.id !== id));

    if (isSupabaseConfigured) {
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

    if (isSupabaseConfigured) {
      await supabaseDb.upsertUser(newUser);
    }
  };

  const updateUser = async (usr: User) => {
    setUsers(prev => prev.map(u => u.id === usr.id ? usr : u));

    if (isSupabaseConfigured) {
      await supabaseDb.upsertUser(usr as DBUser);
    }
  };

  const deleteUser = async (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id));

    if (isSupabaseConfigured) {
      await supabaseDb.deleteUser(id);
    }
  };

  // --- Auth state handlers ---
  const login = async (email: string, password: string): Promise<{ success: boolean; message: string }> => {
    let latestUsers = users as DBUser[];
    if (isSupabaseConfigured) {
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

    if (isSupabaseConfigured) {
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

  const logout = async () => {
    setCurrentUser(null);
    setView("home");
    // Encerra sessão Supabase Auth (necessário para OAuth do Google)
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
  };

  const signInWithGoogle = async (): Promise<{ success: boolean; message: string }> => {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, message: "Supabase não configurado. Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para usar o login com Google." };
    }
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin
        }
      });
      if (error) throw error;
      // The page will redirect to Google — no further action needed here
      return { success: true, message: "Redirecionando para o Google..." };
    } catch (err: any) {
      return { success: false, message: err.message || "Erro ao iniciar login com Google." };
    }
  };

  // Real Order list appending handler
  const addOrder = async (order: Order) => {
    setOrders(prev => [order, ...prev]);
    if (isSupabaseConfigured) {
      const ok = await supabaseDb.upsertOrder(order);
      if (!ok) {
        console.error("❌ Pedido não salvo no Supabase:", order);
      }
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus as any } : o));
    if (isSupabaseConfigured) {
      await supabaseDb.updateOrderStatus(orderId, newStatus);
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
    if (isSupabaseConfigured) {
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
        logout,
        signInWithGoogle,
        isSupabaseConnected,

        orders,
        addOrder,
        updateOrderStatus,
        updateProfile,
        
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
