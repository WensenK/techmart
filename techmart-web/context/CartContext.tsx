"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Cart } from "@/lib/types";
import { useAuth } from "./AuthContext";

const EMPTY: Cart = { items: [], total_quantity: 0, subtotal: 0 };

type CartContextValue = {
  cart: Cart;
  loading: boolean;
  refresh: () => Promise<void>;
  add: (productId: number, quantity: number) => Promise<void>;
  update: (itemId: number, quantity: number) => Promise<void>;
  remove: (itemId: number) => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<Cart>(EMPTY);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setCart(await api<Cart>("/cart"));
    } finally {
      setLoading(false);
    }
  }, []);

  // Muat ulang keranjang setiap kali user login/logout
  useEffect(() => {
    const sync = async () => {
      if (user) {
        await refresh().catch(() => setCart(EMPTY));
      } else {
        setCart(EMPTY);
      }
    };
    sync();
  }, [user, refresh]);

  const add = useCallback(async (productId: number, quantity: number) => {
    setCart(await api<Cart>("/cart", { method: "POST", body: { product_id: productId, quantity } }));
  }, []);

  const update = useCallback(async (itemId: number, quantity: number) => {
    setCart(await api<Cart>(`/cart/${itemId}`, { method: "PATCH", body: { quantity } }));
  }, []);

  const remove = useCallback(async (itemId: number) => {
    setCart(await api<Cart>(`/cart/${itemId}`, { method: "DELETE" }));
  }, []);

  return (
    <CartContext.Provider value={{ cart, loading, refresh, add, update, remove }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart harus dipakai di dalam <CartProvider>");
  return ctx;
}
