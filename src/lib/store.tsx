import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { seedProducts, type Product } from "../data/products";
import { prepareImage } from "./image";
import { supabase } from "./supabase";

export type CartLine = { productId: string; qty: number };

export type Customer = {
  name: string;
  email: string;
  phone: string;
  address: string;
};

export type OrderItem = {
  productId: string;
  name: string;
  price: number;
  qty: number;
  image: string;
};

export type Order = {
  id: string;
  createdAt: string;
  items: OrderItem[];
  total: number;
  customer: Customer;
  status: string;
};

export type Profile = {
  name: string;
  email: string;
  phone: string;
  joinedAt: string;
};

export type OrderResult = { order?: Order; error?: string };

type AccountValue = {
  ready: boolean;
  signedIn: boolean;
  profile: Profile | null;
  orders: Order[];
  ordersReady: boolean;
  signUp: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<string | null>;
  signIn: (input: {
    email: string;
    password: string;
  }) => Promise<string | null>;
  updateProfile: (patch: {
    name?: string;
    phone?: string;
  }) => Promise<string | null>;
  signOut: () => Promise<void>;
};

type AdminValue = {
  ready: boolean;
  signedIn: boolean;
  email: string | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  orders: Order[];
  ordersReady: boolean;
  refreshOrders: () => Promise<void>;
};

const KEYS = {
  cart: "even.cart.v1",
  guestOrders: "even.guest.orders.v1",
};

const PRODUCT_COLUMNS =
  "id, name, price, category, image, description, material, dimensions, stock, visible, featured, created_at";
const ORDER_COLUMNS = "id, created_at, items, total, customer, status";

type ProductRow = {
  id: string;
  name: string;
  price: number | string;
  category: string;
  image: string;
  description: string;
  material: string;
  dimensions: string;
  stock: number;
  visible: boolean;
  featured: boolean;
  created_at: string;
};

type OrderRow = {
  id: string;
  created_at: string;
  items: OrderItem[];
  total: number | string;
  customer: Customer;
  status: string;
};

function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    name: row.name,
    price: Number(row.price),
    category: row.category,
    image: row.image,
    description: row.description,
    material: row.material,
    dimensions: row.dimensions,
    stock: row.stock,
    visible: row.visible,
    featured: row.featured,
  };
}

function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    createdAt: row.created_at,
    items: row.items,
    total: Number(row.total),
    customer: row.customer,
    status: row.status,
  };
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage may be unavailable — the app still works for this session */
  }
}

function mergeCarts(first: CartLine[], second: CartLine[]): CartLine[] {
  const map = new Map<string, number>();
  for (const line of [...second, ...first]) {
    map.set(line.productId, (map.get(line.productId) ?? 0) + line.qty);
  }
  return Array.from(map, ([productId, qty]) => ({ productId, qty }));
}

function orderError(message: string) {
  const code = message.split(":")[0];
  switch (code) {
    case "out_of_stock":
      return "אחד הפריטים אזל מהמלאי בינתיים. עדכנו את הכמות ונסו שוב.";
    case "unknown_product":
      return "אחד הפריטים כבר לא קיים בקטלוג. הסירו אותו מהסל.";
    case "not_available":
      return "אחד הפריטים הוסר מהחנות. הסירו אותו מהסל.";
    case "empty_cart":
      return "הסל ריק.";
    case "invalid_customer":
      return "חסרים פרטי משלוח.";
    default:
      return "לא הצלחנו לקלוט את ההזמנה. בדקו את החיבור ונסו שוב.";
  }
}

function authError(message: string) {
  const text = message.toLowerCase();
  if (text.includes("invalid login") || text.includes("invalid credentials")) {
    return "האימייל או הסיסמה לא נכונים";
  }
  if (text.includes("already registered") || text.includes("already been registered")) {
    return "כבר יש חשבון עם האימייל הזה — נסו להתחבר";
  }
  if (text.includes("password should be") || text.includes("password is too short")) {
    return "הסיסמה קצרה מדי — לפחות 6 תווים";
  }
  if (text.includes("email not confirmed")) {
    return "האימייל עוד לא אושר. בדקו את תיבת הדואר ולחצו על הקישור.";
  }
  if (text.includes("rate limit") || text.includes("too many")) {
    return "יותר מדי ניסיונות. נסו שוב בעוד רגע.";
  }
  if (text.includes("invalid format") || text.includes("email")) {
    return "כתובת האימייל לא נראית תקינה.";
  }
  return "לא הצלחנו להשלים את הפעולה. נסו שוב.";
}

type StoreValue = {
  products: Product[];
  productsReady: boolean;
  addProduct: (input: Omit<Product, "id">) => Promise<boolean>;
  updateProduct: (id: string, patch: Partial<Product>) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;
  cart: CartLine[];
  cartCount: number;
  subtotal: number;
  addToCart: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  account: AccountValue;
  uploadProductImage: (file: File) => Promise<{ url?: string; error?: string }>;
  placeOrder: (customer: Customer) => Promise<OrderResult>;
  admin: AdminValue;
  toast: string | null;
  notify: (message: string) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  // First paint uses the baked-in catalogue; the fetch below replaces it.
  const [products, setProducts] = useState<Product[]>(seedProducts);
  const [productsReady, setProductsReady] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersReady, setOrdersReady] = useState(false);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminOrdersReady, setAdminOrdersReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimer = useRef<number | undefined>(undefined);
  const cartTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const loadProducts = useCallback(async () => {
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_COLUMNS)
      .order("created_at", { ascending: false });
    if (error) return;
    setProducts((data as ProductRow[]).map(toProduct));
    setProductsReady(true);
  }, []);

  const refreshOrders = useCallback(async () => {
    const { data, error } = await supabase
      .from("orders")
      .select(ORDER_COLUMNS)
      .order("created_at", { ascending: false });
    if (error) return;
    setAdminOrders((data as OrderRow[]).map(toOrder));
    setAdminOrdersReady(true);
  }, []);

  const loadAccount = useCallback(
    async (user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      // A guest cart that waited in this browser joins the account.
      const guestCart = read(KEYS.cart, []);

      const [cartRow, profileRow] = await Promise.all([
        supabase.from("carts").select("items").eq("user_id", user.id).maybeSingle(),
        supabase
          .from("customers")
          .select("name, email, phone, joined_at")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      if (profileRow.data) {
        setProfile({
          name: profileRow.data.name,
          email: profileRow.data.email,
          phone: profileRow.data.phone,
          joinedAt: profileRow.data.joined_at,
        });
      } else {
        const fallbackName = String(
          user.user_metadata?.name ?? user.email?.split("@")[0] ?? "אורח",
        );
        const email = user.email ?? "";
        await supabase
          .from("customers")
          .upsert({ user_id: user.id, name: fallbackName, email, phone: "" });
        setProfile({
          name: fallbackName,
          email,
          phone: "",
          joinedAt: new Date().toISOString(),
        });
      }

      const remote = (cartRow.data?.items ?? []) as CartLine[];
      setCart(mergeCarts(guestCart, remote));
      setCartReady(true);
      try {
        window.localStorage.removeItem(KEYS.cart);
      } catch {
        /* ignore */
      }

      const { data: orderRows, error: ordersError } = await supabase
        .from("orders")
        .select(ORDER_COLUMNS)
        .order("created_at", { ascending: false });

      setOrders(ordersError ? [] : (orderRows as OrderRow[]).map(toOrder));
      setOrdersReady(true);
    },
    [],
  );

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    let alive = true;

    const bootstrap = async (sessionUserIdValue: string | null, user?: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
    }) => {
      if (!alive) return;

      setSessionUserId(sessionUserIdValue);
      setAdminEmail(user?.email ?? null);
      setAuthReady(true);

      if (!user) {
        setIsAdmin(false);
        setProfile(null);
        setOrders(read(KEYS.guestOrders, []));
        setOrdersReady(true);
        setCart(read(KEYS.cart, []));
        setCartReady(true);
        setAdminOrders([]);
        setAdminOrdersReady(false);
        return;
      }

      const { data: adminRow } = await supabase
        .from("admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (!alive) return;
      setIsAdmin(Boolean(adminRow));

      await loadAccount(user);
    };

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === "INITIAL_SESSION") return;
        void bootstrap(session?.user.id ?? null, session?.user);
      },
    );

    void supabase.auth.getSession().then(({ data }) => {
      void bootstrap(data.session?.user.id ?? null, data.session?.user);
    });

    return () => {
      alive = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadAccount]);

  useEffect(() => {
    if (!isAdmin) {
      setAdminOrders([]);
      setAdminOrdersReady(false);
      return;
    }
    void refreshOrders();
  }, [isAdmin, refreshOrders]);

  // Guests keep the cart in this browser; signed-in customers keep it in Postgres.
  useEffect(() => {
    if (!cartReady) return;

    if (!sessionUserId) {
      write(KEYS.cart, cart);
      return;
    }

    window.clearTimeout(cartTimer.current);
    cartTimer.current = window.setTimeout(() => {
      void supabase.from("carts").upsert({
        user_id: sessionUserId,
        items: cart,
        updated_at: new Date().toISOString(),
      });
    }, 300);

    return () => window.clearTimeout(cartTimer.current);
  }, [cart, cartReady, sessionUserId]);

  useEffect(() => {
    if (sessionUserId || !ordersReady) return;
    write(KEYS.guestOrders, orders);
  }, [orders, ordersReady, sessionUserId]);

  const addProduct = useCallback(
    async (input: Omit<Product, "id">) => {
      const { data, error } = await supabase
        .from("products")
        .insert({ ...input, id: `p-${Date.now().toString(36)}` })
        .select(PRODUCT_COLUMNS)
        .single();

      if (error || !data) {
        notify("לא הצלחנו לשמור את המוצר. נסו שוב.");
        return false;
      }

      setProducts((current) => [toProduct(data as ProductRow), ...current]);
      return true;
    },
    [notify],
  );

  const updateProduct = useCallback(
    async (id: string, patch: Partial<Product>) => {
      const changes: Record<string, unknown> = { ...patch };
      delete changes.id;

      const { data, error } = await supabase
        .from("products")
        .update(changes)
        .eq("id", id)
        .select(PRODUCT_COLUMNS)
        .single();

      if (error || !data) {
        notify("העדכון לא נשמר. נסו שוב.");
        return false;
      }

      const product = toProduct(data as ProductRow);
      setProducts((current) =>
        current.map((item) => (item.id === id ? product : item)),
      );
      return true;
    },
    [notify],
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) {
        notify("המוצר לא נמחק. נסו שוב.");
        return false;
      }
      setProducts((current) => current.filter((item) => item.id !== id));
      setCart((current) => current.filter((line) => line.productId !== id));
      return true;
    },
    [notify],
  );

  const addToCart = useCallback(
    (productId: string, qty = 1) => {
      const product = products.find((item) => item.id === productId);
      if (!product || product.stock <= 0) return;
      setCart((current) => {
        const existing = current.find((line) => line.productId === productId);
        if (!existing) return [...current, { productId, qty }];
        return current.map((line) =>
          line.productId === productId
            ? {
                ...line,
                qty: Math.min(product.stock, line.qty + qty),
              }
            : line,
        );
      });
      notify(`${product.name} נוסף לסל`);
    },
    [products, notify],
  );

  const setQty = useCallback((productId: string, qty: number) => {
    setCart((current) =>
      qty <= 0
        ? current.filter((line) => line.productId !== productId)
        : current.map((line) =>
            line.productId === productId ? { ...line, qty } : line,
          ),
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((current) => current.filter((line) => line.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const signUp = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const email = input.email.trim();
      const name = input.name.trim();

      // Existing accounts go straight in through this tab too.
      const attempt = await supabase.auth.signInWithPassword({
        email,
        password: input.password,
      });
      if (!attempt.error) return null;

      const created = await supabase.auth.signUp({
        email,
        password: input.password,
        options: { data: { name } },
      });
      if (created.error) return authError(created.error.message);

      // The database confirms new accounts on insert, so this sign-in is the
      // whole verification step — no email round trip.
      const session = await supabase.auth.signInWithPassword({
        email,
        password: input.password,
      });
      if (session.error) {
        return "כבר יש חשבון עם האימייל הזה. עברו ל'יש לי חשבון' ונסו שוב.";
      }

      if (session.data.user) {
        await supabase
          .from("customers")
          .upsert({ user_id: session.data.user.id, name, email });
      }

      return null;
    },
    [],
  );

  const signIn = useCallback(
    async (input: { email: string; password: string }) => {
      const { error } = await supabase.auth.signInWithPassword({
        email: input.email.trim(),
        password: input.password,
      });
      if (error) return authError(error.message);
      return null;
    },
    [],
  );

  const updateProfile = useCallback(
    async (patch: { name?: string; phone?: string }) => {
      if (!sessionUserId) return "צריך להתחבר קודם";

      const { error } = await supabase
        .from("customers")
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq("user_id", sessionUserId);

      if (error) return "העדכון לא נשמר. נסו שוב.";

      setProfile((current) => (current ? { ...current, ...patch } : current));
      return null;
    },
    [sessionUserId],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const uploadProductImage = useCallback(
    async (file: File) => {
      if (!isAdmin) return { error: "רק חשבון המנהל יכול להעלות תמונות" };

      try {
        const blob = await prepareImage(file);
        const path = `products/${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 6)}.jpg`;

        const { error } = await supabase.storage
          .from("product-images")
          .upload(path, blob, {
            contentType: "image/jpeg",
            cacheControl: "31536000",
          });

        if (error) return { error: "ההעלאה נכשלה. נסו שוב." };

        const { data } = supabase.storage
          .from("product-images")
          .getPublicUrl(path);

        return { url: data.publicUrl };
      } catch (error) {
        return {
          error:
            error instanceof Error ? error.message : "ההעלאה נכשלה. נסו שוב.",
        };
      }
    },
    [isAdmin],
  );

  const adminSignIn = useCallback(
    async (email: string, password: string) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) return authError(error?.message ?? "");

      const { data: adminRow } = await supabase
        .from("admins")
        .select("user_id")
        .eq("user_id", data.user.id)
        .maybeSingle();

      if (!adminRow) {
        await supabase.auth.signOut();
        return "החשבון הזה אינו מורשה לניהול החנות";
      }

      setIsAdmin(true);
      return null;
    },
    [],
  );

  const adminSignOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((total, line) => total + line.qty, 0),
    [cart],
  );

  const subtotal = useMemo(
    () =>
      cart.reduce((total, line) => {
        const product = products.find((item) => item.id === line.productId);
        return total + (product ? product.price * line.qty : 0);
      }, 0),
    [cart, products],
  );

  const placeOrder = useCallback(
    async (customer: Customer): Promise<OrderResult> => {
      const items = cart.map((line) => ({
        productId: line.productId,
        qty: line.qty,
      }));

      if (items.length === 0) return { error: "הסל ריק." };

      // The server reads the customer from the session token, never from here.
      const { data, error } = await supabase.rpc("place_order", {
        p_customer: customer,
        p_items: items,
      });

      if (error || !data) {
        return { error: orderError(error?.message ?? "") };
      }

      const order = data as Order;

      setOrders((current) => [order, ...current]);
      setCart([]);
      void loadProducts();
      if (isAdmin) void refreshOrders();

      return { order };
    },
    [cart, isAdmin, loadProducts, refreshOrders],
  );

  const account = useMemo<AccountValue>(
    () => ({
      ready: authReady && cartReady,
      signedIn: Boolean(sessionUserId),
      profile,
      orders,
      ordersReady,
      signUp,
      signIn,
      updateProfile,
      signOut,
    }),
    [
      authReady,
      cartReady,
      sessionUserId,
      profile,
      orders,
      ordersReady,
      signUp,
      signIn,
      updateProfile,
      signOut,
    ],
  );

  const admin = useMemo<AdminValue>(
    () => ({
      ready: authReady,
      signedIn: isAdmin,
      email: adminEmail,
      signIn: adminSignIn,
      signOut: adminSignOut,
      orders: adminOrders,
      ordersReady: adminOrdersReady,
      refreshOrders,
    }),
    [
      authReady,
      isAdmin,
      adminEmail,
      adminSignIn,
      adminSignOut,
      adminOrders,
      adminOrdersReady,
      refreshOrders,
    ],
  );

  const value = useMemo<StoreValue>(
    () => ({
      products,
      productsReady,
      addProduct,
      updateProduct,
      deleteProduct,
      cart,
      cartCount,
      subtotal,
      addToCart,
      setQty,
      removeFromCart,
      clearCart,
      account,
      uploadProductImage,
      placeOrder,
      admin,
      toast,
      notify,
    }),
    [
      products,
      productsReady,
      addProduct,
      updateProduct,
      deleteProduct,
      cart,
      cartCount,
      subtotal,
      addToCart,
      setQty,
      removeFromCart,
      clearCart,
      account,
      uploadProductImage,
      placeOrder,
      admin,
      toast,
      notify,
    ],
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}
