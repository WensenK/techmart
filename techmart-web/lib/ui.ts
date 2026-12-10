// Kelas Tailwind yang dipakai berulang. Semua warna memakai token tema (light/dark).
export const card = "rounded-xl border border-line bg-surface";

// Tombol utama: sudut terpotong ala HUD. Focus ring dibuat di dalam (outline negatif)
// karena clip-path memotong outline luar.
export const btnPrimary =
  "chamfer inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap bg-primary px-5 py-2.5 text-sm font-semibold text-primary-fg transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-primary-fg disabled:cursor-not-allowed disabled:opacity-50";

export const btnSecondary =
  "inline-flex items-center justify-center gap-2 rounded-md bg-soft px-4 py-2.5 text-sm font-medium text-ink transition hover:bg-soft-strong disabled:cursor-not-allowed disabled:opacity-50";

export const input =
  "w-full rounded-md border border-transparent bg-soft px-4 py-2.5 text-sm text-ink placeholder:text-muted outline-none transition focus:border-primary/50 focus:bg-surface";

export const label = "mb-1.5 block text-sm font-medium text-ink";

// Penanda bagian: huruf biasa (bukan kapital semua) dengan garis aksen pendek
export const eyebrow =
  "flex items-center gap-2 text-xs font-medium text-muted before:h-px before:w-5 before:bg-primary";
