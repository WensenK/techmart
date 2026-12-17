import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Truck } from "lucide-react";
import AddToCart from "@/components/AddToCart";
import ProductCard from "@/components/ProductCard";
import ProductImage from "@/components/ProductImage";
import { serverGet } from "@/lib/api";
import { discountPercent, formatRupiah } from "@/lib/format";
import type { Product } from "@/lib/types";
import { card } from "@/lib/ui";

type Params = Promise<{ slug: string }>;

async function getProduct(slug: string) {
  return serverGet<{ data: Product; related: Product[] }>(`/products/${encodeURIComponent(slug)}`);
}

export async function generateMetadata({ params }: { params: Params }) {
  const { slug } = await params;
  const res = await getProduct(slug);
  return { title: res ? `${res.data.name} · TechMart` : "Produk tidak ditemukan · TechMart" };
}

export default async function ProductDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const res = await getProduct(slug);
  if (!res) notFound();

  const { data: product, related } = res;
  const discount = discountPercent(product.price, product.compare_price);

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-1 text-sm text-muted">
        <Link href="/" className="hover:text-ink">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        {product.category && (
          <>
            <Link href={`/products?category=${product.category.slug}`} className="hover:text-ink">
              {product.category.name}
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
          </>
        )}
        <span className="text-ink">{product.name}</span>
      </nav>

      <section className={`${card} grid grid-cols-1 gap-6 p-4 sm:gap-8 sm:p-8 lg:grid-cols-2`}>
        <ProductImage product={product} className="aspect-square w-full" />

        <div className="flex min-w-0 flex-col">
          <span className="text-sm text-muted">
            {product.brand} · SKU {product.sku}
          </span>
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-4xl">{product.name}</h1>
          {product.short_description && <p className="mt-2 text-muted">{product.short_description}</p>}

          <div className="mt-5 flex flex-wrap items-end gap-x-3 gap-y-1">
            <span className="font-display text-3xl font-bold sm:text-4xl">{formatRupiah(product.price)}</span>
            {discount && (
              <>
                <span className="pb-1 text-sm text-muted line-through">{formatRupiah(product.compare_price!)}</span>
                <span className="chamfer mb-1 bg-primary px-2.5 py-1 font-display text-xs font-bold text-primary-fg">-{discount}%</span>
              </>
            )}
          </div>

          <div className="my-6 h-px bg-line" />
          <AddToCart product={product} />

          <div className="mt-6 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-md bg-soft px-3 py-2.5">
              <ShieldCheck className="h-4 w-4 text-accent" /> Garansi resmi distributor
            </div>
            <div className="flex items-center gap-2 rounded-md bg-soft px-3 py-2.5">
              <Truck className="h-4 w-4 text-accent" /> Dikirim ke seluruh Indonesia
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className={`${card} p-5 sm:p-6`}>
          <h2 className="text-lg font-semibold">Spesifikasi</h2>
          <dl className="mt-4 divide-y divide-line text-sm">
            {Object.entries(product.specs ?? {}).map(([key, value]) => (
              <div key={key} className="grid grid-cols-[110px_minmax(0,1fr)] sm:grid-cols-[140px_1fr] gap-4 py-2.5">
                <dt className="text-muted">{key}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[110px_minmax(0,1fr)] sm:grid-cols-[140px_1fr] gap-4 py-2.5">
              <dt className="text-muted">Berat kirim</dt>
              <dd className="font-medium">{(product.weight / 1000).toLocaleString("id-ID")} kg</dd>
            </div>
          </dl>
        </div>
        <div className={`${card} p-5 sm:p-6`}>
          <h2 className="text-lg font-semibold">Deskripsi</h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-muted">{product.description}</p>
        </div>
      </section>

      {related.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold">Produk serupa</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={{ ...p, category: product.category }} />)}
          </div>
        </section>
      )}
    </div>
  );
}
