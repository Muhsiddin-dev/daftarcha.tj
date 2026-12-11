"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { navFor } from "@/lib/nav";
import { useMe } from "@/lib/use-me";
import { logout } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";

export function MobileHeader() {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/90 px-4 backdrop-blur lg:hidden">
      <Brand />
      <button
        onClick={logout}
        aria-label="Баромадан"
        className="grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <LogOut className="size-5" />
      </button>
    </header>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const { data: me } = useMe();
  const items = navFor(me?.role).filter((i) => i.mobile);

  return (
    <nav
      aria-label="Менюи асосӣ"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-flow-col auto-cols-fr border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {items.map(({ href, shortLabel, icon: Icon, soon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        const cls = cn(
          "flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium",
          active ? "text-primary" : "text-muted-foreground",
          soon && "opacity-40",
        );
        const content = (
          <>
            <Icon className="size-5" aria-hidden />
            <span className="max-w-full truncate px-1">{shortLabel}</span>
          </>
        );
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
