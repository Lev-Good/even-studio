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

const KEYS = {
  products: "even.products.v1",
  cart: "even.cart.v1",
  user: "even.user.v1",
  orders: "even.orders.v1",
};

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

type StoreValue = {
  products: Product[];
  addProduct: (input: Omit<Product, "id">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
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
  placeOrder: (customer: Customer) => Order | null;
  toast: string | null;
  notify: (message: string) => void;
};

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(() =>
    read(KEYS.products, seedProducts),
  );
  const [cart, setCart] = useState<CartLine[]>(() => read(KEYS.cart, []));
  const [user, setUser] = useState<User | null>(() => read(KEYS.user, null));
  const [orders, setOrders] = useState<Order[]>(() => read(KEYS.orders, []));
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  useEffect(() => write(KEYS.products, products), [products]);
  useEffect(() => write(KEYS.cart, cart), [cart]);
  useEffect(() => write(KEYS.user, user), [user]);
  useEffect(() => write(KEYS.orders, orders), [orders]);
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const addProduct = useCallback((input: Omit<Product, "id">) => {
    const product: Product = {
      ...input,
      id: `p-${Date.now().toString(36)}`,
    };
    setProducts((current) => [product, ...current]);
    return product;
  }, []);

  const updateProduct = useCallback((id: string, patch: Partial<Product>) => {
    setProducts((current) =>
      current.map((product) =>
        product.id === id ? { ...product, ...patch } : product,
      ),
    );
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setProducts((current) => current.filter((product) => product.id !== id));
    setCart((current) => current.filter((line) => line.productId !== id));
  }, []);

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
    (customer: Customer) => {
      const items: OrderItem[] = cart.flatMap((line) => {
        const product = products.find((item) => item.id === line.productId);
        if (!product) return [];
        return [
          {
            productId: product.id,
            name: product.name,
            price: product.price,
            qty: line.qty,
            image: product.image,
          },
        ];
      });

      if (items.length === 0) return null;

      const order: Order = {
        id: `EV-${Date.now().toString().slice(-6)}`,
        createdAt: new Date().toISOString(),
        items,
        total: items.reduce((sum, item) => sum + item.price * item.qty, 0),
        customer,
        status: "בהכנה",
      };

      setOrders((current) => [order, ...current]);
      setProducts((current) =>
        current.map((product) => {
          const line = items.find((item) => item.productId === product.id);
          return line
            ? { ...product, stock: Math.max(0, product.stock - line.qty) }
            : product;
        }),
      );
      setCart([]);

      if (!user && customer.email) {
        setUser({
          name: customer.name,
          email: customer.email,
          phone: customer.phone,
          joinedAt: new Date().toISOString(),
        });
      }

      return order;
    },
    [cart, products, user],
  );

  const value = useMemo<StoreValue>(
    () => ({
      products,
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
      toast,
      notify,
    }),
    [
      products,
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
