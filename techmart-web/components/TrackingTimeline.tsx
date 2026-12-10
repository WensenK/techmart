import {
  CircleCheck,
  CirclePause,
  Undo2,
  CircleX,
  Clock,
  CreditCard,
  Building2,
  MapPin,
  Package,
  PackageCheck,
  Receipt,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { formatDate } from "@/lib/format";
import type { OrderTracking } from "@/lib/types";

const ICONS: Record<string, LucideIcon> = {
  created: Receipt,
  paid: CreditCard,
  payment_failed: CircleX,
  cancelled: CircleX,
  processing: Package,
  manifested: PackageCheck,
  hub_origin: Building2,
  in_transit: Truck,
  hub_destination: Building2,
  out_for_delivery: MapPin,
  // Status dari Biteship
  pickup: Truck,
  picked_up: PackageCheck,
  on_hold: CirclePause,
  returned: Undo2,
  shipping_failed: CircleX,
  delivered: CircleCheck,
  completed: CircleCheck,
};

type Props = {
  events: OrderTracking[];
  /** Admin: tampilkan event simulator yang masih terjadwal dengan gaya redup */
  showUpcoming?: boolean;
  emptyText?: string;
};

/** Timeline vertikal, event terbaru di paling atas. */
export default function TrackingTimeline({ events, showUpcoming = false, emptyText = "Belum ada riwayat." }: Props) {
  const now = Date.now();
  const list = [...events]
    .filter((e) => showUpcoming || new Date(e.occurred_at).getTime() <= now)
    .reverse();

  if (list.length === 0) return <p className="text-sm text-muted">{emptyText}</p>;

  const firstPastIndex = list.findIndex((e) => new Date(e.occurred_at).getTime() <= now);

  return (
    <ol className="relative">
      {list.map((event, i) => {
        const upcoming = new Date(event.occurred_at).getTime() > now;
        const latest = i === firstPastIndex;
        const Icon = upcoming ? Clock : ICONS[event.code] ?? CircleCheck;
        const isLast = i === list.length - 1;

        return (
          <li key={event.id ?? `${event.code}-${event.occurred_at}`} className="relative flex gap-4 pb-6 last:pb-0">
            {!isLast && <span className="absolute left-4 top-9 -bottom-0 w-px bg-line" aria-hidden />}
            <span
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                latest ? "bg-primary text-primary-fg" : upcoming ? "border border-dashed border-line bg-surface text-muted" : "bg-soft text-ink"
              }`}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className={`pt-1 ${upcoming ? "opacity-50" : ""}`}>
              <p className={`text-sm ${latest ? "font-semibold" : "font-medium"}`}>{event.description}</p>
              <p className="mt-0.5 text-xs text-muted">
                {formatDate(event.occurred_at)}
                {event.location && <> · {event.location}</>}
                {upcoming && <> · terjadwal (simulator)</>}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
