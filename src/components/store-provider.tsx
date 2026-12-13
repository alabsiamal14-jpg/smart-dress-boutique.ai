"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Locale } from "@/lib/i18n";
import {
  computeCart,
  makeItemKey,
  type CartItem,
  type CartLine,
  type PriceMode,
  type PriceTier,
} from "@/lib/pricing";
import type { Store } from "@/lib/types";

export type StoreMeta = {
  store: Store;
  storeKey: string;
  locale: Locale;
  /** Public base path for links (clean on custom domains). */
  base: string;
  /** Store-scoped API base: /api/s/{key} */
  api: string;
  currency: string;
  priceMode: PriceMode;
};

const MetaContext = createContext<StoreMeta | null>(null);

export function useStoreMeta(): StoreMeta {
  const context = useContext(MetaContext);
  if (!context) throw new Error("useStoreMeta must be used inside <StoreProvider>");
  return context;
}

export type AddableProduct = {
  productId: number;
  slug: string;
  name: string;
  image: string;
  brand: string;
  basePrice: number;
  tiers: PriceTier[];
  moq: number;
  stock: number;
};

type ToastItem = { id: number; message: string; tone: "success" | "error" };

type StoreContextValue = {
  hydrated: boolean;
  items: CartItem[];
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  savings: number;
  shipping: number;
  total: number;
  amountToFreeShipping: number;
  freeShippingThreshold: number;
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    product: AddableProduct,
    quantity?: number,
    options?: Record<string, string>,
    open?: boolean,
  ) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  wishlist: number[];
  toggleWishlist: (productId: number) => void;
  isWishlisted: (productId: number) => boolean;
  notify: (message: string, tone?: "success" | "error") => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);
const SESSION_KEY = "jumla.session.v1";

function createSessionId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function StoreProvider({ meta, children }: { meta: StoreMeta; children: ReactNode }) {
  const storeId = meta.store.id;
  const cartKey = `jumla.cart.v1.${storeId}`;
  const wishlistKey = `jumla.wishlist.v1.${storeId}`;

  const [items, setItems] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [isCartOpen, setCartOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(0);

  const notify = useCallback((message: string, tone: "success" | "error" = "success") => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 3200);
  }, []);

  /** Refreshes prices, stock and names from the server (merchant may have changed them). */
  const refresh = useCallback(
    (current: CartItem[]) => {
      if (current.length === 0) return;
      const ids = [...new Set(current.map((item) => item.productId))].join(",");
      fetch(`${meta.api}/products?ids=${ids}&perPage=48`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (!Array.isArray(data?.items)) return;
          const fresh = new Map<number, ProductSnapshot>(
            data.items.map((product: ProductSnapshot & { id: number }) => [product.id, product]),
          );
          setItems((prev) =>
            prev.map((item) => {
              const product = fresh.get(item.productId);
              if (!product) return item;
              return {
                ...item,
                slug: product.slug,
                name: product.name,
                image: product.images?.[0] ?? "",
                brand: product.brand,
                basePrice: product.price,
                tiers: product.tiers,
                moq: product.moq,
                stock: product.stock,
                quantity: Math.min(item.quantity, Math.max(product.stock, 1)),
              };
            }),
          );
        })
        .catch(() => undefined);
    },
    [meta.api],
  );

  // Hydrate: localStorage first, then fall back to the server-side cart.
  useEffect(() => {
    // Hydration from localStorage must happen after mount (not during render).
    /* eslint-disable react-hooks/set-state-in-effect */
    let sid = localStorage.getItem(SESSION_KEY);
    if (!sid) {
      sid = createSessionId();
      localStorage.setItem(SESSION_KEY, sid);
    }
    setSessionId(sid);

    try {
      const rawWishlist = localStorage.getItem(wishlistKey);
      if (rawWishlist) {
        const parsed = JSON.parse(rawWishlist);
        if (Array.isArray(parsed)) setWishlist(parsed.filter((id) => typeof id === "number"));
      }
    } catch {
      // ignore corrupted storage
    }

    let local: CartItem[] = [];
    try {
      const rawCart = localStorage.getItem(cartKey);
      if (rawCart) {
        const parsed = JSON.parse(rawCart);
        if (Array.isArray(parsed) && parsed.length > 0) local = parsed;
      }
    } catch {
      // ignore corrupted storage
    }

    if (local.length > 0) {
      setItems(local);
      setHydrated(true);
      refresh(local);
      return;
    }

    let cancelled = false;
    fetch(`${meta.api}/cart?sessionId=${encodeURIComponent(sid)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.items) && data.items.length > 0) setItems(data.items);
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });

    return () => {
      cancelled = true;
    };
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [cartKey, wishlistKey, meta.api, refresh]);

  // Persist locally and mirror to the server (debounced).
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(cartKey, JSON.stringify(items));
    } catch {
      // storage full — ignore
    }
    if (!sessionId) return;

    const timer = setTimeout(() => {
      fetch(`${meta.api}/cart`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          items: items.map(({ productId, quantity, options }) => ({ productId, quantity, options })),
        }),
      }).catch(() => undefined);
    }, 400);

    return () => clearTimeout(timer);
  }, [items, hydrated, sessionId, cartKey, meta.api]);

  useEffect(() => {
    try {
      localStorage.setItem(wishlistKey, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist, wishlistKey]);

  const openCart = useCallback(() => setCartOpen(true), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const addItem = useCallback(
    (
      product: AddableProduct,
      quantity = 1,
      options: Record<string, string> = {},
      open = true,
    ) => {
      const key = makeItemKey(product.productId, options);
      const max = Math.max(product.stock, 1);
      const qty = Math.min(max, Math.max(product.moq, quantity));

      setItems((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          return prev.map((item) =>
            item.key === key
              ? { ...item, ...product, options, quantity: Math.min(max, item.quantity + qty) }
              : item,
          );
        }
        return [...prev, { ...product, key, options, quantity: qty }];
      });

      if (open) setCartOpen(true);
    },
    [],
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((item) => item.key !== key);
      return prev.map((item) =>
        item.key === key ? { ...item, quantity: Math.min(quantity, Math.max(item.stock, 1)) } : item,
      );
    });
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const toggleWishlist = useCallback(
    (productId: number) => {
      const exists = wishlist.includes(productId);
      setWishlist((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId],
      );
    },
    [wishlist],
  );

  const isWishlisted = useCallback(
    (productId: number) => wishlist.includes(productId),
    [wishlist],
  );

  const cart = useMemo(
    () =>
      computeCart(items, {
        threshold: meta.store.freeShippingThreshold,
        fee: meta.store.shippingFee,
      }),
    [items, meta.store.freeShippingThreshold, meta.store.shippingFee],
  );

  const value = useMemo<StoreContextValue>(
    () => ({
      hydrated,
      items,
      lines: cart.lines,
      itemCount: cart.itemCount,
      subtotal: cart.subtotal,
      savings: cart.savings,
      shipping: cart.shipping,
      total: cart.total,
      amountToFreeShipping: cart.amountToFreeShipping,
      freeShippingThreshold: cart.freeShippingThreshold,
      isCartOpen,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      wishlist,
      toggleWishlist,
      isWishlisted,
      notify,
    }),
    [
      hydrated,
      items,
      cart,
      isCartOpen,
      openCart,
      closeCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      wishlist,
      toggleWishlist,
      isWishlisted,
      notify,
    ],
  );

  return (
    <MetaContext.Provider value={meta}>
      <StoreContext.Provider value={value}>
        {children}
        <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex flex-col items-center gap-2 px-4">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="status"
              className="animate-fade-up pointer-events-auto flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-white shadow-lift"
            >
              {toast.tone === "error" ? (
                <AlertCircle className="h-4 w-4 text-rose-400" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-brand-300" />
              )}
              <span>{toast.message}</span>
            </div>
          ))}
        </div>
      </StoreContext.Provider>
    </MetaContext.Provider>
  );
}

type ProductSnapshot = {
  slug: string;
  name: string;
  images?: string[];
  brand: string;
  price: number;
  tiers: PriceTier[];
  moq: number;
  stock: number;
};

export function useStore(): StoreContextValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside <StoreProvider>");
  return context;
}
