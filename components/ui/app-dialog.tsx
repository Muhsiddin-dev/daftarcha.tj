"use client";

import * as React from "react";
import { DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * Дар телефон — варақа аз поён (барои фишор бо як даст қулай), дар экрани калон — маркази саҳифа.
 * Ҳамаи диалогҳои лоиҳа аз ҳамин истифода мебаранд.
 */
export function AppDialogContent({ className, ...props }: React.ComponentProps<typeof DialogContent>) {
  return (
    <DialogContent
      className={cn(
        "max-h-[92dvh] overflow-y-auto",
        "max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:w-full max-sm:max-w-none",
        "max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-b-none max-sm:rounded-t-2xl",
        "max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]",
        className,
      )}
      {...props}
    />
  );
}
