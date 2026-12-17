"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LoaderCircle, Minus, Plus, ShoppingCart } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { errorMessage } from "@/lib/api";
import type { Product } from "@/lib/types";
import { btnPrimary, btnSecondary } from "@/lib/ui";

export default function AddToCart({ product }: { product: Product }) {
  const router = useRouter();
  const { user } = useAuth();
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState<"cart" | "buy" | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const soldOut = product.stock <= 0;

  const handle = async (mode: "cart" | "buy") => {
    if (!user) {
      router.push(`/login?redirect=/products/${product.slug}`);
      return;
    }
    setBusy(mode);
    setMessage(null);
    try {
      await add(product.id, qty);
      if (mode === "buy") {
        router.push("/cart");
        return;
      }
      setMessage({ type: "ok", text: `${qty} × ${product.name} ditambahkan ke keranjang.` });
    } catch (err) {
      setMessage({ type: "err", text: errorMessage(err) });
    } finally {
      setBusy(null);
    }
  };

  if (soldOut) {
    return <p className="rounded-md bg-red-50 dark:bg-red-500/15 px-4 py-3 text-sm font-medium text-red-700 dark:text-red-300">Stok produk ini sedang habis.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium">Jumlah</span>
        <div className="flex items-center rounded-md border border-line bg-surface">
          <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-3.5 hover:bg-soft sm:p-2.5" aria-label="Kurangi">
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-10 text-center text-sm font-semibold">{qty}</span>
          <button onClick={() => setQty((q) => Math.min(product.stock, q + 1))} className="p-3.5 hover:bg-soft sm:p-2.5" aria-label="Tambah">
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <span className="text-sm text-muted">Stok: {product.stock}</span>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button onClick={() => handle("cart")} disabled={busy !== null} className={`${btnSecondary} flex-1`}>
          {busy === "cart" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ShoppingCart className="h-4 w-4" />}
          Tambah ke Keranjang
        </button>
        <button onClick={() => handle("buy")} disabled={busy !== null} className={`${btnPrimary} flex-1`}>
          {busy === "buy" && <LoaderCircle className="h-4 w-4 animate-spin" />}
          Beli Sekarang
        </button>
      </div>

      {message && (
        <p className={`text-sm ${message.type === "ok" ? "text-emerald-700 dark:text-emerald-300" : "text-red-600 dark:text-red-400"}`}>{message.text}</p>
      )}
    </div>
  );
}
