"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { navFor } from "@/lib/nav";
import { useMe } from "@/lib/use-me";
import { logout } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";

export function Sidebar() {
  const pathname = usePathname();
  const { data: me } = useMe();

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col bg-sidebar px-3 py-5 text-sidebar-foreground lg:flex">
      <Brand className="mb-8 px-3 text-white" />

      <nav aria-label="Менюи асосӣ" className="flex-1 space-y-1">
        {navFor(me?.role).map(({ href, label, icon: Icon, soon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          const base = "flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium";

          if (soon) {
            return (
              <span key={href} aria-disabled className={cn(base, "cursor-not-allowed opacity-50")}>
                <Icon className="size-4" aria-hidden />
                <span className="flex-1">{label}</span>
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-xs">Ба зудӣ</span>
              </span>
            );
          }
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                base,
                "transition-colors hover:bg-sidebar-accent hover:text-white",
                active && "bg-sidebar-accent text-white",
              )}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={logout}
        className="flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-white"
      >
        <LogOut className="size-4" aria-hidden />
        Баромадан
      </button>
    </aside>
  );
}
