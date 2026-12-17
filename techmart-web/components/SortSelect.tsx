"use client";

import { useRouter } from "next/navigation";
import { buildUrl } from "./CatalogFilters";

const OPTIONS = [
  { value: "newest", label: "Terbaru" },
  { value: "price_asc", label: "Harga Terendah" },
  { value: "price_desc", label: "Harga Tertinggi" },
  { value: "name", label: "Nama A-Z" },
];

export default function SortSelect({ current }: { current: Record<string, string> }) {
  const router = useRouter();

  return (
    <select
      value={current.sort ?? "newest"}
      onChange={(e) => router.push(buildUrl(current, { sort: e.target.value === "newest" ? null : e.target.value }))}
      className="w-full rounded-md border border-line bg-surface px-3 py-2.5 text-base sm:w-auto sm:py-2 sm:text-sm outline-none"
    >
      {OPTIONS.map((o) => (
        <option key={o.value} value={o.value}>
          Urutkan: {o.label}
        </option>
      ))}
    </select>
  );
}
