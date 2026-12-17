"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, LoaderCircle, LogOut, Package, ShieldAlert, ShoppingBag, Store, Tags, Users } from "lucide-react";
import LoginRequired from "@/components/LoginRequired";
import { useAuth } from "@/context/AuthContext";
import ThemeToggle from "@/components/ThemeToggle";
import { btnPrimary, card } from "@/lib/ui";

const MENU = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Pesanan", icon: ShoppingBag },
  { href: "/admin/products", label: "Produk", icon: Package },
  { href: "/admin/categories", label: "Kategori", icon: Tags },
  { href: "/admin/customers", label: "Pelanggan", icon: Users },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <LoginRequired redirect={pathname} message="Masuk dengan akun admin untuk membuka dashboard." />
      </div>
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className={`${card} max-w-md p-8 text-center`}>
          <ShieldAlert className="mx-auto h-10 w-10 text-muted" />
          <h1 className="mt-3 text-lg font-semibold">Akses khusus admin</h1>
          <p className="mt-1 text-sm text-muted">Akun {user.email} tidak memiliki akses ke dashboard admin.</p>
          <Link href="/" className={`${btnPrimary} mt-6`}>Kembali ke Toko</Link>
        </div>
      </div>
    );
  }

  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href));

  const signOut = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[240px_1fr]">
      {/* Sidebar (desktop) / bar atas (mobile) */}
      <aside className="border-b border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex h-16 items-center gap-2 px-4 lg:px-5">
          <span className="chamfer flex h-8 w-8 items-center justify-center bg-primary font-display text-base font-bold text-primary-fg">T</span>
          <div className="flex-1 leading-tight">
            <p className="font-display text-base font-bold tracking-wide">TECHMART</p>
            <p className="text-[11px] text-muted">Admin Panel</p>
          </div>
          <ThemeToggle />
          <Link href="/" aria-label="Lihat toko" className="flex h-11 w-11 items-center justify-center rounded-md bg-soft lg:hidden">
            <Store className="h-4 w-4" />
          </Link>
          <button onClick={signOut} aria-label="Keluar" className="flex h-11 w-11 items-center justify-center rounded-md bg-soft lg:hidden">
            <LogOut className="h-4 w-4" />
          </button>
        </div>

        <nav className="grid grid-cols-5 gap-1 px-2 pb-2 lg:flex lg:flex-1 lg:flex-col lg:px-3 lg:pb-0">
          {MENU.map(({ href, label, icon: Icon, exact }) => (
            <Link
              key={href}
              href={href}
              className={`flex min-w-0 flex-col items-center gap-1 rounded-md px-1 py-2 text-[11px] font-medium sm:text-sm lg:flex-row lg:gap-3 lg:px-3 transition ${
                isActive(href, exact) ? "bg-primary text-primary-fg" : "text-ink hover:bg-soft"
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
        </nav>

        <div className="hidden border-t border-line p-3 lg:block">
          <Link href="/" className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-soft">
            <Store className="h-4 w-4" /> Lihat Toko
          </Link>
          <div className="mt-2 flex items-center justify-between gap-2 rounded-md bg-soft px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <button
              onClick={signOut}
              className="rounded p-1.5 text-muted hover:bg-surface hover:text-red-600 dark:hover:text-red-400"
              title="Keluar"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
    </div>
  );
}
