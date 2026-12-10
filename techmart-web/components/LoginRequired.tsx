import Link from "next/link";
import { Lock } from "lucide-react";
import { btnPrimary, card } from "@/lib/ui";

export default function LoginRequired({ redirect, message }: { redirect: string; message: string }) {
  return (
    <div className={`${card} mx-auto max-w-md p-8 text-center`}>
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-soft">
        <Lock className="h-5 w-5" />
      </div>
      <h1 className="mt-4 text-lg font-semibold">Silakan masuk terlebih dahulu</h1>
      <p className="mt-1 text-sm text-muted">{message}</p>
      <Link href={`/login?redirect=${encodeURIComponent(redirect)}`} className={`${btnPrimary} mt-6 w-full`}>
        Masuk
      </Link>
    </div>
  );
}
