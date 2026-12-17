"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "techmart_theme";
const NEXT: Record<Theme, Theme> = { light: "dark", dark: "system", system: "light" };
const LABEL: Record<Theme, string> = { light: "Mode terang", dark: "Mode gelap", system: "Ikuti sistem" };

function apply(theme: Theme) {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

function readStored(): Theme {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

/**
 * Tombol ganti tema: terang → gelap → ikuti sistem.
 * Class .dark awal dipasang oleh script di app/layout.tsx sebelum halaman tampil (tanpa kedip).
 */
export default function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const stored = readStored();
    setTheme(stored);

    // Ikuti perubahan tema OS saat mode "system"
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => readStored() === "system" && apply("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const cycle = () => {
    const next = NEXT[theme ?? "system"];
    setTheme(next);
    try {
      if (next === "system") localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // abaikan (mis. mode privat)
    }
    apply(next);
  };

  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  const label = theme ? LABEL[theme] : "Tema";

  return (
    <button
      type="button"
      onClick={cycle}
      title={`${label} (klik untuk ganti)`}
      aria-label={`Tema: ${label}. Klik untuk ganti.`}
      className={`flex h-11 w-11 items-center justify-center rounded-md bg-soft text-ink transition hover:bg-soft-strong sm:h-9 sm:w-9 ${className}`}
    >
      {/* Ikon baru dirender setelah mount agar tidak beda dengan HTML server */}
      {theme ? <Icon className="h-4 w-4" /> : <span className="h-4 w-4" />}
    </button>
  );
}
