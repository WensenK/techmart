import { ImageIcon, type LucideIcon } from "lucide-react";

type Props = {
  label?: string;
  icon?: LucideIcon;
  className?: string;
  /** Tampilan kecil (thumbnail tabel/keranjang): hanya ikon */
  compact?: boolean;
};

/**
 * Tile untuk produk yang belum punya foto: grid HUD halus + ikon kategori.
 * Foto asli bisa diupload dari Dashboard Admin → Produk.
 */
export default function Placeholder({ label = "Foto belum tersedia", icon: Icon = ImageIcon, className = "", compact = false }: Props) {
  return (
    <div
      className={`hud-grid relative flex flex-col items-center justify-center overflow-hidden rounded-lg bg-soft text-center ${className}`}
      role="img"
      aria-label={label}
    >
      <span
        className={`flex items-center justify-center rounded-full bg-surface text-primary shadow-sm ring-1 ring-line ${
          compact ? "h-7 w-7" : "h-14 w-14"
        }`}
      >
        <Icon className={compact ? "h-3.5 w-3.5" : "h-6 w-6"} strokeWidth={1.75} />
      </span>
      {!compact && <span className="mt-3 px-3 text-xs text-muted">{label}</span>}
    </div>
  );
}
