"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { EmptyRow, LoadingRow, PageHeader, Pager, td, th } from "@/components/admin/AdminUi";
import ProductImage from "@/components/ProductImage";
import { api, errorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { AdminProduct, Category, Paginated } from "@/lib/types";
import { btnPrimary, card, input } from "@/lib/ui";

export default function AdminProductsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [filters, setFilters] = useState({ q: "", category_id: "", status: "" });
  const [result, setResult] = useState<Paginated<AdminProduct> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (page: number, f: typeof filters) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ page: String(page) });
      Object.entries(f).forEach(([k, v]) => v && qs.set(k, v));
      setResult(await api<Paginated<AdminProduct>>(`/admin/products?${qs}`));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    api<{ data: Category[] }>("/admin/categories").then((r) => setCategories(r.data)).catch(() => null);
    // Dukung link langsung, mis. /admin/products?status=no_image dari dashboard
    const status = new URLSearchParams(window.location.search).get("status") ?? "";
    const initial = { q: "", category_id: "", status };
    setFilters(initial);
    load(1, initial);
  }, [load]);

  const change = (key: keyof typeof filters, value: string) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    if (key !== "q") load(1, next);
  };

  const remove = async (p: AdminProduct) => {
    if (!confirm(`Hapus produk "${p.name}"? Riwayat pesanan lama tetap aman.\nTips: nonaktifkan saja jika hanya ingin menyembunyikan.`)) return;
    try {
      await api(`/admin/products/${p.id}`, { method: "DELETE" });
      load(result?.current_page ?? 1, filters);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        label="Katalog"
        title="Produk"
        description="Kelola produk, harga, stok, dan gambar."
        action={
          <Link href="/admin/products/new" className={btnPrimary}>
            <Plus className="h-4 w-4" /> Tambah Produk
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            load(1, filters);
          }}
          className="relative flex-1"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={filters.q}
            onChange={(e) => change("q", e.target.value)}
            placeholder="Cari nama, SKU, atau merek lalu Enter"
            className={`${input} bg-surface pl-9 ring-1 ring-line`}
          />
        </form>
        <select value={filters.category_id} onChange={(e) => change("category_id", e.target.value)} className="rounded-md border border-line bg-surface px-3 py-2.5 text-base sm:py-2 sm:text-sm">
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select value={filters.status} onChange={(e) => change("status", e.target.value)} className="rounded-md border border-line bg-surface px-3 py-2.5 text-base sm:py-2 sm:text-sm">
          <option value="">Semua status</option>
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
          <option value="low_stock">Stok ≤ 5</option>
          <option value="no_image">Belum ada foto</option>
        </select>
      </div>

      {error && <p className="mb-4 rounded-md bg-red-50 dark:bg-red-500/15 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}

      <div className={`${card} overflow-x-auto`}>
        <table className="stack-table w-full min-w-[760px] text-sm">
          <thead className="border-b border-line bg-soft/50">
            <tr>
              <th className={th}>Produk</th>
              <th className={th}>Kategori</th>
              <th className={`${th} text-right`}>Harga</th>
              <th className={`${th} text-right`}>Stok</th>
              <th className={th}>Status</th>
              <th className={th}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading ? (
              <LoadingRow cols={6} />
            ) : result && result.data.length > 0 ? (
              result.data.map((p) => (
                <tr key={p.id} className="hover:bg-soft/50">
                  <td className={td}>
                    <div className="flex items-center gap-3">
                      <ProductImage product={p} className="h-12 w-12 shrink-0" compact />
                      <div className="min-w-0">
                        <Link href={`/admin/products/${p.id}`} className="font-semibold hover:underline">{p.name}</Link>
                        <p className="text-xs text-muted">{p.brand} · {p.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td data-label="Kategori" className={td}>{p.category?.name}</td>
                  <td data-label="Harga" className={`${td} text-right font-medium`}>{formatRupiah(p.price)}</td>
                  <td data-label="Stok" className={`${td} text-right`}>
                    <span className={p.stock === 0 ? "font-semibold text-red-600 dark:text-red-400" : p.stock <= 5 ? "font-semibold text-amber-600 dark:text-amber-400" : ""}>{p.stock}</span>
                  </td>
                  <td data-label="Status" className={`${td} max-md:gap-1`}>
                    <span className={`rounded-full max-md:ml-auto px-2 py-0.5 text-xs font-semibold ${p.is_active ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300"}`}>
                      {p.is_active ? "Aktif" : "Nonaktif"}
                    </span>
                    {p.is_featured && <span className="ml-1 rounded-full bg-soft px-2 py-0.5 text-xs font-semibold">Unggulan</span>}
                  </td>
                  <td className={`${td} text-right`}>
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/products/${p.id}`} className="rounded-md p-3.5 text-muted md:p-2 hover:bg-soft hover:text-ink" title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <button onClick={() => remove(p)} className="rounded-md p-3.5 text-muted md:p-2 hover:bg-red-50 dark:hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400" title="Hapus">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <EmptyRow cols={6} text="Tidak ada produk." />
            )}
          </tbody>
        </table>
      </div>

      {result && <Pager page={result.current_page} lastPage={result.last_page} total={result.total} onChange={(p) => load(p, filters)} />}
    </div>
  );
}
