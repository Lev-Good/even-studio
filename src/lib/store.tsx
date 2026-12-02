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

export type User = {
  name: string;
  email: string;
  phone: string;
  joinedAt: string;
};

export type OrderResult = { order?: Order; error?: string };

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
  user: "even.user.v1",
  orders: "even.orders.v1",
};

const PRODUCT_COLUMNS =
  "id, name, price, category, image, description, material, dimensions, stock, visible, featured, created_at";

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
  user: User | null;
  signIn: (input: { name: string; email: string; phone: string }) => void;
  updateProfile: (patch: Partial<User>) => void;
  signOut: () => void;
  orders: Order[];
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
  const [cart, setCart] = useState<CartLine[]>(() => read(KEYS.cart, []));
  const [user, setUser] = useState<User | null>(() => read(KEYS.user, null));
  const [orders, setOrders] = useState<Order[]>(() => read(KEYS.orders, []));
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminOrdersReady, setAdminOrdersReady] = useState(false);
  const [adminSession, setAdminSession] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => write(KEYS.cart, cart), [cart]);
  useEffect(() => write(KEYS.user, user), [user]);
  useEffect(() => write(KEYS.orders, orders), [orders]);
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
      .select("id, created_at, items, total, customer, status")
      .order("created_at", { ascending: false });
    if (error) return;
    setAdminOrders(
      (data as Record<string, unknown>[]).map((row) => ({
        id: row.id as string,
        createdAt: row.created_at as string,
        items: row.items as OrderItem[],
        total: Number(row.total),
        customer: row.customer as Customer,
        status: row.status as string,
      })),
    );
    setAdminOrdersReady(true);
  }, []);

  useEffect(() => {
    void loadProducts();

    supabase.auth.getSession().then(({ data }) => {
      setAdminSession(Boolean(data.session));
      setAdminEmail(data.session?.user.email ?? null);
      setAuthReady(true);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setAdminSession(Boolean(session));
        setAdminEmail(session?.user.email ?? null);
        setAuthReady(true);
      },
    );

    return () => subscription.subscription.unsubscribe();
  }, [loadProducts]);

  useEffect(() => {
    if (adminSession) {
      void refreshOrders();
      void loadProducts();
    } else {
      setAdminOrders([]);
      setAdminOrdersReady(false);
    }
  }, [adminSession, refreshOrders, loadProducts]);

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

      const product = toProduct(data as ProductRow);
      setProducts((current) => [product, ...current]);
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

  const signIn = useCallback(
    (input: { name: string; email: string; phone: string }) => {
      setUser((current) => ({
        name: input.name.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        joinedAt: current?.joinedAt ?? new Date().toISOString(),
      }));
    },
    [],
  );

  const updateProfile = useCallback((patch: Partial<User>) => {
    setUser((current) => (current ? { ...current, ...patch } : current));
  }, []);

  const signOut = useCallback(() => setUser(null), []);

  const adminSignIn = useCallback(
    async (email: string, password: string) => {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return "פרטי הכניסה לא נכונים";
      return null;
    },
    [],
  );

  const adminSignOut = useCallback(async () => {
    await supabase.auth.signOut();
    setAdminOrders([]);
    setAdminOrdersReady(false);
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

      const { data: session } = await supabase.auth.getUser();
      const { data, error } = await supabase.rpc("place_order", {
        p_customer: customer,
        p_items: items,
        p_user: session.user?.id ?? null,
      });

      if (error || !data) {
        return { error: orderError(error?.message ?? "") };
      }

      const order = data as Order;

      setOrders((current) => [order, ...current]);
      setCart([]);
      void loadProducts();
      if (adminSession) void refreshOrders();

      if (!user && customer.email) {
        setUser({
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          joinedAt: new Date().toISOString(),
        });
      }

      return { order };
    },
    [cart, user, adminSession, loadProducts, refreshOrders],
  );

  const admin = useMemo<AdminValue>(
    () => ({
      ready: authReady,
      signedIn: adminSession,
      email: adminEmail,
      signIn: adminSignIn,
      signOut: adminSignOut,
      orders: adminOrders,
      ordersReady: adminOrdersReady,
      refreshOrders,
    }),
    [
      authReady,
      adminSession,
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
      user,
      signIn,
      updateProfile,
      signOut,
      orders,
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
      user,
      signIn,
      updateProfile,
      signOut,
      orders,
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
