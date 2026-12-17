"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CreditCard, LoaderCircle } from "lucide-react";
import AreaSearch from "@/components/AreaSearch";
import LoginRequired from "@/components/LoginRequired";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { api, errorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { paySnap } from "@/lib/snap";
import type { Area, Order, ShippingOption } from "@/lib/types";
import { btnPrimary, card, eyebrow, input, label } from "@/lib/ui";

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { cart, refresh } = useCart();

  const [options, setOptions] = useState<ShippingOption[]>([]);
  const [form, setForm] = useState({
    shipping_name: "",
    shipping_phone: "",
    shipping_address: "",
    shipping_city: "",
    shipping_postal_code: "",
    shipping_option: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ratesLoading, setRatesLoading] = useState(false);
  const [ratesError, setRatesError] = useState<string | null>(null);

  // Pencarian wilayah Biteship: null = belum tahu, false = tidak tersedia (API key kosong)
  const [areaEnabled, setAreaEnabled] = useState<boolean | null>(null);
  const [area, setArea] = useState<Area | null>(null);
  const [manual, setManual] = useState(false);
  const useAreaSearch = areaEnabled === true && !manual;

  const postal = form.shipping_postal_code;
  const postalReady = /^\d{5}$/.test(postal);
  const areaId = useAreaSearch ? area?.id ?? null : null;
  // Saat memakai pencarian wilayah, ongkir baru dihitung setelah wilayah dipilih
  const canQuote = Boolean(user) && postalReady && cart.items.length > 0 && (!useAreaSearch || Boolean(areaId));
  // Hasil ongkir lama disembunyikan begitu syaratnya tidak terpenuhi lagi
  const shownOptions = canQuote ? options : [];
  const shownRatesError = canQuote ? ratesError : null;

  // Cek sekali apakah pencarian wilayah tersedia
  useEffect(() => {
    if (!user) return;
    api<{ enabled: boolean }>("/areas")
      .then((res) => setAreaEnabled(res.enabled))
      .catch(() => setAreaEnabled(false));
  }, [user]);

  const chooseArea = (picked: Area | null) => {
    setArea(picked);
    setForm((f) => ({
      ...f,
      shipping_city: picked?.city ?? "",
      shipping_postal_code: picked?.postal_code ?? "",
    }));
  };

  // Hitung ongkir setiap kode pos (5 digit) atau isi keranjang berubah
  useEffect(() => {
    if (!canQuote) return;

    let active = true;
    const timer = setTimeout(async () => {
      setRatesLoading(true);
      setRatesError(null);
      try {
        const params = new URLSearchParams({ postal_code: postal });
        if (areaId) params.set("area_id", areaId);
        const res = await api<{ data: ShippingOption[] }>(`/shipping-options?${params}`);
        if (!active) return;
        setOptions(res.data);
        // Pertahankan pilihan lama bila masih tersedia, selain itu pilih yang termurah
        setForm((f) => ({
          ...f,
          shipping_option: res.data.some((o) => o.code === f.shipping_option) ? f.shipping_option : res.data[0]?.code ?? "",
        }));
      } catch (err) {
        if (!active) return;
        setOptions([]);
        setRatesError(errorMessage(err));
      } finally {
        if (active) setRatesLoading(false);
      }
    }, 400);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [canQuote, postal, areaId, cart.subtotal, cart.total_quantity]);

  // Isi otomatis nama & HP dari akun
  useEffect(() => {
    if (user) {
      setForm((f) => ({
        ...f,
        shipping_name: f.shipping_name || user.name,
        shipping_phone: f.shipping_phone || user.phone || "",
      }));
    }
  }, [user]);

  if (authLoading) {
    return <div className="flex justify-center py-20"><LoaderCircle className="h-6 w-6 animate-spin text-muted" /></div>;
  }
  if (!user) return <LoginRequired redirect="/checkout" message="Masuk untuk melanjutkan checkout." />;

  if (cart.items.length === 0 && !submitting) {
    return (
      <div className={`${card} mx-auto max-w-md p-10 text-center`}>
        <h1 className="text-lg font-semibold">Keranjang kosong</h1>
        <p className="mt-1 text-sm text-muted">Tambahkan produk dulu sebelum checkout.</p>
        <Link href="/products" className={`${btnPrimary} mt-6`}>Lihat Produk</Link>
      </div>
    );
  }

  const shipping = shownOptions.find((o) => o.code === form.shipping_option);
  const total = cart.subtotal + (shipping?.cost ?? 0);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      // 1. Buat order di backend → backend membuat transaksi Snap Midtrans
      const body = { ...form, shipping_area_id: areaId };
      const res = await api<{ order: Order; snap_token: string }>("/checkout", { method: "POST", body });
      const code = res.order.order_code;

      // 2. Buka popup pembayaran Midtrans (jika gagal dimuat, user tetap bisa bayar dari halaman pesanan)
      await paySnap(res.snap_token).catch(() => null);

      // 3. Keranjang sudah dikosongkan backend; arahkan ke halaman pesanan (status disinkronkan di sana)
      await refresh();
      router.push(`/orders/${code}`);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div>
      <p className={eyebrow}>Checkout</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">Pengiriman & Pembayaran</h1>

      <form onSubmit={submit} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <section className={`${card} p-4 sm:p-6`}>
            <h2 className="font-semibold">Alamat Pengiriman</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={label}>Nama Penerima</label>
                <input required value={form.shipping_name} onChange={set("shipping_name")} className={input} />
              </div>
              <div>
                <label className={label}>Nomor Handphone</label>
                <input required value={form.shipping_phone} onChange={set("shipping_phone")} placeholder="08xxxxxxxxxx" className={input} />
              </div>
              <div className="sm:col-span-2">
                <label className={label}>Alamat Lengkap</label>
                <textarea
                  required
                  rows={3}
                  value={form.shipping_address}
                  onChange={set("shipping_address")}
                  placeholder="Nama jalan, nomor rumah, RT/RW, kelurahan, kecamatan"
                  className={input}
                />
              </div>
              {areaEnabled === null ? (
                <p className="flex items-center gap-2 text-sm text-muted sm:col-span-2" role="status">
                  <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> Menyiapkan pilihan wilayah...
                </p>
              ) : useAreaSearch ? (
                <div className="sm:col-span-2">
                  <AreaSearch value={area} onChange={chooseArea} />
                  {!area && (
                    <button
                      type="button"
                      onClick={() => {
                        setManual(true);
                        chooseArea(null);
                      }}
                      className="mt-2 py-2 text-left text-xs font-medium text-accent hover:underline"
                    >
                      Wilayah tidak ada di daftar? Isi kota dan kode pos manual
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div>
                    <label htmlFor="city" className={label}>Kota / Kabupaten</label>
                    <input id="city" required autoComplete="address-level2" value={form.shipping_city} onChange={set("shipping_city")} className={input} />
                  </div>
                  <div>
                    <label htmlFor="postal" className={label}>Kode Pos</label>
                    <input
                      id="postal"
                      required
                      inputMode="numeric"
                      autoComplete="postal-code"
                      maxLength={5}
                      pattern="\d{5}"
                      value={form.shipping_postal_code}
                      // Ongkir dihitung dari kode pos, jadi hanya angka yang diterima
                      onChange={(e) => setForm((f) => ({ ...f, shipping_postal_code: e.target.value.replace(/\D/g, "").slice(0, 5) }))}
                      className={input}
                    />
                  </div>
                  {areaEnabled && (
                    <button
                      type="button"
                      onClick={() => {
                        setManual(false);
                        chooseArea(null);
                      }}
                      className="w-fit py-2 text-left text-xs font-medium text-accent hover:underline sm:col-span-2"
                    >
                      Kembali ke pencarian wilayah
                    </button>
                  )}
                </>
              )}
              <div className="sm:col-span-2">
                <label className={label}>Catatan (opsional)</label>
                <input value={form.notes} onChange={set("notes")} placeholder="Contoh: tolong tambahkan packing kayu" className={input} />
              </div>
            </div>
          </section>

          <section className={`${card} p-4 sm:p-6`}>
            <h2 className="font-semibold">Metode Pengiriman</h2>
            {useAreaSearch && !area ? (
              <p className="mt-3 text-sm text-muted">Pilih kecamatan atau kota tujuan untuk melihat kurir dan ongkos kirim.</p>
            ) : !postalReady ? (
              <p className="mt-3 text-sm text-muted">Isi kode pos tujuan untuk melihat kurir dan ongkos kirim.</p>
            ) : ratesLoading ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-muted" role="status">
                <LoaderCircle className="h-4 w-4 animate-spin" /> Menghitung ongkir ke {postal}...
              </p>
            ) : shownRatesError ? (
              <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/15 dark:text-red-300">{shownRatesError}</p>
            ) : shownOptions.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Belum ada kurir yang melayani kode pos {postal}. Periksa kembali kode posnya.</p>
            ) : null}
            <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${shownOptions.length > 0 && !ratesLoading ? "mt-4" : "hidden"}`}>
              {shownOptions.map((o) => (
                <label
                  key={o.code}
                  className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-4 transition ${
                    form.shipping_option === o.code ? "border-ink bg-soft" : "border-line hover:bg-soft"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shipping"
                      checked={form.shipping_option === o.code}
                      onChange={() => setForm((f) => ({ ...f, shipping_option: o.code }))}
                      className="accent-primary"
                    />
                    <div>
                      <p className="text-sm font-semibold">{o.courier} {o.service}</p>
                      <p className="text-xs text-muted">Estimasi {o.etd}</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold">{formatRupiah(o.cost)}</span>
                </label>
              ))}
            </div>
          </section>
        </div>

        <aside className={`${card} h-fit p-5`}>
          <h2 className="font-semibold">Ringkasan Pesanan</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {cart.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3">
                <span className="text-muted">
                  {item.product.name} <span className="text-ink">× {item.quantity}</span>
                </span>
                <span className="shrink-0 font-medium">{formatRupiah(item.product.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="my-4 h-px bg-line" />
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span>{formatRupiah(cart.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Ongkos kirim</span>
              <span>{shipping ? formatRupiah(shipping.cost) : "-"}</span>
            </div>
          </div>
          <div className="my-4 h-px bg-line" />
          <div className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span>{formatRupiah(total)}</span>
          </div>

          {error && <p className="mt-4 rounded-md bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300">{error}</p>}

          <button type="submit" disabled={submitting || ratesLoading || !shipping}className={`${btnPrimary} mt-5 w-full`}>
            {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
            Bayar Sekarang
          </button>
          <p className="mt-3 text-center text-xs text-muted">
            Pembayaran aman melalui Midtrans (Virtual Account, QRIS, e-wallet, kartu kredit).
          </p>
        </aside>
      </form>
    </div>
  );
}
