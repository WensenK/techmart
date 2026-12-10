import type { OrderStatus } from "@/lib/types";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Menunggu Pembayaran",
  paid: "Lunas",
  processing: "Dikemas",
  shipped: "Dikirim",
  delivered: "Sampai Tujuan",
  completed: "Selesai",
  failed: "Pembayaran Gagal",
  expired: "Kedaluwarsa",
  cancelled: "Dibatalkan",
};

const STYLE: Record<OrderStatus, string> = {
  pending: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 ring-amber-200 dark:ring-amber-500/30",
  paid: "bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 ring-sky-200 dark:ring-sky-500/30",
  processing: "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 ring-indigo-200 dark:ring-indigo-500/30",
  shipped: "bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 ring-violet-200 dark:ring-violet-500/30",
  delivered: "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-emerald-200 dark:ring-emerald-500/30",
  completed: "bg-emerald-100 dark:bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 ring-emerald-300 dark:ring-emerald-500/30",
  failed: "bg-red-50 dark:bg-red-500/15 text-red-700 dark:text-red-300 ring-red-200 dark:ring-red-500/30",
  expired: "bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 ring-neutral-200 dark:ring-white/15",
  cancelled: "bg-neutral-100 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 ring-neutral-200 dark:ring-white/15",
};

export default function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${
        STYLE[status] ?? "bg-soft text-ink ring-line"
      }`}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}
