"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, UserPlus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError, errorMessage } from "@/lib/api";
import { btnPrimary, card, input, label } from "@/lib/ui";

type Field = "name" | "email" | "phone" | "password" | "password_confirmation";

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { register } = useAuth();

  const [form, setForm] = useState<Record<Field, string>>({
    name: "",
    email: "",
    phone: "",
    password: "",
    password_confirmation: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const redirectParam = params.get("redirect");
  const redirect = redirectParam && redirectParam.startsWith("/") && !redirectParam.startsWith("//") ? redirectParam : "/";

  const set = (key: Field) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await register(form);
      router.push(redirect);
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) setFieldErrors(err.errors);
      else setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  const fields: { key: Field; label: string; type: string; placeholder: string; autoComplete: string }[] = [
    { key: "name", label: "Nama Lengkap", type: "text", placeholder: "Budi Santoso", autoComplete: "name" },
    { key: "email", label: "Email", type: "email", placeholder: "contoh@domain.com", autoComplete: "email" },
    { key: "phone", label: "Nomor Handphone", type: "tel", placeholder: "081234567890", autoComplete: "tel" },
    { key: "password", label: "Kata Sandi", type: "password", placeholder: "Minimal 8 karakter", autoComplete: "new-password" },
    { key: "password_confirmation", label: "Konfirmasi Kata Sandi", type: "password", placeholder: "Ulangi kata sandi", autoComplete: "new-password" },
  ];

  return (
    <div className={`${card} w-full max-w-md p-8 sm:p-10`}>
      <div className="text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-soft">
          <UserPlus className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-semibold">Buat Akun TechMart</h1>
        <p className="mt-1 text-sm text-muted">Daftar untuk mulai berbelanja dan memantau pesanan Anda</p>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4">
        {fields.map((f) => {
          const isPassword = f.type === "password";
          return (
            <div key={f.key}>
              <label className={label}>{f.label}</label>
              <div className="relative">
                <input
                  required
                  type={isPassword && showPassword ? "text" : f.type}
                  value={form[f.key]}
                  onChange={set(f.key)}
                  placeholder={f.placeholder}
                  autoComplete={f.autoComplete}
                  className={`${input} ${isPassword ? "pr-10" : ""}`}
                />
                {f.key === "password" && (
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                    aria-label="Tampilkan kata sandi"
                  >
                    {showPassword ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                )}
              </div>
              {fieldErrors[f.key] && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors[f.key][0]}</p>}
            </div>
          );
        })}

        {error && <p className="rounded-md bg-red-50 dark:bg-red-500/15 px-3 py-2 text-sm text-red-700 dark:text-red-300">{error}</p>}

        <button type="submit" disabled={submitting} className={`${btnPrimary} w-full py-3`}>
          {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <>Daftar <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Sudah punya akun?{" "}
        <Link href={`/login?redirect=${encodeURIComponent(redirect)}`} className="font-semibold text-ink hover:underline">
          Masuk
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}
