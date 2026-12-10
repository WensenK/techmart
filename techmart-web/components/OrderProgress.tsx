import { Check } from "lucide-react";
import type { OrderStatus } from "@/lib/types";

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "paid", label: "Dibayar" },
  { key: "processing", label: "Dikemas" },
  { key: "shipped", label: "Dikirim" },
  { key: "delivered", label: "Sampai" },
  { key: "completed", label: "Selesai" },
];

const ORDER: OrderStatus[] = ["pending", "paid", "processing", "shipped", "delivered", "completed"];

/** Stepper status pesanan. Tidak ditampilkan untuk pesanan gagal/batal. */
export default function OrderProgress({ status }: { status: OrderStatus }) {
  const current = ORDER.indexOf(status);
  if (current < 0) return null;

  return (
    <ol className="flex items-start">
      {STEPS.map((step, i) => {
        const stepIndex = ORDER.indexOf(step.key);
        const done = current >= stepIndex;
        const isLast = i === STEPS.length - 1;

        return (
          <li key={step.key} className="flex flex-1 flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span className={`h-0.5 flex-1 ${i === 0 ? "invisible" : done ? "bg-primary" : "bg-line"}`} />
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  done ? "bg-primary text-primary-fg" : "border border-line bg-surface text-muted"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span
                className={`h-0.5 flex-1 ${isLast ? "invisible" : current > stepIndex ? "bg-primary" : "bg-line"}`}
              />
            </div>
            <span className={`mt-2 text-xs ${done ? "font-semibold text-ink" : "text-muted"}`}>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
