"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { LayoutDashboard, LogOut, Package, Search, ShoppingCart, SlidersHorizontal, User } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";

const TABS = [
  { label: "Home", href: "/", category: null },
  { label: "Laptop", href: "/products?category=laptop", category: "laptop" },
  { label: "Smartphone", href: "/products?category=smartphone", category: "smartphone" },
  { label: "Aksesoris", href: "/products?category=aksesoris", category: "aksesoris" },
  { label: "Semua Produk", href: "/products", category: "" },
  { label: "Lacak Paket", href: "/lacak", category: "lacak" },
];

function SearchBar() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(params.toString());
    if (q.trim()) next.set("q", q.trim());
    else next.delete("q");
    next.delete("page");
    router.push(`/products?${next.toString()}`);
  };

  return (
    <form onSubmit={submit} className="relative mx-auto w-full max-w-xl">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cari laptop, smartphone, aksesoris..."
        className="w-full rounded-md bg-soft py-2.5 pl-9 pr-12 text-base outline-none placeholder:text-sm placeholder:text-muted focus:bg-surface focus:ring-1 focus:ring-ink/20 sm:py-2 sm:text-sm"
      />
      <Link
        href="/products"
        title="Filter produk"
        className="absolute right-0 top-0 flex h-full w-11 items-center justify-center rounded text-muted hover:bg-surface hover:text-ink"
      >
        <SlidersHorizontal className="h-4 w-4" />
      </Link>
    </form>
  );
}

function NavTabs() {
  const pathname = usePathname();
  const params = useSearchParams();
  const currentCategory = params.get("category") ?? "";

  const isActive = (tab: (typeof TABS)[number]) => {
    if (tab.category === null) return pathname === "/";
    if (tab.category === "lacak") return pathname === "/lacak";
    if (pathname !== "/products") return false;
    return tab.category === currentCategory;
  };

  return (
    <nav className="no-scrollbar fade-edge -mr-4 flex gap-1 overflow-x-auto pr-8 sm:mr-0 sm:pr-0">
      {TABS.map((tab) => (
        <Link
          key={tab.label}
          href={tab.href}
          className={`whitespace-nowrap rounded-md px-3 py-2.5 text-sm font-medium transition sm:px-4 sm:py-1.5 ${
            isActive(tab) ? "bg-primary text-primary-fg" : "text-ink hover:bg-soft"
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-11 items-center justify-center rounded-md bg-primary text-primary-fg transition hover:bg-primary-hover sm:h-9 sm:w-9"
        aria-label="Menu akun"
      >
        <User className="h-4 w-4" />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-line bg-surface p-1.5 shadow-lg">
          {user ? (
            <>
              <div className="border-b border-line px-3 py-2">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-xs text-muted">{user.email}</p>
              </div>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="mt-1 flex items-center gap-2 rounded-md px-3 py-3 text-sm sm:py-2 font-medium hover:bg-soft"
                >
                  <LayoutDashboard className="h-4 w-4" /> Dashboard Admin
                </Link>
              )}
              <Link
                href="/orders"
                onClick={() => setOpen(false)}
                className="mt-1 flex items-center gap-2 rounded-md px-3 py-3 text-sm sm:py-2 hover:bg-soft"
              >
                <Package className="h-4 w-4" /> Pesanan Saya
              </Link>
              <button
                onClick={async () => {
                  setOpen(false);
                  await logout();
                  router.push("/");
                }}
                className="flex w-full items-center gap-2 rounded-md px-3 py-3 text-sm sm:py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15"
              >
                <LogOut className="h-4 w-4" /> Keluar
              </button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setOpen(false)} className="block rounded-md px-3 py-3 text-sm sm:py-2 hover:bg-soft">
                Masuk
              </Link>
              <Link href="/register" onClick={() => setOpen(false)} className="block rounded-md px-3 py-3 text-sm sm:py-2 hover:bg-soft">
                Daftar Akun Baru
              </Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { cart } = useCart();

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex h-16 items-center gap-3 sm:gap-4">
          <Logo />
          <div className="hidden flex-1 sm:block">
            <Suspense>
              <SearchBar />
            </Suspense>
          </div>
          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Link
              href="/cart"
              className="relative flex h-11 w-11 items-center justify-center rounded-md bg-soft text-ink sm:h-9 sm:w-9"
              aria-label="Keranjang"
            >
              <ShoppingCart className="h-4 w-4" />
              {cart.total_quantity > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-fg">
                  {cart.total_quantity}
                </span>
              )}
            </Link>
            <UserMenu />
          </div>
        </div>

        <div className="hidden pb-3 sm:block">
          <Suspense>
            <NavTabs />
          </Suspense>
        </div>
      </div>
    </header>

    {/* Ponsel: pencarian dan menu ikut tergulir, jadi yang menempel di atas hanya satu baris */}
    <div className="space-y-2 border-b border-line bg-surface px-4 py-2 sm:hidden">
      <Suspense>
        <SearchBar />
        <NavTabs />
      </Suspense>
    </div>
    </>
  );
}
