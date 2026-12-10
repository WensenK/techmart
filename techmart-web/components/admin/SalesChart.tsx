"use client";

import { useState } from "react";
import { formatCompactRupiah, formatRupiah, formatShortDate } from "@/lib/format";

type Point = { date: string; revenue: number; orders: number };

/**
 * Bar chart pendapatan harian (satu seri → satu warna, tanpa legend; judul menamai seri).
 * Hover/fokus pada batang menampilkan tooltip; tabel angka tersedia untuk aksesibilitas.
 */
export default function SalesChart({ data }: { data: Point[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const ticks = [1, 0.5, 0];

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <button onClick={() => setShowTable((s) => !s)} className="text-xs font-medium text-muted hover:text-ink">
          {showTable ? "Tampilkan grafik" : "Tampilkan tabel"}
        </button>
      </div>

      {showTable ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-2 font-medium">Tanggal</th>
              <th className="py-2 text-right font-medium">Pesanan</th>
              <th className="py-2 text-right font-medium">Pendapatan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.map((d) => (
              <tr key={d.date}>
                <td className="py-2">{formatShortDate(d.date)}</td>
                <td className="py-2 text-right">{d.orders}</td>
                <td className="py-2 text-right font-medium">{formatRupiah(d.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="flex gap-3">
          {/* Sumbu Y (resesif) */}
          <div className="flex h-48 flex-col justify-between pb-0 text-right text-[11px] text-muted">
            {ticks.map((t) => (
              <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
                {formatCompactRupiah(Math.round(max * t))}
              </span>
            ))}
          </div>

          <div className="flex-1">
            <div className="relative h-48">
              {/* Garis grid */}
              {ticks.map((t) => (
                <div key={t} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${t * 100}%` }} />
              ))}

              <div className="absolute inset-0 flex items-end gap-2">
                {data.map((d, i) => {
                  const h = (d.revenue / max) * 100;
                  return (
                    <div
                      key={d.date}
                      className="relative flex h-full flex-1 cursor-default items-end justify-center outline-none"
                      onMouseEnter={() => setActive(i)}
                      onMouseLeave={() => setActive(null)}
                      onFocus={() => setActive(i)}
                      onBlur={() => setActive(null)}
                      tabIndex={0}
                      aria-label={`${formatShortDate(d.date)}: ${formatRupiah(d.revenue)}, ${d.orders} pesanan`}
                    >
                      <div
                        className={`w-full max-w-10 rounded-t transition-opacity ${
                          active !== null && active !== i ? "opacity-40" : ""
                        } ${d.revenue > 0 ? "bg-primary" : "bg-line"}`}
                        style={{ height: d.revenue > 0 ? `${Math.max(h, 2)}%` : "2px" }}
                      />
                      {active === i && (
                        <div className="pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-md border border-line bg-surface px-3 py-2 text-xs shadow-lg">
                          <p className="font-semibold">{formatShortDate(d.date)}</p>
                          <p className="text-ink">{formatRupiah(d.revenue)}</p>
                          <p className="text-muted">{d.orders} pesanan</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Sumbu X */}
            <div className="mt-2 flex gap-2">
              {data.map((d) => (
                <span key={d.date} className="flex-1 text-center text-[11px] text-muted">
                  {formatShortDate(d.date)}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
