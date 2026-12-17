"use client";

import Link from "next/link";
import { useState } from "react";
import { LoaderCircle, Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import LoginRequired from "@/components/LoginRequired";
import ProductImage from "@/components/ProductImage";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { errorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { btnPrimary, card, eyebrow } from "@/lib/ui";

export default function CartPage() {
  const { user, loading: authLoading } = useAuth();
  const { cart, update, remove } = useCart();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (authLoading) return <Loading />;
  if (!user) return <LoginRequired redirect="/cart" message="Masuk untuk melihat keranjang belanja Anda." />;

  const run = async (id: number, fn: () => Promise<void>) => {
    setBusyId(id);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className={`${card} mx-auto max-w-md p-10 text-center`}>
        <ShoppingCart className="mx-auto h-10 w-10 text-muted" />
        <h1 className="mt-4 text-lg font-semibold">Keranjang masih kosong</h1>
        <p className="mt-1 text-sm text-muted">Yuk, temukan perangkat yang Anda butuhkan.</p>
        <Link href="/products" className={`${btnPrimary} mt-6`}>Mulai Belanja</Link>
      </div>
    );
  }

  return (
    <div>
      <p className={eyebrow}>Keranjang Belanja</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">Keranjang Anda ({cart.total_quantity} barang)</h1>

      {error && <p className="mt-4 rounded-md bg-red-50 dark:bg-red-500/15 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className={`${card} divide-y divide-line`}>
          {cart.items.map((item) => (
            <div key={item.id} className="flex gap-3 p-4 sm:gap-4">
              <Link href={`/products/${item.product.slug}`} className="shrink-0">
                <ProductImage product={item.product} className="h-20 w-20 sm:h-24 sm:w-24" compact />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-xs text-muted">{item.product.brand}</span>
                <Link href={`/products/${item.product.slug}`} className="font-semibold hover:underline">
                  {item.product.name}
                </Link>
                <span className="mt-0.5 text-sm text-muted">{formatRupiah(item.product.price)}</span>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-y-2 pt-3">
                  <div className="flex items-center rounded-md border border-line">
                    <button
                      disabled={busyId === item.id || item.quantity <= 1}
                      onClick={() => run(item.id, () => update(item.id, item.quantity - 1))}
                      className="p-3.5 hover:bg-soft sm:p-2 disabled:opacity-40"
                      aria-label="Kurangi"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="flex w-10 justify-center text-sm font-semibold">
                      {busyId === item.id ? <LoaderCircle className="h-4 w-4 animate-spin" /> : item.quantity}
                    </span>
                    <button
                      disabled={busyId === item.id || item.quantity >= item.product.stock}
                      onClick={() => run(item.id, () => update(item.id, item.quantity + 1))}
                      className="p-3.5 hover:bg-soft sm:p-2 disabled:opacity-40"
                      aria-label="Tambah"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-1 items-center justify-between gap-4 sm:flex-none">
                    <span className="font-bold">{formatRupiah(item.product.price * item.quantity)}</span>
                    <button
                      disabled={busyId === item.id}
                      onClick={() => run(item.id, () => remove(item.id))}
                      className="rounded-md p-3.5 text-muted hover:bg-red-50 sm:p-2 dark:hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
                      aria-label="Hapus"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className={`${card} h-fit p-5`}>
          <h2 className="font-semibold">Ringkasan Belanja</h2>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal ({cart.total_quantity} barang)</span>
              <span className="font-medium">{formatRupiah(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Ongkos kirim</span>
              <span className="text-muted">Dihitung saat checkout</span>
            </div>
          </div>
          <div className="my-4 h-px bg-line" />
          <div className="flex justify-between font-bold">
            <span>Total</span>
            <span>{formatRupiah(cart.subtotal)}</span>
          </div>
          <Link href="/checkout" className={`${btnPrimary} mt-5 w-full`}>Lanjut ke Checkout</Link>
        </aside>
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div className="flex justify-center py-20">
      <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
    </div>
  );
}
