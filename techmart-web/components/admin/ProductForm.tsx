"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Plus, Save, Trash2, X } from "lucide-react";
import ProductImage from "@/components/ProductImage";
import { ApiError, api, errorMessage } from "@/lib/api";
import type { AdminProduct, Category } from "@/lib/types";
import { btnPrimary, btnSecondary, card, input, label } from "@/lib/ui";

type SpecRow = { key: string; value: string };

type FormState = {
  category_id: string;
  name: string;
  brand: string;
  sku: string;
  short_description: string;
  description: string;
  price: string;
  compare_price: string;
  stock: string;
  weight: string;
  is_featured: boolean;
  is_active: boolean;
};

const EMPTY: FormState = {
  category_id: "",
  name: "",
  brand: "",
  sku: "",
  short_description: "",
  description: "",
  price: "",
  compare_price: "",
  stock: "0",
  weight: "1000",
  is_featured: false,
  is_active: true,
};

export default function ProductForm({ product }: { product?: AdminProduct }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<FormState>(() =>
    product
      ? {
          category_id: String(product.category_id),
          name: product.name,
          brand: product.brand,
          sku: product.sku,
          short_description: product.short_description ?? "",
          description: product.description ?? "",
          price: String(product.price),
          compare_price: product.compare_price ? String(product.compare_price) : "",
          stock: String(product.stock),
          weight: String(product.weight),
          is_featured: product.is_featured,
          is_active: product.is_active,
        }
      : EMPTY,
  );
  const [specs, setSpecs] = useState<SpecRow[]>(() => {
    const rows = Object.entries(product?.specs ?? {}).map(([key, value]) => ({ key, value }));
    return rows.length ? rows : [{ key: "", value: "" }];
  });
  const [current, setCurrent] = useState<AdminProduct | undefined>(product);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    api<{ data: Category[] }>("/admin/categories")
      .then((r) => {
        setCategories(r.data);
        setForm((f) => (f.category_id ? f : { ...f, category_id: String(r.data[0]?.id ?? "") }));
      })
      .catch(() => null);
  }, []);

  // Bersihkan object URL pratinjau
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const set = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const [dragging, setDragging] = useState(false);

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage({ type: "err", text: "Format gambar harus JPG, PNG, atau WEBP." });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setMessage({ type: "err", text: "Ukuran gambar maksimal 2 MB." });
      return;
    }
    setMessage(null);

    // Produk baru: simpan dulu, gambar diunggah saat "Simpan Produk"
    if (!current) {
      setPendingFile(file);
      setPreview(URL.createObjectURL(file));
      return;
    }

    // Produk yang sudah ada: langsung unggah
    setImageBusy(true);
    setPreview(URL.createObjectURL(file));
    try {
      await uploadImage(current.id, file);
      setMessage({ type: "ok", text: "Foto produk diperbarui." });
    } catch (err) {
      setPreview(null);
      setMessage({ type: "err", text: errorMessage(err) });
    } finally {
      setImageBusy(false);
    }
  };

  const uploadImage = async (productId: number, file: File) => {
    const body = new FormData();
    body.append("image", file);
    const res = await api<{ data: AdminProduct }>(`/admin/products/${productId}/image`, { method: "POST", body });
    setCurrent(res.data);
    setPendingFile(null);
    setPreview(null);
  };

  const removeImage = async () => {
    if (!current) return;
    setImageBusy(true);
    try {
      const res = await api<{ data: AdminProduct }>(`/admin/products/${current.id}/image`, { method: "DELETE" });
      setCurrent(res.data);
    } catch (err) {
      setMessage({ type: "err", text: errorMessage(err) });
    } finally {
      setImageBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);

    const payload = {
      category_id: Number(form.category_id),
      name: form.name,
      brand: form.brand,
      sku: form.sku,
      short_description: form.short_description || null,
      description: form.description || null,
      price: Number(form.price),
      compare_price: form.compare_price ? Number(form.compare_price) : null,
      stock: Number(form.stock),
      weight: Number(form.weight),
      is_featured: form.is_featured,
      is_active: form.is_active,
      specs: Object.fromEntries(specs.filter((s) => s.key.trim() && s.value.trim()).map((s) => [s.key.trim(), s.value.trim()])),
    };

    try {
      const res = current
        ? await api<{ data: AdminProduct }>(`/admin/products/${current.id}`, { method: "PUT", body: payload })
        : await api<{ data: AdminProduct }>("/admin/products", { method: "POST", body: payload });

      setCurrent(res.data);
      if (pendingFile) await uploadImage(res.data.id, pendingFile);

      if (!product) {
        router.push(`/admin/products/${res.data.id}?created=1`);
        return;
      }
      setMessage({ type: "ok", text: "Perubahan tersimpan." });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) {
        setErrors(err.errors);
        setMessage({ type: "err", text: "Periksa kembali isian yang ditandai." });
      } else {
        setMessage({ type: "err", text: errorMessage(err) });
      }
    } finally {
      setSaving(false);
    }
  };

  const err = (key: string) => errors[key]?.[0] && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors[key][0]}</p>;

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <section className={`${card} space-y-4 p-5`}>
          <h2 className="font-semibold">Informasi Produk</h2>
          <div>
            <label className={label}>Nama produk</label>
            <input required value={form.name} onChange={set("name")} className={input} />
            {err("name")}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className={label}>Kategori</label>
              <select required value={form.category_id} onChange={set("category_id")} className={input}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {err("category_id")}
            </div>
            <div>
              <label className={label}>Merek</label>
              <input required value={form.brand} onChange={set("brand")} className={input} />
              {err("brand")}
            </div>
            <div>
              <label className={label}>SKU</label>
              <input required value={form.sku} onChange={set("sku")} className={`${input} font-mono`} />
              {err("sku")}
            </div>
          </div>
          <div>
            <label className={label}>Deskripsi singkat</label>
            <input value={form.short_description} onChange={set("short_description")} maxLength={255} className={input} />
          </div>
          <div>
            <label className={label}>Deskripsi lengkap</label>
            <textarea rows={5} value={form.description} onChange={set("description")} className={input} />
          </div>
        </section>

        <section className={`${card} space-y-4 p-5`}>
          <h2 className="font-semibold">Harga & Stok</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={label}>Harga jual (Rp)</label>
              <input required type="number" min={1000} value={form.price} onChange={set("price")} className={input} />
              {err("price")}
            </div>
            <div>
              <label className={label}>Harga coret (opsional)</label>
              <input type="number" min={0} value={form.compare_price} onChange={set("compare_price")} className={input} />
              {err("compare_price")}
            </div>
            <div>
              <label className={label}>Stok</label>
              <input required type="number" min={0} value={form.stock} onChange={set("stock")} className={input} />
              {err("stock")}
            </div>
            <div>
              <label className={label}>Berat kirim (gram)</label>
              <input required type="number" min={1} value={form.weight} onChange={set("weight")} className={input} />
              {err("weight")}
            </div>
          </div>
        </section>

        <section className={`${card} p-5`}>
          <h2 className="font-semibold">Spesifikasi</h2>
          <p className="text-sm text-muted">Tampil sebagai tabel di halaman detail produk.</p>
          <div className="mt-4 space-y-2">
            {specs.map((row, i) => (
              <div key={i} className="flex gap-2">
                <input
                  placeholder="Nama (mis. RAM)"
                  value={row.key}
                  onChange={(e) => setSpecs((s) => s.map((r, j) => (j === i ? { ...r, key: e.target.value } : r)))}
                  className={`${input} w-40 sm:w-48`}
                />
                <input
                  placeholder="Nilai (mis. 16GB DDR5)"
                  value={row.value}
                  onChange={(e) => setSpecs((s) => s.map((r, j) => (j === i ? { ...r, value: e.target.value } : r)))}
                  className={input}
                />
                <button
                  type="button"
                  onClick={() => setSpecs((s) => (s.length > 1 ? s.filter((_, j) => j !== i) : [{ key: "", value: "" }]))}
                  className="rounded-md p-2 text-muted hover:bg-soft hover:text-red-600 dark:hover:text-red-400"
                  aria-label="Hapus baris"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setSpecs((s) => [...s, { key: "", value: "" }])} className={`${btnSecondary} mt-3`}>
            <Plus className="h-4 w-4" /> Tambah baris
          </button>
        </section>
      </div>

      <aside className="space-y-6">
        <section className={`${card} p-5`}>
          <h2 className="font-semibold">Foto produk</h2>
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {/* Area drop: seret foto ke sini atau klik untuk memilih */}
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              pickFile(e.dataTransfer.files?.[0]);
            }}
            className={`relative mt-3 block w-full overflow-hidden rounded-lg text-left outline-none ring-2 transition ${
              dragging ? "ring-primary" : "ring-transparent hover:ring-primary/40"
            }`}
            aria-label="Pilih atau seret foto produk"
          >
            {preview ? (
              <div className="aspect-square w-full rounded-lg bg-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preview} alt="Pratinjau" className="h-full w-full object-contain p-[8%] mix-blend-multiply" />
              </div>
            ) : current?.image_url ? (
              <ProductImage product={current} className="aspect-square w-full" />
            ) : (
              <div className="hud-grid flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line bg-soft text-center">
                <ImagePlus className="h-8 w-8 text-accent" strokeWidth={1.5} />
                <span className="text-sm font-medium">Seret foto ke sini</span>
                <span className="text-xs text-muted">atau klik untuk memilih file</span>
              </div>
            )}
            {imageBusy && (
              <span className="absolute inset-0 flex items-center justify-center bg-surface/70">
                <LoaderCircle className="h-6 w-6 animate-spin text-accent" />
              </span>
            )}
          </button>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} disabled={imageBusy} className={`${btnSecondary} flex-1`}>
              <ImagePlus className="h-4 w-4" /> {current?.image_url || preview ? "Ganti foto" : "Pilih foto"}
            </button>
            {current?.image_url && !pendingFile && (
              <button type="button" onClick={removeImage} disabled={imageBusy} className={`${btnSecondary} text-red-600 dark:text-red-400`} title="Hapus foto">
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
          <p className="mt-2 text-xs text-muted">
            JPG/PNG/WEBP, maks. 2 MB. Foto berlatar putih atau transparan paling rapi.{" "}
            {current ? "Foto langsung tersimpan setelah dipilih." : "Foto diunggah saat produk disimpan."}
          </p>
          {err("image")}
        </section>

        <section className={`${card} space-y-3 p-5`}>
          <h2 className="font-semibold">Visibilitas</h2>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="mt-0.5 h-4 w-4 accent-primary" />
            <span>
              <b>Aktif</b>
              <span className="block text-xs text-muted">Tampil di katalog dan bisa dibeli</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} className="mt-0.5 h-4 w-4 accent-primary" />
            <span>
              <b>Produk unggulan</b>
              <span className="block text-xs text-muted">Tampil di bagian Produk Unggulan halaman Home</span>
            </span>
          </label>
        </section>

        {message && (
          <p className={`rounded-md px-3 py-2 text-sm ${message.type === "ok" ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300"}`}>
            {message.text}
          </p>
        )}

        <button type="submit" disabled={saving} className={`${btnPrimary} w-full py-3`}>
          {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {product ? "Simpan Perubahan" : "Simpan Produk"}
        </button>
      </aside>
    </form>
  );
}
