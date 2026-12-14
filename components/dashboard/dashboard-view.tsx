"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Calculator, HandCoins, Store, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/debtors/status-badge";
import { fetcher } from "@/lib/api-client";
import { normalizeDebtorList, toNumber } from "@/lib/debtors";
import { formatMoney, todayLabel } from "@/lib/format";
import type { AdminStats, ShopStats, Stats } from "@/lib/types";
import { InstallPrompt } from "@/components/layout/install-prompt";
import { PageHeader } from "@/components/layout/page-header";
import { StatCard } from "./stat-card";

export function DashboardView() {
  const { data, error, isLoading, mutate } = useSWR<Stats>("stats", fetcher, { refreshInterval: 60_000 });
  const [today, setToday] = useState("");

useEffect(() => {
  setToday(todayLabel());
}, []);

return (
  <div className="space-y-6">
    <InstallPrompt />
    <PageHeader
      title="Саҳифаи асосӣ"
      description={today || undefined}
        actions={
          data?.role === "SHOP_OWNER" ? (
            <LinkButton href="/debtors/new">Қарздори нав</LinkButton>
          ) : data?.role === "SUPER_ADMIN" ? (
            <LinkButton href="/shops">Идоракунии мағозаҳо</LinkButton>
          ) : undefined
        }
      />

      {error ? (
        <Card className="items-center gap-3 p-10 text-center">
          <p className="font-medium">Маълумот бор нашуд.</p>
          <p className="text-sm text-muted-foreground">{error.message}</p>
          <Button variant="outline" onClick={() => mutate()}>Дубора кӯшиш кардан</Button>
        </Card>
      ) : isLoading || !data ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
      ) : data.role === "SHOP_OWNER" ? (
        <ShopDashboard stats={data} />
      ) : (
        <AdminDashboard stats={data} />
      )}
    </div>
  );
}

function ShopDashboard({ stats }: { stats: ShopStats }) {
  return (
    <>
      <section aria-label="Нишондиҳандаҳо" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          className="col-span-2 xl:col-span-1"
          tone="ink"
          label="Қарзи боқимонда"
          value={formatMoney(toNumber(stats.total_debt_amount))}
          hint="Қарз минус пардохтҳо"
          icon={HandCoins}
        />
        <StatCard label="Ҳамаи қарздорон" value={String(stats.total_debtors)} icon={Users} />
        <StatCard
          label="Қарзи боқимонда доранд"
          value={String(stats.active_debtors_count)}
          hint={`Қисман пардохт кардаанд: ${stats.partially_paid_debtors_count}`}
          icon={Wallet}
          valueClassName="text-debt"
        />
        <StatCard
          label="Миёнаи қарз"
          value={formatMoney(toNumber(stats.average_debt_per_debtor))}
          hint="Барои як қарздор"
          icon={Calculator}
        />
      </section>

      <TopDebtors />
    </>
  );
}

/** Аз 50 қарздори аввали рӯйхат — онҳое, ки қарзи калонтарин доранд (тартиб дар браузер). */
function TopDebtors() {
  const { data, isLoading } = useSWR("debtors?limit=50", fetcher);
  const top = normalizeDebtorList(data)
    .filter((d) => d.total_outstanding > 0)
    .sort((a, b) => b.total_outstanding - a.total_outstanding)
    .slice(0, 5);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>Қарзи калонтарин</CardTitle>
        <LinkButton href="/debtors" variant="link" size="sm" className="px-0">Ҳамаро дидан</LinkButton>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-48" />
        ) : top.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Қарзи боқимонда нест.</p>
        ) : (
          <ul className="divide-y">
            {top.map((d) => (
              <li key={d.id}>
                <Link href={`/debtors/${d.id}`} className="flex items-center justify-between gap-3 py-3 hover:opacity-80">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{d.fullName}</p>
                    <p className="text-sm text-muted-foreground tabular-nums">{d.whatsapp_phone ?? "—"}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-semibold tabular-nums">{formatMoney(d.total_outstanding)}</span>
                    <StatusBadge status={d.payment_status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function AdminDashboard({ stats }: { stats: AdminStats }) {
  return (
    <section aria-label="Нишондиҳандаҳои платформа" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <StatCard
        className="col-span-2 xl:col-span-1"
        tone="ink"
        label="Қарзи холиси платформа"
        value={formatMoney(toNumber(stats.total_platform_debt_amount))}
        icon={HandCoins}
      />
      <StatCard
        label="Мағозаҳо"
        value={String(stats.total_shops)}
        hint={`Фаъол (бо обунаи амалкунанда): ${stats.active_shops}`}
        icon={Store}
      />
      <StatCard label="Қарздорон дар платформа" value={String(stats.total_debtors_platform)} icon={Users} />
      <StatCard className="col-span-2 xl:col-span-1" label="Шумораи қарзҳо" value={String(stats.total_debts_count)} icon={Calculator} />
    </section>
  );
}
