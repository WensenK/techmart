"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowRight, AtSign, Eye, EyeOff, Info, LoaderCircle, Lock, Mail, SquareTerminal } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { errorMessage } from "@/lib/api";
import { btnPrimary, btnSecondary, card, input, label } from "@/lib/ui";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useAuth();

  const [form, setForm] = useState({ login: "", password: "", remember: false });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hanya izinkan redirect ke path internal
  const redirectParam = params.get("redirect");
  const redirect = redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//") ? redirectParam : "/";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const loggedIn = await login(form.login, form.password, form.remember);
      // Admin tanpa tujuan khusus langsung ke dashboard
      router.push(loggedIn.role === "admin" && redirect === "/" ? "/admin" : redirect);
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className={`${card} w-full max-w-md p-8 sm:p-10`}>
      <div className="text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-soft">
          <SquareTerminal className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-semibold">Masuk ke Akun Anda</h1>
        <p className="mt-1 text-sm text-muted">Akses status pesanan, keranjang tersimpan, dan riwayat belanja Anda</p>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <label className={label}>Email atau Nomor Handphone</label>
          <div className="relative">
            <input
              required
              autoComplete="username"
              value={form.login}
              onChange={(e) => setForm({ ...form, login: e.target.value })}
              placeholder="contoh@domain.com"
              className={`${input} pr-10`}
            />
            <Mail className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className={label}>Kata Sandi</label>
            <span className="mb-1.5 cursor-not-allowed text-sm text-muted" title="Segera hadir">Lupa Kata Sandi?</span>
          </div>
          <div className="relative">
            <input
              required
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••••"
              className={`${input} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            >
              {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={form.remember}
            onChange={(e) => setForm({ ...form, remember: e.target.checked })}
            className="h-4 w-4 accent-primary"
          />
          Ingat Saya di perangkat ini
        </label>

        {error && <p className="rounded-md bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300">{error}</p>}

        <button type="submit" disabled={submitting} className={`${btnPrimary} w-full py-3`}>
          {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <>Masuk <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> atau masuk dengan <span className="h-px flex-1 bg-line" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled title="Segera hadir" className={btnSecondary}>
          <AtSign className="h-4 w-4" /> Google
        </button>
        <button type="button" disabled title="Segera hadir" className={btnSecondary}>
          <Lock className="h-4 w-4" /> Apple ID
        </button>
      </div>

      <p className="mt-6 text-center text-sm text-muted">
        Belum punya akun?{" "}
        <Link href={`/register?redirect=${encodeURIComponent(redirect)}`} className="font-semibold text-ink hover:underline">
          Daftar Sekarang
        </Link>
      </p>

      <div className="mt-6 flex gap-2 rounded-md bg-soft p-3 text-xs text-muted">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink" />
        <div>
          <p className="font-semibold text-ink">Catatan</p>
          <p>Setelah berhasil masuk, Anda akan diarahkan kembali ke halaman sebelumnya.</p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
