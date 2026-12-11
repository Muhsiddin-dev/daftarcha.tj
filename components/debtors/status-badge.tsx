import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { PaymentStatus } from "@/lib/types";

const MAP: Record<PaymentStatus, { label: string; className: string }> = {
  debtor: { label: "Қарздор", className: "bg-debt/10 text-debt" },
  partial: { label: "Қисман пардохт", className: "bg-expense/15 text-[#a85d17]" },
  paid: { label: "Пардохт шудааст", className: "bg-income/10 text-income" },
};

export function StatusBadge({ status }: { status: PaymentStatus }) {
  const { label, className } = MAP[status];
  return (
    <Badge variant="secondary" className={cn("border-transparent font-medium", className)}>
      {label}
    </Badge>
  );
}
