"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, LoaderCircle } from "lucide-react";
import { PageHeader } from "@/components/admin/AdminUi";
import ProductForm from "@/components/admin/ProductForm";
import { api, errorMessage } from "@/lib/api";
import type { AdminProduct } from "@/lib/types";

function EditProduct() {
  const { id } = useParams<{ id: string }>();
  const created = useSearchParams().get("created") === "1";
  const [product, setProduct] = useState<AdminProduct | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ data: AdminProduct }>(`/admin/products/${id}`)
      .then((r) => setProduct(r.data))
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  return (
    <div className="max-w-5xl">
      <Link href="/admin/products" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Semua produk
      </Link>

      {error && <p className="rounded-md bg-red-50 dark:bg-red-500/15 p-4 text-sm text-red-700 dark:text-red-300">{error}</p>}

      {!product && !error && (
        <div className="flex justify-center py-20">
          <LoaderCircle className="h-6 w-6 animate-spin text-muted" />
        </div>
      )}

      {product && (
        <>
          <PageHeader
            label="Edit Produk"
            title={product.name}
            action={
              product.is_active && (
                <Link href={`/products/${product.slug}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-medium hover:underline">
                  Lihat di toko <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )
            }
          />
          {created && (
            <p className="mb-4 rounded-md bg-emerald-50 dark:bg-emerald-500/15 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">Produk berhasil ditambahkan.</p>
          )}
          {/* key: render ulang form dengan data terbaru */}
          <ProductForm key={product.id} product={product} />
        </>
      )}
    </div>
  );
}

export default function EditProductPage() {
  return (
    <Suspense>
      <EditProduct />
    </Suspense>
  );
}
