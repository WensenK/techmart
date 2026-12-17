"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeftRight, CircleCheck, Clock, Copy, CreditCard, LoaderCircle, PackageCheck, RefreshCw, Truck } from "lucide-react";
import LoginRequired from "@/components/LoginRequired";
import OrderProgress from "@/components/OrderProgress";
import StatusBadge from "@/components/StatusBadge";
import TrackingTimeline from "@/components/TrackingTimeline";
import { useAuth } from "@/context/AuthContext";
import { api, errorMessage } from "@/lib/api";
import { formatDate, formatRupiah } from "@/lib/format";
import { paySnap } from "@/lib/snap";
import type { Order, OrderStatus } from "@/lib/types";
import { btnPrimary, btnSecondary, card } from "@/lib/ui";

const HEADLINE: Record<OrderStatus, string> = {
  pending: "Menunggu pembayaran",
  paid: "Pembayaran berhasil, terima kasih!",
  processing: "Pesanan sedang dikemas",
  shipped: "Pesanan sedang dalam perjalanan",
  delivered: "Pesanan sudah sampai tujuan",
  completed: "Pesanan selesai",
  failed: "Pembayaran gagal",
  expired: "Batas waktu pembayaran habis",
  cancelled: "Pesanan dibatalkan",
};

export default function OrderDetailPage() {
  const { code } = useParams<{ code: string }>();
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sinkronkan status pembayaran (Midtrans) + pengiriman (simulator) lalu tampilkan
  const sync = useCallback(async () => {
    setBusy(true);
    try {
      const res = await api<{ data: Order }>(`/orders/${code}/check-status`, { method: "POST" });
      setOrder(res.data);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }, [code]);

  useEffect(() => {
    if (user) sync();
  }, [user, sync]);

  // Selama paket dikirim, perbarui otomatis tiap 30 detik
  const status = order?.status;
  useEffect(() => {
    if (status !== "shipped") return;
    const id = setInterval(sync, 30_000);
    return () => clearInterval(id);
  }, [status, sync]);

  const pay = async () => {
    if (!order?.snap_token) return;
    await paySnap(order.snap_token).catch(() => setError("Gagal memuat Midtrans Snap."));
    await sync();
  };

  const changePayment = async () => {
    if (!confirm("Ganti metode pembayaran? Nomor virtual account atau QR yang lama tidak bisa dipakai lagi.")) return;
    setBusy(true);
    try {
      const { data } = await api<{ data: Order }>(`/orders/${code}/change-payment`, { method: "POST" });
      setOrder(data);
      setError(null);
      if (data.status !== "pending" || !data.snap_token) return;
      await paySnap(data.snap_token);
      await sync();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const confirmReceived = async () => {
    if (!confirm("Konfirmasi bahwa pesanan sudah Anda terima dengan baik?")) return;
    setBusy(true);
    try {
      const res = await api<{ data: Order }>(`/orders/${code}/complete`, { method: "POST" });
      setOrder(res.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const copyResi = async () => {
    if (!order?.tracking_number) return;
    await navigator.clipboard.writeText(order.tracking_number).catch(() => null);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (authLoading) return <Spinner />;
  if (!user) return <LoginRequired redirect={`/orders/${code}`} message="Masuk untuk melihat detail pesanan." />;
  if (error && !order) return <p className="rounded-md bg-red-50 dark:bg-red-500/15 p-4 text-sm text-red-700 dark:text-red-300">{error}</p>;
  if (!order) return <Spinner />;

  const good = ["paid", "processing", "shipped", "delivered", "completed"].includes(order.status);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Ringkasan status */}
      <div className={`${card} p-4 sm:p-6`}>
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-soft">
            {order.status === "completed" || order.status === "delivered" ? (
              <CircleCheck className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            ) : order.status === "shipped" ? (
              <Truck className="h-6 w-6" />
            ) : (
              <Clock className="h-6 w-6" />
            )}
          </div>
          <h1 className="mt-3 text-xl font-bold">{HEADLINE[order.status]}</h1>
          <p className="mt-1 text-sm text-muted">
            No. Pesanan <b className="text-ink">{order.order_code}</b> · {formatDate(order.created_at)}
          </p>
          <div className="mt-3">
            <StatusBadge status={order.status} />
          </div>
        </div>

        {good && (
          <div className="mt-6">
            <OrderProgress status={order.status} />
          </div>
        )}

        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          {order.status === "pending" && (
            <>
              <button onClick={pay} disabled={busy} className={btnPrimary}>
                <CreditCard className="h-4 w-4" /> Bayar Sekarang
              </button>
              <button onClick={changePayment} disabled={busy} className={btnSecondary}>
                <ArrowLeftRight className="h-4 w-4" /> Ganti Metode Pembayaran
              </button>
            </>
          )}
          {order.status === "delivered" && (
            <button onClick={confirmReceived} disabled={busy} className={btnPrimary}>
              <PackageCheck className="h-4 w-4" /> Pesanan Sudah Diterima
            </button>
          )}
          {["pending", "paid", "processing", "shipped"].includes(order.status) && (
            <button onClick={sync} disabled={busy} className={btnSecondary}>
              <RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} /> Perbarui Status
            </button>
          )}
        </div>
        {error && <p className="mt-3 text-center text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>

      {/* Pengiriman & tracking */}
      <div className={`${card} p-4 sm:p-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Pengiriman</h2>
            <p className="mt-1 text-sm text-muted">
              {order.courier} {order.courier_service}
            </p>
          </div>
          {order.tracking_number ? (
            <div className="sm:text-right">
              <p className="text-xs text-muted">No. Resi</p>
              <button onClick={copyResi} className="flex items-center gap-1.5 py-2 font-mono text-sm font-semibold hover:underline">
                {order.tracking_number} <Copy className="h-3.5 w-3.5" />
              </button>
              {copied && <p className="text-xs text-emerald-600 dark:text-emerald-400">Disalin</p>}
            </div>
          ) : (
            <p className="text-sm text-muted">Resi muncul setelah paket dikirim</p>
          )}
        </div>

        <div className="mt-6">
          <TrackingTimeline events={order.visible_trackings ?? []} />
        </div>

        {order.tracking_number && (
          <p className="mt-6 border-t border-line pt-4 text-xs text-muted">
            Bagikan resi ini untuk dilacak tanpa login di{" "}
            <Link href={`/lacak?resi=${order.tracking_number}`} className="font-medium text-ink underline">
              halaman Lacak Paket
            </Link>
            .
          </p>
        )}
      </div>

      {/* Rincian produk */}
      <div className={`${card} p-4 sm:p-6`}>
        <h2 className="font-semibold">Rincian Produk</h2>
        <ul className="mt-4 divide-y divide-line text-sm">
          {order.items?.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-3">
              <div>
                <p className="font-medium">{item.product_name}</p>
                <p className="text-muted">
                  {item.quantity} × {formatRupiah(item.price)}
                </p>
              </div>
              <span className="shrink-0 font-semibold">{formatRupiah(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-2 space-y-2 border-t border-line pt-4 text-sm">
          <Row label="Subtotal" value={formatRupiah(order.subtotal)} />
          <Row label={`Ongkir (${order.courier} ${order.courier_service})`} value={formatRupiah(order.shipping_cost)} />
          <div className="flex justify-between pt-2 text-base font-bold">
            <span>Total</span>
            <span>{formatRupiah(order.total)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className={`${card} p-4 sm:p-6 text-sm`}>
          <h2 className="font-semibold">Alamat Pengiriman</h2>
          <p className="mt-3 font-medium">{order.shipping_name}</p>
          <p className="text-muted">{order.shipping_phone}</p>
          <p className="mt-1 text-muted">
            {order.shipping_address}, {order.shipping_city} {order.shipping_postal_code}
          </p>
          {order.notes && <p className="mt-2 text-muted">Catatan: {order.notes}</p>}
        </div>
        <div className={`${card} p-4 sm:p-6 text-sm`}>
          <h2 className="font-semibold">Pembayaran</h2>
          <div className="mt-3 space-y-2">
            <Row label="Metode" value={order.payment_type?.replaceAll("_", " ") ?? "-"} />
            <Row label="Dibayar pada" value={order.paid_at ? formatDate(order.paid_at) : "-"} />
          </div>
        </div>
      </div>

      <div className="text-center">
        <Link href="/orders" className="inline-block py-3 text-sm font-medium hover:underline">
          ← Kembali ke daftar pesanan
        </Link>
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

function Spinner() {
  return (
    <div className="flex justify-center py-20">
      <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
    </div>
  );
}
