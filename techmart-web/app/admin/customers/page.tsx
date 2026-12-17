"use client";

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { EmptyRow, LoadingRow, PageHeader, Pager, td, th } from "@/components/admin/AdminUi";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Customer, Paginated } from "@/lib/types";
import { card, input } from "@/lib/ui";

export default function AdminCustomersPage() {
  const [q, setQ] = useState("");
  const [result, setResult] = useState<Paginated<Customer> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (page: number, term: string) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(page) });
      if (term) qs.set("q", term);
      setResult(await api<Paginated<Customer>>(`/admin/customers?${qs}`));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(1, "");
  }, [load]);

  return (
    <div>
      <PageHeader label="Pengguna" title="Pelanggan" description="Akun pelanggan beserta jumlah pesanan dan total belanja (pesanan lunas)." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(1, q);
        }}
        className="relative mb-4 max-w-md"
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, email, atau no. HP lalu Enter" className={`${input} bg-surface pl-9 ring-1 ring-line`} />
      </form>

      {error && <p className="mb-4 rounded-md bg-red-50 dark:bg-red-500/15 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}

      <div className={`${card} overflow-x-auto`}>
        <table className="stack-table w-full min-w-[640px] text-sm">
          <thead className="border-b border-line bg-soft/50">
            <tr>
              <th className={th}>Pelanggan</th>
              <th className={th}>No. HP</th>
              <th className={th}>Terdaftar</th>
              <th className={`${th} text-right`}>Pesanan</th>
              <th className={`${th} text-right`}>Total Belanja</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading ? (
              <LoadingRow cols={5} />
            ) : result && result.data.length > 0 ? (
              result.data.map((c) => (
                <tr key={c.id} className="hover:bg-soft/50">
                  <td className={td}>
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-xs text-muted">{c.email}</p>
                  </td>
                  <td data-label="No. HP" className={td}>{c.phone ?? "-"}</td>
                  <td data-label="Terdaftar" className={td}>{formatDate(c.created_at)}</td>
                  <td data-label="Pesanan" className={`${td} text-right`}>{c.orders_count}</td>
                  <td data-label="Total belanja" className={`${td} text-right font-semibold`}>{formatRupiah(Number(c.total_spent ?? 0))}</td>
                </tr>
              ))
            ) : (
              <EmptyRow cols={5} text="Belum ada pelanggan." />
            )}
          </tbody>
        </table>
      </div>

      {result && <Pager page={result.current_page} lastPage={result.last_page} total={result.total} onChange={(p) => load(p, q)} />}
    </div>
  );
}
