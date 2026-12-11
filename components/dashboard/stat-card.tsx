import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface Props {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  /** "ink" — барои нишондиҳандаи асосӣ (қарз) */
  tone?: "default" | "ink";
  valueClassName?: string;
  className?: string;
}

export function StatCard({ label, value, hint, icon: Icon, tone = "default", valueClassName, className }: Props) {
  const ink = tone === "ink";
  return (
    <Card className={cn("gap-2 p-4 sm:gap-3 sm:p-5", ink && "border-transparent bg-sidebar text-white", className)}>
      <div className="flex items-center justify-between">
        <span className={cn("text-sm font-medium", ink ? "text-sidebar-foreground" : "text-muted-foreground")}>
          {label}
        </span>
        <Icon className={cn("size-4", ink ? "text-sidebar-foreground" : "text-muted-foreground")} aria-hidden />
      </div>
      <p className={cn("break-words text-xl font-semibold tabular-nums tracking-tight sm:text-2xl", valueClassName)}>{value}</p>
      {hint && (
        <p className={cn("text-sm", ink ? "text-sidebar-foreground" : "text-muted-foreground")}>{hint}</p>
      )}
    </Card>
  );
}
