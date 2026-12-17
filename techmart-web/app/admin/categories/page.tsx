"use client";

import { useCallback, useEffect, useState } from "react";
import { LoaderCircle, Pencil, Plus, Trash2, X } from "lucide-react";
import { EmptyRow, LoadingRow, PageHeader, td, th } from "@/components/admin/AdminUi";
import { categoryIcon } from "@/components/categoryIcon";
import { api, errorMessage } from "@/lib/api";
import type { Category } from "@/lib/types";
import { btnPrimary, btnSecondary, card, input, label } from "@/lib/ui";

type FormState = { name: string; slug: string; description: string; icon: string; sort_order: string };
const EMPTY: FormState = { name: "", slug: "", description: "", icon: "laptop", sort_order: "0" };

const ICON_OPTIONS = [
  { value: "laptop", label: "Laptop" },
  { value: "smartphone", label: "Smartphone" },
  { value: "keyboard", label: "Keyboard / aksesoris" },
];

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api<{ data: Category[] }>("/admin/categories");
      setCategories(res.data);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = (c: Category) => {
    setEditing(c);
    setError(null);
    setForm({
      name: c.name,
      slug: c.slug,
      description: c.description ?? "",
      icon: c.icon ?? "laptop",
      sort_order: String(c.sort_order ?? 0),
    });
  };

  const reset = () => {
    setEditing(null);
    setForm(EMPTY);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = { ...form, sort_order: Number(form.sort_order) || 0, description: form.description || null };
    try {
      if (editing) await api(`/admin/categories/${editing.id}`, { method: "PUT", body });
      else await api("/admin/categories", { method: "POST", body });
      reset();
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Category) => {
    if (!confirm(`Hapus kategori "${c.name}"?`)) return;
    setError(null);
    try {
      await api(`/admin/categories/${c.id}`, { method: "DELETE" });
      if (editing?.id === c.id) reset();
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader label="Katalog" title="Kategori" description="Kategori tampil di menu navigasi, filter katalog, dan halaman Home." />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className={`${card} overflow-x-auto`}>
          <table className="stack-table w-full min-w-[520px] text-sm">
            <thead className="border-b border-line bg-soft/50">
              <tr>
                <th className={th}>Kategori</th>
                <th className={th}>Slug</th>
                <th className={`${th} text-right`}>Produk</th>
                <th className={th}></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!categories ? (
                <LoadingRow cols={4} />
              ) : categories.length === 0 ? (
                <EmptyRow cols={4} text="Belum ada kategori." />
              ) : (
                categories.map((c) => {
                  const Icon = categoryIcon(c.icon ?? c.slug);
                  return (
                    <tr key={c.id} className={editing?.id === c.id ? "bg-soft" : "hover:bg-soft/50"}>
                      <td className={td}>
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-soft">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="font-semibold">{c.name}</p>
                            {c.description && <p className="text-xs text-muted">{c.description}</p>}
                          </div>
                        </div>
                      </td>
                      <td data-label="Slug" className={`${td} font-mono text-xs`}>{c.slug}</td>
                      <td data-label="Produk" className={`${td} text-right`}>{c.products_count}</td>
                      <td className={`${td} text-right`}>
                        <div className="flex justify-end gap-1">
                          <button onClick={() => startEdit(c)} className="rounded-md p-3.5 text-muted md:p-2 hover:bg-surface hover:text-ink" title="Edit">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button onClick={() => remove(c)} className="rounded-md p-3.5 text-muted md:p-2 hover:bg-red-50 dark:hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400" title="Hapus">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <form onSubmit={submit} className={`${card} h-fit space-y-4 p-5`}>
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">{editing ? "Edit Kategori" : "Tambah Kategori"}</h2>
            {editing && (
              <button type="button" onClick={reset} className="rounded p-1 text-muted hover:bg-soft" aria-label="Batal edit">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div>
            <label className={label}>Nama</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} />
          </div>
          <div>
            <label className={label}>Slug URL (opsional)</label>
            <input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="dibuat dari nama" className={`${input} font-mono`} />
          </div>
          <div>
            <label className={label}>Deskripsi</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={input} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={label}>Ikon</label>
              <select value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} className={input}>
                {ICON_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={label}>Urutan</label>
              <input type="number" min={0} value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: e.target.value })} className={input} />
            </div>
          </div>

          {error && <p className="rounded-md bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300">{error}</p>}

          <div className="flex gap-2">
            <button type="submit" disabled={saving} className={`${btnPrimary} flex-1`}>
              {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : editing ? null : <Plus className="h-4 w-4" />}
              {editing ? "Simpan" : "Tambah"}
            </button>
            {editing && (
              <button type="button" onClick={reset} className={btnSecondary}>
                Batal
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
