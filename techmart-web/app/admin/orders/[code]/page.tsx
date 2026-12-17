"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Ban, ExternalLink, FastForward, LoaderCircle, PackageOpen, RefreshCw, Truck } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminUi";
import OrderProgress from "@/components/OrderProgress";
import StatusBadge from "@/components/StatusBadge";
import TrackingTimeline from "@/components/TrackingTimeline";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatRupiah } from "@/lib/format";
import type { Order } from "@/lib/types";
import { btnPrimary, btnSecondary, card, input, label } from "@/lib/ui";

type Action = "process" | "ship" | "advance" | "cancel" | "refresh";

export default function AdminOrderDetailPage() {
  const { code } = useParams<{ code: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resi, setResi] = useState("");

  const load = useCallback(async () => {
    setBusy("refresh");
    try {
      const res = await api<{ data: Order }>(`/admin/orders/${code}`);
      setOrder(res.data);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }, [code]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: Exclude<Action, "refresh">, confirmText?: string) => {
    if (confirmText && !confirm(confirmText)) return;
    setBusy(action);
    setError(null);
    try {
      const body = action === "ship" ? { tracking_number: resi.trim() || null } : undefined;
      const res = await api<{ data: Order }>(`/admin/orders/${code}/${action}`, { method: "POST", body });
      setOrder(res.data);
      setResi("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  if (!order) {
    return error ? (
      <p className="rounded-md bg-red-50 dark:bg-red-500/15 p-4 text-sm text-red-700 dark:text-red-300">{error}</p>
    ) : (
      <div className="flex justify-center py-20">
        <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
      </div>
    );
  }

  const trackings = order.trackings ?? [];
  const upcoming = trackings.filter((t) => new Date(t.occurred_at).getTime() > Date.now()).length;
  const viaBiteship = order.shipping_provider === "biteship";
  const spinner = (a: Action) => (busy === a ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null);

  return (
    <div className="max-w-5xl">
      <Link href="/admin/orders" className="mb-1 inline-flex items-center gap-1 py-3 text-sm text-muted sm:mb-4 sm:py-0 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Semua pesanan
      </Link>

      <PageHeader
        label={`Dibuat ${formatDate(order.created_at)}`}
        title={order.order_code}
        action={
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            <button onClick={load} disabled={busy !== null} className="rounded-md p-3.5 text-muted sm:p-2 hover:bg-soft hover:text-ink" title="Muat ulang" aria-label="Muat ulang status pesanan">
              <RefreshCw className={`h-4 w-4 ${busy === "refresh" ? "animate-spin" : ""}`} />
            </button>
          </div>
        }
      />

      {error && <p className="mb-4 rounded-md bg-red-50 dark:bg-red-500/15 p-3 text-sm text-red-700 dark:text-red-300">{error}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {/* Panel aksi sesuai status */}
          <section className={`${card} p-5`}>
            <OrderProgress status={order.status} />

            <div className="mt-5 border-t border-line pt-5">
              {order.status === "pending" && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted">Menunggu pelanggan membayar melalui Midtrans.</p>
                  <button onClick={() => run("cancel", "Batalkan pesanan ini? Stok produk akan dikembalikan.")} disabled={busy !== null} className={`${btnSecondary} text-red-600 dark:text-red-400`}>
                    {spinner("cancel") ?? <Ban className="h-4 w-4" />} Batalkan Pesanan
                  </button>
                </div>
              )}

              {order.status === "paid" && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted">Pembayaran sudah diterima. Mulai kemas pesanan.</p>
                  <button onClick={() => run("process")} disabled={busy !== null} className={btnPrimary}>
                    {spinner("process") ?? <PackageOpen className="h-4 w-4" />} Proses Pesanan
                  </button>
                </div>
              )}

              {(order.status === "paid" || order.status === "processing") && viaBiteship && (
                <div className={`flex flex-wrap items-center justify-between gap-3 ${order.status === "paid" ? "mt-5 border-t border-line pt-5" : ""}`}>
                  <p className="max-w-md text-sm text-muted">
                    Ongkir pesanan ini dari Biteship ({order.courier} {order.courier_service}). Biteship membuat order pengiriman dan nomor resi.
                  </p>
                  <button onClick={() => run("ship")} disabled={busy !== null} className={btnPrimary}>
                    {spinner("ship") ?? <Truck className="h-4 w-4" />} Kirim lewat Biteship
                  </button>
                </div>
              )}

              {(order.status === "paid" || order.status === "processing") && !viaBiteship && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    run("ship");
                  }}
                  className={order.status === "paid" ? "mt-5 border-t border-line pt-5" : ""}
                >
                  <label className={label}>Nomor resi {order.courier} (opsional)</label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={resi}
                      onChange={(e) => setResi(e.target.value.toUpperCase())}
                      placeholder="Kosongkan untuk dibuat otomatis (sandbox)"
                      className={`${input} font-mono`}
                    />
                    <button type="submit" disabled={busy !== null} className={`${btnPrimary} shrink-0`}>
                      {spinner("ship") ?? <Truck className="h-4 w-4" />} Kirim Pesanan
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-muted">
                    Setelah dikirim, simulator membuat perjalanan paket otomatis dan statusnya bergerak sendiri sampai diterima.
                  </p>
                </form>
              )}

              {order.status === "shipped" && viaBiteship && (
                <div className="space-y-3 text-sm">
                  <p>
                    Resi <b className="font-mono">{order.tracking_number}</b> · {order.courier} {order.courier_service}
                    {order.biteship_status && (
                      <> · status Biteship <b>{order.biteship_status.replaceAll("_", " ")}</b></>
                    )}
                  </p>
                  <p className="text-muted">
                    Mode testing Biteship tidak menjemput paket sungguhan. Ubah status order di dashboard Biteship, lalu tekan tombol muat ulang di atas.
                  </p>
                  <a
                    href="https://dashboard.biteship.com"
                    target="_blank"
                    rel="noreferrer"
                    className={`${btnSecondary} w-fit`}
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden /> Buka dashboard Biteship
                  </a>
                </div>
              )}

              {order.status === "shipped" && !viaBiteship && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm">
                    <p>
                      Resi <b className="font-mono">{order.tracking_number}</b> · {order.courier} {order.courier_service}
                    </p>
                    <p className="text-muted">{upcoming} event perjalanan masih terjadwal.</p>
                  </div>
                  <button onClick={() => run("advance")} disabled={busy !== null || upcoming === 0} className={btnSecondary}>
                    {spinner("advance") ?? <FastForward className="h-4 w-4" />} Majukan Tracking
                  </button>
                </div>
              )}

              {order.status === "delivered" && (
                <p className="text-sm text-muted">
                  Paket sudah sampai. Menunggu pelanggan menekan &ldquo;Pesanan Sudah Diterima&rdquo;.
                </p>
              )}
              {order.status === "completed" && <p className="text-sm text-muted">Pesanan selesai.</p>}
              {["failed", "expired", "cancelled"].includes(order.status) && (
                <p className="text-sm text-muted">Pesanan ditutup. Stok produk sudah dikembalikan.</p>
              )}
            </div>
          </section>

          <section className={`${card} p-5`}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Riwayat & Tracking</h2>
              {order.tracking_number && (
                <Link href={`/lacak?resi=${order.tracking_number}`} target="_blank" className="text-xs font-medium hover:underline">
                  Lihat halaman lacak publik ↗
                </Link>
              )}
            </div>
            <TrackingTimeline events={trackings} showUpcoming />
          </section>

          <section className={`${card} p-5`}>
            <h2 className="font-semibold">Produk</h2>
            <ul className="mt-3 divide-y divide-line text-sm">
              {order.items?.map((item) => (
                <li key={item.id} className="flex justify-between gap-4 py-3">
                  <div>
                    <p className="font-medium">{item.product_name}</p>
                    <p className="text-xs text-muted">SKU {item.product_sku} · {item.quantity} × {formatRupiah(item.price)}</p>
                  </div>
                  <span className="shrink-0 font-semibold">{formatRupiah(item.subtotal)}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-1.5 border-t border-line pt-3 text-sm">
              <Row label="Subtotal" value={formatRupiah(order.subtotal)} />
              <Row label="Ongkir" value={formatRupiah(order.shipping_cost)} />
              <div className="flex justify-between pt-1 font-bold">
                <span>Total</span>
                <span>{formatRupiah(order.total)}</span>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className={`${card} p-5 text-sm`}>
            <h2 className="font-semibold">Pelanggan</h2>
            <p className="mt-3 font-medium">{order.user?.name}</p>
            <p className="text-muted">{order.user?.email}</p>
            {order.user?.phone && <p className="text-muted">{order.user.phone}</p>}
          </section>

          <section className={`${card} p-5 text-sm`}>
            <h2 className="font-semibold">Alamat Pengiriman</h2>
            <p className="mt-3 font-medium">{order.shipping_name}</p>
            <p className="text-muted">{order.shipping_phone}</p>
            <p className="mt-1 text-muted">
              {order.shipping_address}, {order.shipping_city} {order.shipping_postal_code}
            </p>
            {order.notes && <p className="mt-2 rounded-md bg-soft p-2 text-xs">Catatan: {order.notes}</p>}
          </section>

          <section className={`${card} space-y-1.5 p-5 text-sm`}>
            <h2 className="mb-2 font-semibold">Pembayaran</h2>
            <Row label="Metode" value={order.payment_type?.replaceAll("_", " ") ?? "-"} />
            <Row label="Dibayar" value={order.paid_at ? formatDate(order.paid_at) : "-"} />
            <Row label="Dikirim" value={order.shipped_at ? formatDate(order.shipped_at) : "-"} />
            <Row label="Sampai" value={order.delivered_at ? formatDate(order.delivered_at) : "-"} />
          </section>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium capitalize">{value}</span>
    </div>
  );
}
