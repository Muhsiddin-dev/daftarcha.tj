"use client";

import { useState } from "react";
import useSWR from "swr";
import { ChevronRight, Search, Store } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppDialogContent as DialogContent } from "@/components/ui/app-dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { fetcher } from "@/lib/api-client";
import { setShop, useShop } from "@/lib/shop-context";
import type { Shop } from "@/lib/types";
import { useMe } from "@/lib/use-me";

/** Рӯйхати мағозаҳо барои интихоб (SuperAdmin). Сатрҳо барои ламс калон ҳастанд. */
export function ShopPicker({ onPicked }: { onPicked?: () => void }) {
  const { data, error, isLoading, mutate } = useSWR<Shop[]>("admin/shops", fetcher);
  const [q, setQ] = useState("");
  const list = (data ?? []).filter((s) =>
    `${s.shop_name} ${s.owner_name} ${s.phone}`.toLowerCase().includes(q.trim().toLowerCase()),
  );

  if (error) {
    return (
      <div className="space-y-3 text-center">
        <p className="text-sm text-muted-foreground">{error.message}</p>
        <Button variant="outline" onClick={() => mutate()}>Дубора кӯшиш кардан</Button>
      </div>
    );
  }
  if (isLoading || !data) return <Skeleton className="h-40 rounded-xl" />;

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ҷустуҷӯи мағоза" aria-label="Ҷустуҷӯи мағоза" className="h-11 pl-9" />
      </div>

      {list.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Мағоза ёфт нашуд.</p>
      ) : (
        <ul className="max-h-[50dvh] divide-y overflow-y-auto rounded-xl border bg-card">
          {list.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => {
                  setShop({ id: s.id, name: s.shop_name });
                  onPicked?.();
                }}
                className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/60 active:bg-muted"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Store className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{s.shop_name}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {s.owner_name} · {s.debtors_count} қарздор
                  </span>
                </span>
                {!s.is_active && (
                  <Badge variant="secondary" className="border-transparent bg-muted text-muted-foreground">Ғайрифаъол</Badge>
                )}
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Атрофи саҳифаҳои мағоза (қарздорон, склад). Shop Owner — бе тағйир.
 * SuperAdmin — аввал мағоза интихоб мекунад, баъд ҳамаи вазифаҳои соҳибро аз номи ӯ иҷро мекунад.
 */
export function ShopScope({ children }: { children: React.ReactNode }) {
  const { data: me } = useMe();
  const shop = useShop();
  const [switching, setSwitching] = useState(false);

  if (!me) return <Skeleton className="h-40 rounded-xl" />;
  if (me.role !== "SUPER_ADMIN") return <>{children}</>;

  return (
    <div className="space-y-4">
      {shop ? (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-primary/10 px-4 py-2.5 text-sm">
          <span className="flex min-w-0 items-center gap-2">
            <Store className="size-4 shrink-0 text-primary" aria-hidden />
            <span className="truncate">
              Мағоза: <b>{shop.name}</b>
            </span>
          </span>
          <Button size="sm" variant="outline" onClick={() => setSwitching(true)}>Иваз кардан</Button>
        </div>
      ) : null}

      {shop ? (
        // key — ҳангоми иваз кардани мағоза саҳифа аз нав сохта мешавад (ҳолати пештара намемонад)
        <div key={shop.id}>{children}</div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Аввал мағозаро интихоб кунед</CardTitle>
            <p className="text-sm text-muted-foreground">
              Шумо SuperAdmin ҳастед: қарздорон ва склади ҳар як мағозаро аз номи он идора карда метавонед.
            </p>
          </CardHeader>
          <CardContent><ShopPicker /></CardContent>
        </Card>
      )}

      <Dialog open={switching} onOpenChange={setSwitching}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Мағозаро интихоб кунед</DialogTitle>
            <DialogDescription>Маълумот ва амалҳо ба мағозаи интихобшуда тааллуқ доранд.</DialogDescription>
          </DialogHeader>
          <ShopPicker onPicked={() => setSwitching(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
