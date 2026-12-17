import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { discountPercent, formatRupiah } from "@/lib/format";
import type { Product } from "@/lib/types";
import ProductImage from "./ProductImage";

export default function ProductCard({ product }: { product: Product }) {
  const discount = discountPercent(product.price, product.compare_price);
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= 5;

  return (
    <Link
      href={`/products/${product.slug}`}
      className={`group relative flex flex-col rounded-xl border border-line bg-surface p-2 outline-none sm:p-3 transition duration-200 ease-out ${
        soldOut
          ? "hover:border-muted/40 focus-visible:border-primary"
          : // Terangkat + bingkai & bayangan hijau tipis saat di-hover atau difokus keyboard (penanda kartu aktif)
            "hover:-translate-y-1 hover:border-primary/70 hover:shadow-[0_18px_40px_-18px_var(--primary)] focus-visible:-translate-y-1 focus-visible:border-primary focus-visible:shadow-[0_18px_40px_-18px_var(--primary)]"
      }`}
    >
      <div className="relative overflow-hidden rounded-lg">
        <ProductImage
          product={product}
          zoomOnHover={!soldOut}
          className={`aspect-square w-full ${soldOut ? "opacity-50 grayscale" : ""}`}
        />

        {discount && !soldOut && (
          <span className="chamfer absolute left-0 top-3 bg-primary px-2.5 py-1 font-display text-xs font-bold text-primary-fg">
            -{discount}%
          </span>
        )}

        {soldOut ? (
          <span className="absolute inset-x-3 bottom-3 rounded-md bg-surface/90 py-1.5 text-center text-xs font-semibold text-red-600 dark:text-red-400">
            Stok habis
          </span>
        ) : (
          // Ajakan kecil yang muncul dari bawah saat hover
          <span className="chamfer absolute bottom-3 right-3 flex translate-y-2 items-center gap-1.5 bg-primary px-3 py-1.5 text-xs font-semibold text-primary-fg opacity-0 transition duration-200 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
            Lihat detail <ArrowRight className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-1 flex-col px-1">
        <span className="text-xs text-muted">{product.brand}</span>
        <h3
          className={`mt-0.5 line-clamp-2 font-sans text-sm font-semibold leading-snug transition-colors ${
            soldOut ? "text-muted" : "text-ink group-hover:text-accent"
          }`}
        >
          {product.name}
        </h3>
        <div className="mt-auto pt-3">
          <p className={`font-display text-base font-bold leading-none sm:text-lg ${soldOut ? "text-muted" : "text-ink"}`}>
            {formatRupiah(product.price)}
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 text-xs">
            {discount && !soldOut ? (
              <span className="text-muted line-through">{formatRupiah(product.compare_price!)}</span>
            ) : (
              <span />
            )}
            {lowStock && <span className="text-amber-600 dark:text-amber-400">Sisa {product.stock}</span>}
          </div>
        </div>
      </div>
    </Link>
  );
}
