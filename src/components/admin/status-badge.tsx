import { cn } from "@/lib/utils";
import {
  CONTACT_STATUS_LABELS,
  type ContactStatusValue,
} from "@/modules/admin/messages/message-admin-schemas";

const STYLES: Record<ContactStatusValue, string> = {
  NEW: "bg-ink text-cream",
  READ: "bg-cream-deep text-ink",
  ANSWERED: "border border-bronze/50 text-bronze",
  ARCHIVED: "border border-ink/20 text-ink-soft",
};

export function StatusBadge({ status }: { status: ContactStatusValue }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-3 py-0.5 text-sm whitespace-nowrap",
        STYLES[status],
      )}
    >
      {CONTACT_STATUS_LABELS[status]}
    </span>
  );
}
