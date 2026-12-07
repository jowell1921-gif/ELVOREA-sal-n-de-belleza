import { cn } from "@/lib/utils";
import {
  APPOINTMENT_STATUS_LABELS,
  type AppointmentStatusValue,
} from "@/modules/booking/appointment-status";

const STYLES: Record<AppointmentStatusValue, string> = {
  PENDING: "bg-champagne text-ink",
  CONFIRMED: "bg-ink text-cream",
  COMPLETED: "border border-bronze/50 text-bronze",
  CANCELLED: "border border-ink/20 text-ink-soft line-through",
  NO_SHOW: "border border-error/40 text-error",
};

export function AppointmentStatusBadge({ status }: { status: AppointmentStatusValue }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-3 py-0.5 text-sm whitespace-nowrap",
        STYLES[status],
      )}
    >
      {APPOINTMENT_STATUS_LABELS[status]}
    </span>
  );
}
