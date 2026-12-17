import Link from "next/link";
import { ArrowRight, ChevronRight, CreditCard, ShieldCheck, Truck } from "lucide-react";
import { categoryIcon } from "@/components/categoryIcon";
import ProductCard from "@/components/ProductCard";
import ProductImage from "@/components/ProductImage";
import { serverGet } from "@/lib/api";
import { discountPercent, formatRupiah } from "@/lib/format";
import type { Category, Paginated, Product } from "@/lib/types";
import { btnPrimary, btnSecondary, eyebrow } from "@/lib/ui";

const TRUST = [
  { icon: ShieldCheck, text: "Garansi resmi distributor" },
  { icon: Truck, text: "Packing aman & asuransi" },
  { icon: CreditCard, text: "Bayar aman via Midtrans" },
];

export default async function HomePage() {
  const [categories, featured] = await Promise.all([
    serverGet<{ data: Category[] }>("/categories"),
    serverGet<Paginated<Product>>("/products?featured=1&per_page=9"),
  ]);

  const products = featured?.data ?? [];
  // Produk sorotan di hero: unggulan pertama yang masih ada stok
  const spotlight = products.find((p) => p.stock > 0) ?? products[0];
  const rest = products.filter((p) => p.id !== spotlight?.id).slice(0, 8);
  // Tampilkan kelipatan 4 agar baris grid desktop selalu penuh
  const grid = rest.length >= 4 ? rest.slice(0, Math.floor(rest.length / 4) * 4) : rest;

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Hero */}
      <section className="grid grid-cols-1 items-center gap-10 pt-2 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className={eyebrow}>Laptop, smartphone & gaming gear bergaransi resmi</p>
          <h1 className="mt-4 text-4xl font-bold leading-[1.05] sm:text-5xl xl:text-6xl">
            Upgrade setup-mu.
            <br />
            Main tanpa lag.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted">
            Dari laptop gaming sampai mouse esports, semua original dan dikirim aman ke seluruh Indonesia. Pantau paketmu
            sampai tiba di depan pintu.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/products" className={`${btnPrimary} px-6 py-3`}>
              Belanja sekarang <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/lacak" className={`${btnSecondary} px-5 py-3`}>
              Lacak paket
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted">
            {TRUST.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-accent" /> {text}
              </li>
            ))}
          </ul>
        </div>

        {spotlight ? <SpotlightPanel product={spotlight} /> : <BackendOffline />}
      </section>

      {/* Kategori */}
      <section id="kategori" className="scroll-mt-32">
        <h2 className="text-2xl font-bold sm:text-3xl">Belanja per kategori</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {(categories?.data ?? []).map((cat) => {
            const Icon = categoryIcon(cat.icon ?? cat.slug);
            return (
              <Link
                key={cat.id}
                href={`/products?category=${cat.slug}`}
                className="group relative flex items-center gap-4 overflow-hidden rounded-xl border border-line bg-surface p-5 transition-colors hover:border-primary/60"
              >
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-soft text-accent">
                  <Icon className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-lg font-semibold">{cat.name}</p>
                  <p className="truncate text-sm text-muted">{cat.description}</p>
                  <p className="mt-1 text-xs text-muted">{cat.products_count ?? 0} produk</p>
                </div>
                <ChevronRight className="h-5 w-5 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
                <Icon className="pointer-events-none absolute -bottom-6 -right-4 h-28 w-28 text-accent opacity-[0.06]" aria-hidden />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Produk unggulan */}
      {grid.length > 0 && (
        <section>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold sm:text-3xl">Pilihan minggu ini</h2>
            <Link href="/products" className="flex shrink-0 items-center gap-1 py-2 text-sm font-medium text-accent hover:underline">
              Lihat semua<span className="hidden sm:inline"> produk</span> <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {grid.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/** Panel HUD: "spec readout" produk sorotan */
function SpotlightPanel({ product }: { product: Product }) {
  const specs = Object.entries(product.specs ?? {}).slice(0, 4);
  const discount = discountPercent(product.price, product.compare_price);

  return (
    // Bingkai aksen 1px mengikuti sudut terpotong
    <div className="chamfer-lg bg-primary/50 p-px">
      <div className="chamfer-lg hud-grid bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-muted">Produk sorotan</span>
          <span className="flex items-center gap-1.5 text-muted">
            <span className="h-2 w-2 rounded-full bg-signal" aria-hidden />
            {product.stock > 0 ? `Ready ${product.stock} unit` : "Stok habis"}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-[1fr_1.1fr] sm:items-center">
          <ProductImage product={product} className="mx-auto aspect-square w-full max-w-64 sm:max-w-none" />

          <div>
            <p className="text-sm text-muted">{product.brand}</p>
            <h2 className="mt-0.5 text-2xl font-bold leading-tight">{product.name}</h2>

            {specs.length > 0 && (
              <dl className="mt-4 space-y-2 text-sm">
                {specs.map(([key, value]) => (
                  <div key={key} className="flex items-baseline gap-2">
                    <dt className="shrink-0 text-muted">{key}</dt>
                    <span className="mb-1 flex-1 border-b border-dotted border-line" aria-hidden />
                    <dd className="max-w-[60%] text-right font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-display text-2xl font-bold leading-none">{formatRupiah(product.price)}</p>
                {discount && (
                  <p className="mt-1 text-xs text-muted">
                    <span className="line-through">{formatRupiah(product.compare_price!)}</span> · hemat {discount}%
                  </p>
                )}
              </div>
              <Link href={`/products/${product.slug}`} className={btnPrimary}>
                Lihat detail
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function BackendOffline() {
  return (
    <div className="rounded-xl border border-dashed border-line p-8 text-center text-sm text-muted">
      Data produk belum bisa dimuat. Tunggu sekitar satu menit, lalu muat ulang halaman ini.
    </div>
  );
}
