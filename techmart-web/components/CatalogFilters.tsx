"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Category } from "@/lib/types";
import { btnPrimary, btnSecondary, card, input } from "@/lib/ui";

type Props = {
  categories: Category[];
  brands: string[];
  current: Record<string, string>; // query string saat ini
};

/** Membangun URL /products dengan parameter baru; reset ke halaman 1. */
export function buildUrl(current: Record<string, string>, changes: Record<string, string | null>) {
  const params = new URLSearchParams(current);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === "") params.delete(key);
    else params.set(key, value);
  }
  params.delete("page");
  const qs = params.toString();
  return qs ? `/products?${qs}` : "/products";
}

export default function CatalogFilters({ categories, brands, current }: Props) {
  const router = useRouter();
  const selectedBrands = (current.brand ?? "").split(",").filter(Boolean);
  const [minPrice, setMinPrice] = useState(current.min_price ?? "");
  const [maxPrice, setMaxPrice] = useState(current.max_price ?? "");

  const go = (changes: Record<string, string | null>) => router.push(buildUrl(current, changes));

  const toggleBrand = (brand: string) => {
    const next = selectedBrands.includes(brand)
      ? selectedBrands.filter((b) => b !== brand)
      : [...selectedBrands, brand];
    go({ brand: next.join(",") || null });
  };

  return (
    <aside className={`${card} h-fit space-y-6 p-5`}>
      <div>
        <p className="mb-2 text-sm font-semibold">Kategori</p>
        <div className="space-y-1">
          <FilterOption active={!current.category} onClick={() => go({ category: null, brand: null })}>
            Semua Kategori
          </FilterOption>
          {categories.map((c) => (
            <FilterOption key={c.id} active={current.category === c.slug} onClick={() => go({ category: c.slug, brand: null })}>
              {c.name}
              <span className="ml-auto text-xs text-muted">{c.products_count}</span>
            </FilterOption>
          ))}
        </div>
      </div>

      {brands.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-semibold">Merek</p>
          <div className="space-y-2">
            {brands.map((b) => (
              <label key={b} className="flex cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedBrands.includes(b)}
                  onChange={() => toggleBrand(b)}
                  className="h-4 w-4 accent-primary"
                />
                {b}
              </label>
            ))}
          </div>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          go({ min_price: minPrice || null, max_price: maxPrice || null });
        }}
      >
        <p className="mb-2 text-sm font-semibold">Rentang Harga (Rp)</p>
        <div className="space-y-2">
          <input type="number" min={0} placeholder="Harga minimum" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} className={input} />
          <input type="number" min={0} placeholder="Harga maksimum" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className={input} />
          <button type="submit" className={`${btnSecondary} w-full`}>Terapkan Harga</button>
        </div>
      </form>

      <label className="flex cursor-pointer items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={current.in_stock === "1"}
          onChange={(e) => go({ in_stock: e.target.checked ? "1" : null })}
          className="h-4 w-4 accent-primary"
        />
        Hanya yang tersedia
      </label>

      <button
        type="button"
        onClick={() => {
          setMinPrice("");
          setMaxPrice("");
          router.push(current.q ? `/products?q=${encodeURIComponent(current.q)}` : "/products");
        }}
        className={`${btnPrimary} w-full`}
      >
        Reset Filter
      </button>
    </aside>
  );
}

function FilterOption({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center rounded-md px-3 py-2 text-left text-sm transition ${
        active ? "bg-primary text-primary-fg" : "hover:bg-soft"
      }`}
    >
      {children}
    </button>
  );
}
