// Integrasi Midtrans Snap (popup pembayaran) di browser

type SnapCallbacks = {
  onSuccess?: (result: unknown) => void;
  onPending?: (result: unknown) => void;
  onError?: (result: unknown) => void;
  onClose?: () => void;
};

declare global {
  interface Window {
    snap?: { pay: (token: string, options?: SnapCallbacks) => void };
  }
}

const SNAP_URL =
  process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL ?? "https://app.sandbox.midtrans.com/snap/snap.js";

function loadSnap(): Promise<void> {
  if (window.snap) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.getElementById("midtrans-snap") as HTMLScriptElement | null;
    const script = existing ?? document.createElement("script");

    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () => reject(new Error("Gagal memuat Midtrans Snap.")));

    if (!existing) {
      script.id = "midtrans-snap";
      script.src = SNAP_URL;
      script.setAttribute("data-client-key", process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? "");
      document.body.appendChild(script);
    }
  });
}

export type SnapResult = "success" | "pending" | "error" | "close";

/** Buka popup pembayaran dan tunggu sampai user selesai / menutupnya. */
export async function paySnap(token: string): Promise<SnapResult> {
  await loadSnap();

  return new Promise((resolve) => {
    window.snap!.pay(token, {
      onSuccess: () => resolve("success"),
      onPending: () => resolve("pending"),
      onError: () => resolve("error"),
      onClose: () => resolve("close"),
    });
  });
}
