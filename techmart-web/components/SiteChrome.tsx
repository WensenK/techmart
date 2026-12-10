"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import Logo from "./Logo";
import Navbar from "./Navbar";
import ThemeToggle from "./ThemeToggle";

const AUTH_PATHS = ["/login", "/register"];

/**
 * Halaman login/register memakai header minimalis (sesuai referensi),
 * halaman lain memakai navbar toko lengkap.
 */
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = AUTH_PATHS.includes(pathname);
  const year = 2026;

  // Area admin punya layout sendiri (app/admin/layout.tsx)
  if (pathname.startsWith("/admin")) return <>{children}</>;

  if (isAuthPage) {
    return (
      <div className="flex min-h-screen flex-col">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
            <Logo />
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-1 text-sm text-ink hover:underline">
                <ArrowLeft className="h-4 w-4" /> Kembali ke Belanja
              </Link>
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-12">{children}</main>
        <footer className="border-t border-line bg-surface">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>© {year} TechMart Indonesia.</span>
            <div className="flex gap-5 text-ink">
              <span>Keamanan Akun</span>
              <span>Kebijakan Privasi</span>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <footer className="mt-12 border-t border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:grid-cols-3 sm:px-6">
          <div>
            <Logo />
            <p className="mt-3 text-muted">
              Toko online perlengkapan teknologi: laptop, smartphone, dan aksesoris komputer bergaransi resmi.
            </p>
          </div>
          <div>
            <p className="font-semibold">Belanja</p>
            <ul className="mt-3 space-y-2 text-muted">
              <li><Link href="/products?category=laptop" className="hover:text-ink">Laptop</Link></li>
              <li><Link href="/products?category=smartphone" className="hover:text-ink">Smartphone</Link></li>
              <li><Link href="/products?category=aksesoris" className="hover:text-ink">Aksesoris Komputer</Link></li>
            </ul>
          </div>
          <div>
            <p className="font-semibold">Akun</p>
            <ul className="mt-3 space-y-2 text-muted">
              <li><Link href="/orders" className="hover:text-ink">Pesanan Saya</Link></li>
              <li><Link href="/cart" className="hover:text-ink">Keranjang</Link></li>
              <li><Link href="/lacak" className="hover:text-ink">Lacak Paket</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-line py-4 text-center text-xs text-muted">
          © {year} TechMart Indonesia. Pembayaran diproses oleh Midtrans (mode sandbox).
        </div>
      </footer>
    </div>
  );
}
