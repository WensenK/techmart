"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { LoaderCircle, PackageSearch, Search } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import TrackingTimeline from "@/components/TrackingTimeline";
import { ApiError, api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import type { TrackingInfo } from "@/lib/types";
import { btnPrimary, card, eyebrow, input } from "@/lib/ui";

function TrackForm() {
  const router = useRouter();
  const params = useSearchParams();
  const resiParam = params.get("resi") ?? "";

  const [resi, setResi] = useState(resiParam);
  const [info, setInfo] = useState<TrackingInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback(async (value: string) => {
    if (!value) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api<{ data: TrackingInfo }>(`/tracking/${encodeURIComponent(value)}`);
      setInfo(res.data);
    } catch (err) {
      setInfo(null);
      setError(err instanceof ApiError && err.status === 404 ? "Nomor resi tidak ditemukan." : errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  // Lacak otomatis jika resi ada di URL (?resi=...)
  useEffect(() => {
    lookup(resiParam);
  }, [resiParam, lookup]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = resi.trim().toUpperCase();
    if (!value) return;
    if (value === resiParam) lookup(value);
    else router.push(`/lacak?resi=${encodeURIComponent(value)}`);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <p className={eyebrow}>Lacak Paket</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">Lacak Pengiriman</h1>
      <p className="text-sm text-muted">Masukkan nomor resi dari halaman pesanan Anda.</p>

      <form onSubmit={submit} className="mt-5 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={resi}
            onChange={(e) => setResi(e.target.value)}
            placeholder="Contoh: JNESBX123456789"
            className={`${input} pl-9 font-mono uppercase`}
          />
        </div>
        <button type="submit" disabled={loading} className={btnPrimary}>
          {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Lacak"}
        </button>
      </form>

      {error && <p className="mt-4 rounded-md bg-red-50 dark:bg-red-500/15 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</p>}

      {info && (
        <div className={`${card} mt-6 p-4 sm:p-6`}>
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
            <div>
              <p className="break-all font-mono text-lg font-bold">{info.tracking_number}</p>
              <p className="text-sm text-muted">
                {info.courier} {info.courier_service} · Tujuan {info.destination_city} · Penerima {info.receiver}
              </p>
              {info.shipped_at && <p className="text-xs text-muted">Dikirim {formatDate(info.shipped_at)}</p>}
            </div>
            <StatusBadge status={info.status} />
          </div>
          <div className="mt-5">
            <TrackingTimeline events={info.events} />
          </div>
        </div>
      )}

      {!info && !error && !loading && (
        <div className="mt-10 text-center text-muted">
          <PackageSearch className="mx-auto h-10 w-10" />
          <p className="mt-2 text-sm">Riwayat perjalanan paket akan tampil di sini.</p>
        </div>
      )}
    </div>
  );
}

export default function LacakPage() {
  return (
    <Suspense>
      <TrackForm />
    </Suspense>
  );
}
