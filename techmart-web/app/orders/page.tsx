"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronRight, LoaderCircle, Package } from "lucide-react";
import LoginRequired from "@/components/LoginRequired";
import StatusBadge from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Order, Paginated } from "@/lib/types";
import { btnPrimary, card, eyebrow } from "@/lib/ui";

export default function OrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);

  useEffect(() => {
    if (!user) return;
    api<Paginated<Order>>("/orders")
      .then((res) => setOrders(res.data))
      .catch(() => setOrders([]));
  }, [user]);

  if (authLoading || (user && orders === null)) {
    return <div className="flex justify-center py-20"><LoaderCircle className="h-6 w-6 animate-spin text-muted" /></div>;
  }
  if (!user) return <LoginRequired redirect="/orders" message="Masuk untuk melihat riwayat pesanan Anda." />;

  return (
    <div className="mx-auto max-w-3xl">
      <p className={eyebrow}>Akun Saya</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">Pesanan Saya</h1>

      {orders!.length === 0 ? (
        <div className={`${card} mt-6 p-10 text-center`}>
          <Package className="mx-auto h-10 w-10 text-muted" />
          <p className="mt-3 font-semibold">Belum ada pesanan</p>
          <Link href="/products" className={`${btnPrimary} mt-5`}>Mulai Belanja</Link>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {orders!.map((o) => (
            <Link key={o.id} href={`/orders/${o.order_code}`} className={`${card} flex items-center gap-4 p-4 transition hover:shadow-md`}>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{o.order_code}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="mt-1 text-sm text-muted">
                  {formatDate(o.created_at)} · {o.items_count} produk
                </p>
                <p className="mt-1 font-bold sm:hidden">{formatRupiah(o.total)}</p>
              </div>
              <span className="hidden font-bold sm:block">{formatRupiah(o.total)}</span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
