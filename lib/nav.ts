import { BarChart3, HandCoins, LayoutDashboard, Package, Settings, Store, type LucideIcon } from "lucide-react";
import type { Role } from "./types";

export interface NavItem {
  href: string;
  label: string;
  shortLabel: string; // барои навигатсияи поёнии телефон
  icon: LucideIcon;
  roles?: Role[]; // агар нест — барои ҳама (SuperAdmin ва Shop Owner)
  soon?: boolean; // саҳифа ҳанӯз сохта нашудааст
  mobile?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Саҳифаи асосӣ", shortLabel: "Асосӣ", icon: LayoutDashboard, mobile: true },
  { href: "/debtors", label: "Қарздорон", shortLabel: "Қарздорон", icon: HandCoins, mobile: true },
  { href: "/products", label: "Склад", shortLabel: "Склад", icon: Package, mobile: true },
  { href: "/shops", label: "Мағозаҳо", shortLabel: "Мағозаҳо", icon: Store, roles: ["SUPER_ADMIN"], mobile: true },
  { href: "/reports", label: "Ҳисоботҳо", shortLabel: "Ҳисобот", icon: BarChart3, soon: true },
  { href: "/settings", label: "Танзимот", shortLabel: "Танзимот", icon: Settings, soon: true },
];

export function navFor(role?: Role) {
  return NAV_ITEMS.filter((i) => !i.roles || (role && i.roles.includes(role)));
}

/** Экранҳои пурраи амал (скан, қабул): навигатсияи поёнӣ ва сарлавҳаи умумӣ пинҳон мешаванд. */
export function isFlowRoute(pathname: string) {
  return /^\/debtors\/new$|^\/debtors\/[^/]+\/debt$|^\/products\/receive$/.test(pathname);
}
