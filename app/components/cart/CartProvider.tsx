"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { isCustomerLoggedIn } from "@/lib/customerAuth";
import {
  addCartItem,
  getCart,
  removeCartItem,
  updateCartItem,
  type Cart,
} from "@/lib/orders";

type CartContextValue = {
  cart: Cart | null;
  loading: boolean;
  error: string | null;
  itemCount: number;
  refresh: () => Promise<void>;
  addItem: (productId: number | string, quantity?: number) => Promise<void>;
  updateItem: (itemId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isCustomerLoggedIn()) {
      setCart(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await getCart();
      setCart(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load cart.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    const onChange = () => {
      refresh();
    };
    window.addEventListener("yessare:auth-changed", onChange);
    return () => window.removeEventListener("yessare:auth-changed", onChange);
  }, [refresh]);

  const addItem = useCallback(
    async (productId: number | string, quantity = 1) => {
      if (!isCustomerLoggedIn()) {
        const next = encodeURIComponent(
          `${window.location.pathname}${window.location.search}`
        );
        router.push(`/account/login?next=${next}`);
        return;
      }

      try {
        const data = await addCartItem(productId, quantity);
        setCart(data);
        setError(null);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Could not add to cart.";
        setError(message);
        throw err;
      }
    },
    [router]
  );

  const updateItem = useCallback(async (itemId: number, quantity: number) => {
    try {
      const data = await updateCartItem(itemId, quantity);
      setCart(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update cart.");
      throw err;
    }
  }, []);

  const removeItem = useCallback(async (itemId: number) => {
    try {
      const data = await removeCartItem(itemId);
      setCart(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove item.");
      throw err;
    }
  }, []);

  const value = useMemo(
    () => ({
      cart,
      loading,
      error,
      itemCount: cart?.item_count ?? 0,
      refresh,
      addItem,
      updateItem,
      removeItem,
    }),
    [cart, loading, error, refresh, addItem, updateItem, removeItem]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return context;
}
