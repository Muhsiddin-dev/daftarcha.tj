"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { isFlowRoute, navFor } from "@/lib/nav";
import { useMe } from "@/lib/use-me";
import { logout } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";

/** Сарлавҳаи торик — мисли навори боло дар барнома; зери статус-бар (safe-area) ҷойгир мешавад. */
export function MobileHeader() {
  const pathname = usePathname();
  if (isFlowRoute(pathname)) return null; // экранҳои скан сарлавҳаи худро доранд

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between bg-sidebar px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white lg:hidden">
      <Brand className="text-white" />
      <button
        onClick={logout}
        aria-label="Баромадан"
        className="grid size-11 place-items-center rounded-full text-white/80 active:bg-white/10"
      >
        <LogOut className="size-5" />
      </button>
    </header>
  );
}

/** Навигатсияи поёнӣ бо нишондиҳандаи фаъол (мисли барномаҳои телефон). */
export function MobileNav() {
  const pathname = usePathname();
  const { data: me } = useMe();
  if (isFlowRoute(pathname)) return null;

  const items = navFor(me?.role).filter((i) => i.mobile);

  return (
    <nav
      aria-label="Менюи асосӣ"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-flow-col auto-cols-fr border-t bg-card/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      {items.map(({ href, shortLabel, icon: Icon, soon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        const content = (
          <>
            <span
              className={cn(
                "grid h-8 w-14 place-items-center rounded-full transition-colors",
                active ? "bg-primary/12 text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-[22px]" strokeWidth={active ? 2.4 : 2} aria-hidden />
            </span>
            <span className={cn("max-w-full truncate text-[11px] leading-none", active ? "font-semibold text-primary" : "text-muted-foreground")}>
              {shortLabel}
            </span>
          </>
        );
        const cls = cn("flex h-16 flex-col items-center justify-center gap-1 active:scale-95 transition-transform", soon && "opacity-40");
        return soon ? (
          <span key={href} aria-disabled className={cls}>{content}</span>
        ) : (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cls}>
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
