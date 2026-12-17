"use client";

import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { eyebrow } from "@/lib/ui";

/** Judul halaman admin + aksi di kanan */
export function PageHeader({
  label,
  title,
  description,
  action,
}: {
  label: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className={eyebrow}>{label}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Pager({
  page,
  lastPage,
  total,
  onChange,
}: {
  page: number;
  lastPage: number;
  total: number;
  onChange: (page: number) => void;
}) {
  if (lastPage <= 1) return <p className="mt-4 text-sm text-muted">{total} data</p>;

  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <span className="text-muted">
        Halaman {page} dari {lastPage} · {total} data
      </span>
      <div className="flex gap-1">
        <button
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="rounded-md border border-line bg-surface p-3.5 hover:bg-soft disabled:opacity-40 sm:p-2"
          aria-label="Sebelumnya"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          disabled={page >= lastPage}
          onClick={() => onChange(page + 1)}
          className="rounded-md border border-line bg-surface p-3.5 hover:bg-soft disabled:opacity-40 sm:p-2"
          aria-label="Berikutnya"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function LoadingRow({ cols }: { cols: number }) {
  return (
    <tr>
      <td colSpan={cols} className="py-12 text-center">
        <LoaderCircle className="mx-auto h-5 w-5 animate-spin text-muted" />
      </td>
    </tr>
  );
}

export function EmptyRow({ cols, text }: { cols: number; text: string }) {
  return (
    <tr>
      <td colSpan={cols} className="py-12 text-center text-sm text-muted">
        {text}
      </td>
    </tr>
  );
}

export const th = "px-4 py-3 text-left text-xs font-medium text-muted";
export const td = "px-4 py-3 align-middle";
