import { BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5 font-semibold tracking-tight", className)}>
      <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
        <BookOpen className="size-4" aria-hidden />
      </span>
      <span className="text-lg">Daftarcha</span>
    </div>
  );
}
