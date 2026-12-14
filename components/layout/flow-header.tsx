import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * Сарлавҳаи экрани амал. Дар телефон — навори торики часпак бо тугмаи «Ба қафо» (мисли барнома),
 * дар компютер — сарлавҳаи оддӣ.
 */
export function FlowHeader({ title, subtitle, backHref }: { title: string; subtitle?: string; backHref: string }) {
  return (
    <header className="flex items-center gap-1 max-lg:sticky max-lg:top-0 max-lg:z-30 max-lg:-mx-4 max-lg:-mt-6 max-lg:mb-2 max-lg:bg-sidebar max-lg:px-2 max-lg:pb-3 max-lg:pt-[max(0.75rem,env(safe-area-inset-top))] max-lg:text-white">
      <Link
        href={backHref}
        aria-label="Ба қафо"
        className="grid size-11 shrink-0 place-items-center rounded-full active:bg-white/10 lg:hover:bg-muted"
      >
        <ArrowLeft className="size-5" aria-hidden />
      </Link>
      <div className="min-w-0">
        <h1 className="truncate text-lg font-semibold tracking-tight lg:text-2xl">{title}</h1>
        {subtitle && <p className="truncate text-sm text-white/70 lg:text-muted-foreground">{subtitle}</p>}
      </div>
    </header>
  );
}
