import Link from "next/link";
import { SearchX } from "lucide-react";
import CatalogFilters, { FilterPanel } from "@/components/CatalogFilters";
import ProductCard from "@/components/ProductCard";
import SortSelect from "@/components/SortSelect";
import { serverGet } from "@/lib/api";
import type { Category, Paginated, Product } from "@/lib/types";
import { eyebrow } from "@/lib/ui";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const ALLOWED = ["q", "category", "brand", "min_price", "max_price", "in_stock", "sort", "page"];

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;

  // Ambil hanya parameter yang dikenal, sebagai string
  const current: Record<string, string> = {};
  for (const key of ALLOWED) {
    const v = raw[key];
    if (typeof v === "string" && v !== "") current[key] = v;
  }

  const qs = new URLSearchParams(current).toString();
  const brandQs = current.category ? `?category=${encodeURIComponent(current.category)}` : "";

  const [products, categories, brands] = await Promise.all([
    serverGet<Paginated<Product>>(`/products?per_page=12&${qs}`),
    serverGet<{ data: Category[] }>("/categories"),
    serverGet<{ data: string[] }>(`/products/brands${brandQs}`),
  ]);

  const activeCategory = categories?.data.find((c) => c.slug === current.category);
  const title = activeCategory?.name ?? "Semua Produk";

  const activeFilters = ["category", "brand", "in_stock"].filter((k) => current[k]).length + (current.min_price || current.max_price ? 1 : 0);

  return (
    <div>
      <p className={eyebrow}>Katalog Produk</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">
        {current.q ? <>Hasil pencarian &ldquo;{current.q}&rdquo;</> : title}
      </h1>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:gap-6 lg:grid-cols-[260px_1fr]">
        <FilterPanel active={activeFilters} total={products?.total ?? 0}>
          <CatalogFilters key={qs} categories={categories?.data ?? []} brands={brands?.data ?? []} current={current} />
        </FilterPanel>

        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              {products ? (
                <>
                  Menampilkan <b className="text-ink">{products.from ?? 0}-{products.to ?? 0}</b> dari{" "}
                  <b className="text-ink">{products.total}</b> produk
                </>
              ) : (
                "Tidak dapat memuat produk. Pastikan backend berjalan."
              )}
            </p>
            <SortSelect current={current} />
          </div>

          {products && products.data.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-surface p-12 text-center">
              <SearchX className="mx-auto h-8 w-8 text-muted" />
              <p className="mt-3 font-semibold">Produk tidak ditemukan</p>
              <p className="text-sm text-muted">Coba kata kunci lain atau reset filter.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
              {products?.data.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}

          {products && products.last_page > 1 && (
            <Pagination current={current} page={products.current_page} last={products.last_page} />
          )}
        </div>
      </div>
    </div>
  );
}

function Pagination({ current, page, last }: { current: Record<string, string>; page: number; last: number }) {
  const href = (p: number) => {
    const params = new URLSearchParams(current);
    params.set("page", String(p));
    return `/products?${params.toString()}`;
  };

  return (
    <nav className="mt-8 flex flex-wrap justify-center gap-1">
      {Array.from({ length: last }, (_, i) => i + 1).map((p) => (
        <Link
          key={p}
          href={href(p)}
          className={`flex h-11 min-w-11 items-center justify-center rounded-md px-3 text-sm font-medium sm:h-9 sm:min-w-9 ${
            p === page ? "bg-primary text-primary-fg" : "border border-line bg-surface hover:bg-soft"
          }`}
        >
          {p}
        </Link>
      ))}
    </nav>
  );
}
