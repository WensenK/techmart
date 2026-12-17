"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { EmptyRow, LoadingRow, PageHeader, Pager, td, th } from "@/components/admin/AdminUi";
import StatusBadge, { STATUS_LABEL } from "@/components/StatusBadge";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Order, OrderStatus, Paginated } from "@/lib/types";
import { card, input } from "@/lib/ui";

const TABS: (OrderStatus | "")[] = ["", "pending", "paid", "processing", "shipped", "delivered", "completed", "cancelled", "expired"];

function OrdersTable() {
  const router = useRouter();
  const params = useSearchParams();
  const status = params.get("status") ?? "";

  const [q, setQ] = useState("");
  const [result, setResult] = useState<Paginated<Order> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (p: number, term: string, st: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(p) });
      if (term) qs.set("q", term);
      if (st) qs.set("status", st);
      setResult(await api<Paginated<Order>>(`/admin/orders?${qs}`));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1, q, status);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, load]);

  return (
    <div>
      <PageHeader label="Transaksi" title="Pesanan" description="Proses pembayaran masuk, kirim paket, dan pantau tracking." />

      <div className="no-scrollbar fade-edge mb-4 flex gap-1 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t || "all"}
            onClick={() => router.push(t ? `/admin/orders?status=${t}` : "/admin/orders")}
            className={`whitespace-nowrap rounded-md px-3 py-2.5 text-sm font-medium sm:py-1.5 ${
              status === t ? "bg-primary text-primary-fg" : "bg-surface text-ink ring-1 ring-line hover:bg-soft"
            }`}
          >
            {t ? STATUS_LABEL[t] : "Semua"}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(1, q, status);
        }}
        className="relative mb-4 max-w-md"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari kode pesanan, nama penerima, atau resi" className={`${input} bg-surface pl-9 ring-1 ring-line`} />
      </form>

      {error && <p className="mb-4 rounded-md bg-red-50 dark:bg-red-500/15 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}

      <div className={`${card} overflow-x-auto`}>
        <table className="stack-table w-full min-w-[760px] text-sm">
          <thead className="border-b border-line bg-soft/50">
            <tr>
              <th className={th}>Pesanan</th>
              <th className={th}>Pelanggan</th>
              <th className={th}>Status</th>
              <th className={th}>Pengiriman</th>
              <th className={`${th} text-right`}>Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading ? (
              <LoadingRow cols={5} />
            ) : result && result.data.length > 0 ? (
              result.data.map((o) => (
                <tr key={o.id} className="cursor-pointer hover:bg-soft/50" onClick={() => router.push(`/admin/orders/${o.order_code}`)}>
                  <td className={td}>
                    <Link href={`/admin/orders/${o.order_code}`} className="font-semibold hover:underline" onClick={(e) => e.stopPropagation()}>
                      {o.order_code}
                    </Link>
                    <p className="text-xs text-muted">{formatDate(o.created_at)} · {o.items_count} produk</p>
                  </td>
                  <td data-label="Pelanggan" className={td}>
                    <div className="min-w-0">
                      <p className="font-medium">{o.shipping_name}</p>
                      <p className="truncate text-xs text-muted">{o.user?.email}</p>
                    </div>
                  </td>
                  <td data-label="Status" className={td}><StatusBadge status={o.status} /></td>
                  <td data-label="Pengiriman" className={td}>
                    <div>
                      <p>{o.courier} {o.courier_service}</p>
                      <p className="font-mono text-xs text-muted">{o.tracking_number ?? "-"}</p>
                    </div>
                  </td>
                  <td data-label="Total" className={`${td} text-right font-semibold`}>{formatRupiah(o.total)}</td>
                </tr>
              ))
            ) : (
              <EmptyRow cols={5} text="Tidak ada pesanan." />
            )}
          </tbody>
        </table>
      </div>

      {result && (
        <Pager
          page={result.current_page}
          lastPage={result.last_page}
          total={result.total}
          onChange={(p) => load(p, q, status)}
        />
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense>
      <OrdersTable />
    </Suspense>
  );
}
