"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ImagePlus, LoaderCircle, PackageOpen, ShoppingBag, TriangleAlert, Truck, Users, Wallet } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminUi";
import SalesChart from "@/components/admin/SalesChart";
import StatusBadge from "@/components/StatusBadge";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatRupiah } from "@/lib/format";
import type { DashboardData } from "@/lib/types";
import { card } from "@/lib/ui";

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<DashboardData>("/admin/dashboard")
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <p className="rounded-md bg-red-50 dark:bg-red-500/15 p-4 text-sm text-red-700 dark:text-red-300">{error}</p>;
  if (!data) {
    return (
      <div className="flex justify-center py-20">
        <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
      </div>
    );
  }

  const { stats, status_counts: counts } = data;
  const weekRevenue = data.sales_7d.reduce((sum, d) => sum + d.revenue, 0);

  const tiles = [
    { label: "Pendapatan bulan ini", value: formatRupiah(stats.revenue_month), sub: `Total ${formatRupiah(stats.revenue_total)}`, icon: Wallet },
    { label: "Pesanan hari ini", value: String(stats.orders_today), sub: `${stats.orders_total} pesanan sepanjang waktu`, icon: ShoppingBag },
    { label: "Pelanggan", value: String(stats.customers), sub: "akun terdaftar", icon: Users },
    { label: "Produk aktif", value: String(stats.products_active), sub: `${data.low_stock.length} stok menipis`, icon: PackageOpen },
  ];

  const actions = [
    { label: "Perlu dikemas", count: counts.paid, status: "paid", icon: PackageOpen, hint: "Sudah dibayar, belum diproses" },
    { label: "Siap dikirim", count: counts.processing, status: "processing", icon: Truck, hint: "Sedang dikemas, input resi" },
    { label: "Dalam perjalanan", count: counts.shipped, status: "shipped", icon: Truck, hint: "Dipantau oleh simulator" },
    { label: "Menunggu pembayaran", count: counts.pending, status: "pending", icon: Wallet, hint: "Belum dibayar pelanggan" },
  ];

  return (
    <div>
      <PageHeader label="Ringkasan" title="Dashboard" description="Pantau penjualan dan pesanan yang perlu ditindaklanjuti." />

      {/* Angka utama */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(({ label, value, sub, icon: Icon }) => (
          <div key={label} className={`${card} p-5`}>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted">{label}</p>
              <Icon className="h-4 w-4 text-muted" />
            </div>
            <p className="mt-2 text-2xl font-bold tracking-tight">{value}</p>
            <p className="mt-1 text-xs text-muted">{sub}</p>
          </div>
        ))}
      </div>

      {stats.products_without_image > 0 && (
        <Link
          href="/admin/products?status=no_image"
          className="mt-6 flex items-center gap-3 rounded-xl border border-dashed border-primary/50 bg-primary/5 px-5 py-4 text-sm transition-colors hover:bg-primary/10"
        >
          <ImagePlus className="h-5 w-5 shrink-0 text-accent" />
          <span className="flex-1">
            <b>{stats.products_without_image} produk belum punya foto.</b>{" "}
            <span className="text-muted">Produk dengan foto lebih meyakinkan pembeli. Upload sekarang.</span>
          </span>
          <ArrowRight className="h-4 w-4 text-accent" />
        </Link>
      )}

      {/* Perlu tindakan */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {actions.map(({ label, count, status, icon: Icon, hint }) => (
          <Link
            key={status}
            href={`/admin/orders?status=${status}`}
            className={`${card} group flex items-center gap-4 p-4 transition hover:shadow-md`}
          >
            <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${count > 0 ? "bg-primary text-primary-fg" : "bg-soft"}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="flex-1">
              <p className="text-xl font-bold">{count}</p>
              <p className="text-sm font-medium">{label}</p>
              <p className="text-xs text-muted">{hint}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
        <section className={`${card} p-5`}>
          <h2 className="font-semibold">Pendapatan 7 hari terakhir</h2>
          <p className="text-sm text-muted">Total {formatRupiah(weekRevenue)} dari pesanan yang sudah dibayar</p>
          <div className="mt-4">
            <SalesChart data={data.sales_7d} />
          </div>
        </section>

        <section className={`${card} p-5`}>
          <h2 className="font-semibold">Produk terlaris</h2>
          {data.top_products.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Belum ada penjualan.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {data.top_products.map((p, i) => (
                <li key={p.product_name} className="flex items-center gap-3 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-soft text-xs font-bold">{i + 1}</span>
                  <span className="flex-1 truncate">{p.product_name}</span>
                  <span className="font-semibold">{Number(p.sold)} terjual</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_360px]">
        <section className={`${card} overflow-hidden`}>
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="font-semibold">Pesanan terbaru</h2>
            <Link href="/admin/orders" className="text-sm font-medium hover:underline">Lihat semua</Link>
          </div>
          <table className="stack-table w-full text-sm">
            <tbody className="divide-y divide-line">
              {data.recent_orders.map((o) => (
                <tr key={o.id} className="hover:bg-soft/50">
                  <td className="px-5 py-3">
                    <Link href={`/admin/orders/${o.order_code}`} className="font-medium hover:underline">{o.order_code}</Link>
                    <p className="text-xs text-muted">{o.user?.name ?? "-"} · {formatDate(o.created_at)}</p>
                  </td>
                  <td data-label="Status" className="px-5 py-3"><StatusBadge status={o.status} /></td>
                  <td data-label="Total" className="px-5 py-3 text-right font-semibold">{formatRupiah(o.total)}</td>
                </tr>
              ))}
              {data.recent_orders.length === 0 && (
                <tr><td colSpan={3} className="px-5 py-8 text-center text-muted">Belum ada pesanan.</td></tr>
              )}
            </tbody>
          </table>
        </section>

        <section className={`${card} p-5`}>
          <h2 className="flex items-center gap-2 font-semibold">
            <TriangleAlert className="h-4 w-4" /> Stok menipis
          </h2>
          {data.low_stock.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Semua stok aman.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm">
              {data.low_stock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3">
                  <Link href={`/admin/products/${p.id}`} className="truncate hover:underline">{p.name}</Link>
                  <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold ${p.stock === 0 ? "bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300" : "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300"}`}>
                    {p.stock === 0 ? "Habis" : `Sisa ${p.stock}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
