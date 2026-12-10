import { ImageIcon, Keyboard, Laptop, Smartphone, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  laptop: Laptop,
  smartphone: Smartphone,
  aksesoris: Keyboard,
  keyboard: Keyboard,
};

/** Terima slug kategori atau nama ikon dari backend. */
export function categoryIcon(key?: string | null): LucideIcon {
  return (key && ICONS[key]) || ImageIcon;
}
