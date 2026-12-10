import type { Product } from "@/lib/types";
import { categoryIcon } from "./categoryIcon";
import Placeholder from "./Placeholder";

type Props = {
  product: Pick<Product, "name" | "image_url"> & { category?: Product["category"] };
  className?: string;
  /** Thumbnail kecil (keranjang, tabel admin) */
  compact?: boolean;
  /** Foto sedikit membesar saat kartu induk (class "group") di-hover / difokus */
  zoomOnHover?: boolean;
};

/**
 * Foto produk ditaruh di tile terang + object-contain, sehingga foto berbagai ukuran
 * tetap rapi dan latar putih foto menyatu (mix-blend-multiply) di light maupun dark mode.
 */
export default function ProductImage({ product, className = "", compact = false, zoomOnHover = false }: Props) {
  if (product.image_url) {
    return (
      <div className={`overflow-hidden rounded-lg bg-photo ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image_url}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full object-contain mix-blend-multiply ${compact ? "p-1" : "p-[8%]"} ${
            zoomOnHover ? "transition-transform duration-500 ease-out group-hover:scale-[1.06] group-focus-visible:scale-[1.06]" : ""
          }`}
        />
      </div>
    );
  }

  return <Placeholder icon={categoryIcon(product.category?.slug)} className={className} compact={compact} />;
}
