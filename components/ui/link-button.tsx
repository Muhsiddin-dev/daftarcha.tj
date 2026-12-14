import Link from "next/link";
import type { ComponentProps } from "react";
import type { VariantProps } from "class-variance-authority";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Пайванд бо намуди тугма. Ба ҷои `<Button asChild>` (Radix) ё `render` (Base UI) —
 * ҳамон `buttonVariants` ба `<Link>` татбиқ мешавад, бинобар ин бо ҳарду версияи shadcn кор мекунад.
 */
export function LinkButton({
  variant,
  size,
  className,
  ...props
}: ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>) {
  return <Link data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
