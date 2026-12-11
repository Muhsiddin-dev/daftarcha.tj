"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, fetcher } from "@/lib/api-client";
import { formatDate, relativeTime } from "@/lib/format";
import type { Shop } from "@/lib/types";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import { setShop } from "@/lib/shop-context";
import { CreateShopDialog, ExtendSubscriptionDialog } from "./shop-dialogs";

function SubscriptionBadge({ shop }: { shop: Shop }) {
  if (shop.is_subscription_expired) {
    return <Badge variant="secondary" className="border-transparent bg-debt/10 font-medium text-debt">Тамом шудааст</Badge>;
  }
  if (!shop.subscription_expires_at) {
    return <Badge variant="secondary" className="border-transparent font-medium">Маҳдуд нест</Badge>;
  }
  return (
    <Badge variant="secondary" className="border-transparent bg-income/10 font-medium text-income">
      То {formatDate(shop.subscription_expires_at)}
    </Badge>
  );
}

export function ShopsView() {
  const router = useRouter();
  const { data, error, isLoading, mutate } = useSWR<Shop[]>("admin/shops", fetcher);
  const [extending, setExtending] = useState<Shop | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  async function toggleActive(shop: Shop) {
    const next = !shop.is_active;
    // Ғайрифаъол кардан фавран амал мекунад ва refresh-и соҳибро низ рад мекунад
    if (!next && !window.confirm(`«${shop.shop_name}»-ро ғайрифаъол мекунед? Соҳиб фавран дастрасиро гум мекунад.`)) return;
    setBusyId(shop.id);
    try {
      await api(`admin/shops/${shop.id}`, { method: "PATCH", body: JSON.stringify({ is_active: next }) });
      toast.success(next ? "Мағоза фаъол шуд." : "Мағоза ғайрифаъол шуд.");
      await mutate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Тағйир муяссар нашуд.");
    } finally {
      setBusyId(null);
    }
  }

  const actions = (s: Shop) => (
    <div className="flex flex-wrap justify-end gap-2">
      <Button
        size="sm"
        onClick={() => {
          setShop({ id: s.id, name: s.shop_name });
          router.push("/debtors");
        }}
      >
        Кушодан
      </Button>
      <Button size="sm" variant="outline" onClick={() => setExtending(s)}>Тамдид</Button>
      <Button size="sm" variant="ghost" disabled={busyId === s.id} onClick={() => toggleActive(s)}>
        {s.is_active ? "Ғайрифаъол кардан" : "Фаъол кардан"}
      </Button>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Мағозаҳо"
        description={data ? `${data.length} мағоза` : "Идоракунии мағозаҳо ва обуна"}
        actions={<CreateShopDialog onSaved={() => mutate()} />}
      />

      {error ? (
        <Card className="items-center gap-3 p-10 text-center">
          <p className="font-medium">Рӯйхат бор нашуд.</p>
          <p className="text-sm text-muted-foreground">{error.message}</p>
          <Button variant="outline" onClick={() => mutate()}>Дубора кӯшиш кардан</Button>
        </Card>
      ) : isLoading || !data ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : data.length === 0 ? (
        <Card className="items-center gap-3 p-12 text-center">
          <p className="font-medium">Мағоза ҳанӯз нест.</p>
          <p className="text-sm text-muted-foreground">Аввалин мағозаро созед.</p>
        </Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden p-0 lg:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Мағоза</TableHead>
                  <TableHead>Телефон</TableHead>
                  <TableHead className="text-right">Қарздорон</TableHead>
                  <TableHead>Охирин фаъолият</TableHead>
                  <TableHead>Обуна</TableHead>
                  <TableHead>Ҳолат</TableHead>
                  <TableHead className="pr-6"><span className="sr-only">Амал</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="pl-6">
                      <p className="font-medium">{s.shop_name}</p>
                      <p className="text-sm text-muted-foreground">{s.owner_name}</p>
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">{s.phone}</TableCell>
                    <TableCell className="text-right tabular-nums">{s.debtors_count}</TableCell>
                    <TableCell className="text-muted-foreground">{relativeTime(s.last_active_at)}</TableCell>
                    <TableCell><SubscriptionBadge shop={s} /></TableCell>
                    <TableCell>
                      <Badge variant="secondary" className={s.is_active ? "border-transparent bg-income/10 text-income" : "border-transparent bg-muted text-muted-foreground"}>
                        {s.is_active ? "Фаъол" : "Ғайрифаъол"}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-6">{actions(s)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <ul className="space-y-3 lg:hidden">
            {data.map((s) => (
              <li key={s.id}>
                <Card className="gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{s.shop_name}</p>
                      <p className="text-sm text-muted-foreground">{s.owner_name} · <span className="tabular-nums">{s.phone}</span></p>
                    </div>
                    <Badge variant="secondary" className={s.is_active ? "border-transparent bg-income/10 text-income" : "border-transparent bg-muted text-muted-foreground"}>
                      {s.is_active ? "Фаъол" : "Ғайрифаъол"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span>Қарздорон: <b className="text-foreground tabular-nums">{s.debtors_count}</b></span>
                    <span>Фаъолият: {relativeTime(s.last_active_at)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <SubscriptionBadge shop={s} />
                    {actions(s)}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      {extending && (
        <ExtendSubscriptionDialog shop={extending} onClose={() => setExtending(null)} onSaved={() => mutate()} />
      )}
    </div>
  );
}
