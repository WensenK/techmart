"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LoaderCircle, MapPin, Search } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import type { Area } from "@/lib/types";
import { input, label } from "@/lib/ui";

type Props = {
  value: Area | null;
  onChange: (area: Area | null) => void;
};

/**
 * Cari kecamatan/kota (Biteship Maps lewat backend). Combobox yang bisa dipakai dengan keyboard:
 * panah atas/bawah memilih, Enter mengambil, Escape menutup daftar.
 */
export default function AreaSearch({ value, onChange }: Props) {
  const id = useId();
  const listId = `${id}-list`;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Area[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const term = query.trim();
  const ready = term.length >= 3;

  // Cari setelah pengguna berhenti mengetik (sesuai saran Biteship, supaya tidak memanggil API tiap huruf)
  useEffect(() => {
    if (!ready) return; // daftar disembunyikan lewat `showList`, tidak perlu di-reset di sini

    let alive = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api<{ data: Area[] }>(`/areas?q=${encodeURIComponent(term)}`);
        if (!alive) return;
        setResults(res.data);
        setActive(res.data.length > 0 ? 0 : -1);
      } catch (err) {
        if (!alive) return;
        setResults([]);
        setError(errorMessage(err));
      } finally {
        if (alive) setLoading(false);
      }
    }, 450);

    return () => {
      alive = false;
      clearTimeout(timer);
      setLoading(false); // pencarian lama dibatalkan: jangan biarkan ikon loading tertinggal
    };
  }, [term, ready]);

  // Tutup daftar saat klik di luar
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const pick = (area: Area) => {
    onChange(area);
    setQuery("");
    setResults([]);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && open && results[active]) {
      e.preventDefault(); // jangan kirim form saat memilih wilayah
      pick(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  // Wilayah sudah dipilih: tampilkan ringkasannya + tombol ganti
  if (value) {
    return (
      <div>
        <span className={label}>Kecamatan / Kota</span>
        <div className="flex items-start gap-3 rounded-md border border-line bg-soft px-4 py-3">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
          <div className="min-w-0 flex-1 text-sm">
            <p className="font-medium">
              {value.district ? `${value.district}, ` : ""}
              {value.city}
            </p>
            <p className="text-muted">
              {value.province} · kode pos {value.postal_code}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="shrink-0 rounded-md px-2 py-1 text-sm font-medium text-accent hover:bg-soft-strong"
          >
            Ganti
          </button>
        </div>
      </div>
    );
  }

  const showList = open && ready;

  return (
    <div ref={boxRef} className="relative">
      <label htmlFor={id} className={label}>
        Kecamatan / Kota
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          id={id}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Ketik nama kecamatan atau kota, contoh: Kebon Jeruk"
          className={`${input} pl-9`}
        />
        {loading && (
          <LoaderCircle className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted" aria-hidden />
        )}
      </div>
      {!ready && term.length > 0 && <p className="mt-1.5 text-xs text-muted">Ketik minimal 3 huruf.</p>}

      {showList && (
        <div className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-md border border-line bg-surface shadow-lg">
          {error ? (
            <p className="px-4 py-3 text-sm text-red-700 dark:text-red-300" role="alert">
              {error}
            </p>
          ) : loading && results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted" role="status">
              Mencari wilayah...
            </p>
          ) : results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted">
              Wilayah &ldquo;{term}&rdquo; tidak ditemukan. Coba nama kecamatan lain.
            </p>
          ) : (
            <ul id={listId} role="listbox" className="max-h-72 overflow-y-auto py-1">
              {results.map((area, i) => (
                <li
                  key={area.id}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  // mousedown dipakai agar pilihan terambil sebelum input kehilangan fokus
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(area);
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={`cursor-pointer px-4 py-2.5 text-sm ${i === active ? "bg-soft" : ""}`}
                >
                  <p className="font-medium">
                    {area.district ? `${area.district}, ` : ""}
                    {area.city}
                  </p>
                  <p className="text-xs text-muted">
                    {area.province} · {area.postal_code}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
