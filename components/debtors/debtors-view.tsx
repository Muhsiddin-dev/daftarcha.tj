"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import { Loader2, Plus, Search, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, fetcher } from "@/lib/api-client";
import { normalizeDebtorList, toNumber } from "@/lib/debtors";
import { formatMoney } from "@/lib/format";
import type { Debtor, PaymentStatus, Stats } from "@/lib/types";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { PaymentDialog } from "./payment-dialog";
import { StatusBadge } from "./status-badge";

const PAGE = 30;

type Filter = "all" | PaymentStatus;
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Ҳама" },
  { value: "debtor", label: "Қарздор" },
  { value: "partial", label: "Қисман пардохт" },
  { value: "paid", label: "Пардохт шудааст" },
];

const fetchPage = async (key: string) => normalizeDebtorList(await api<unknown>(key));

export function DebtorsView() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [paying, setPaying] = useState<Debtor | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  // GET /debtors?search=&payment_status=&skip=&limit=  (филтр ва ҷамъҳо дар SQL)
  const { data, error, isLoading, size, setSize, mutate } = useSWRInfinite<Debtor[]>(
    (index, previous) => {
      if (previous && previous.length < PAGE) return null; // саҳифаи охир
      const p = new URLSearchParams({ skip: String(index * PAGE), limit: String(PAGE) });
      if (debounced) p.set("search", debounced);
      if (filter !== "all") p.set("payment_status", filter);
      return `debtors?${p}`;
    },
    fetchPage,
  );

  useEffect(() => {
    void setSize(1);
  }, [debounced, filter, setSize]);

  const items = data?.flat() ?? [];
  const hasMore = !!data && data[data.length - 1]?.length === PAGE;
  const loadingMore = size > 0 && !!data && typeof data[size - 1] === "undefined";

  // Ҷамъи дақиқи боқимонда аз /stats (на аз саҳифаи боршуда)
  const { data: stats } = useSWR<Stats>("stats", fetcher);
  const shopStats = stats?.role === "SHOP_OWNER" ? stats : null;

  // Клик ба ҳар ҷои сатр → профили қарздор (тугма ва пайвандҳо худашон кор мекунанд)
  function openRow(e: React.MouseEvent, id: number) {
    if ((e.target as HTMLElement).closest("a,button")) return;
    router.push(`/debtors/${id}`);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Қарздорон"
        description={
          shopStats
            ? `${shopStats.total_debtors} нафар · қарзи боқимонда ${formatMoney(toNumber(shopStats.total_debt_amount))}`
            : "Рӯйхати қарздорон"
        }
        actions={
          <LinkButton href="/debtors/new"><Plus className="size-4" aria-hidden />Қарздори нав</LinkButton>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ҷустуҷӯ аз рӯи ном, насаб ё телефон"
            aria-label="Ҷустуҷӯи қарздор"
            className="h-10 pl-9"
          />
        </div>

        <div role="group" aria-label="Филтр аз рӯи ҳолат" className="flex gap-1 overflow-x-auto rounded-lg bg-muted p-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              aria-pressed={filter === f.value}
              className={cn(
                "h-8 shrink-0 rounded-md px-3 text-sm font-medium text-muted-foreground transition-colors",
                filter === f.value && "bg-card text-foreground shadow-sm",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <Card className="items-center gap-3 p-10 text-center">
          <p className="font-medium">Рӯйхат бор нашуд.</p>
          <p className="text-sm text-muted-foreground">{error.message}</p>
          <Button variant="outline" onClick={() => mutate()}>Дубора кӯшиш кардан</Button>
        </Card>
      ) : isLoading || !data ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : items.length === 0 ? (
        <Card className="items-center gap-3 p-12 text-center">
          <UserX className="size-8 text-muted-foreground" aria-hidden />
          <p className="font-medium">Қарздор ёфт нашуд.</p>
          <p className="text-sm text-muted-foreground">
            {!debounced && filter === "all" ? "Аввалин қарздорро илова кунед." : "Ҷустуҷӯ ё филтрро иваз кунед."}
          </p>
          {!debounced && filter === "all" && (
            <LinkButton href="/debtors/new">Қарздори нав</LinkButton>
          )}
        </Card>
      ) : (
        <>
          {/* Компютер: ҷадвал */}
          <Card className="hidden overflow-hidden p-0 md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Қарздор</TableHead>
                  <TableHead>WhatsApp</TableHead>
                  <TableHead>Ҳолат</TableHead>
                  <TableHead className="text-right">Ҳамаи қарз</TableHead>
                  <TableHead className="text-right">Боқимонда</TableHead>
                  <TableHead className="w-48 pr-6"><span className="sr-only">Амал</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((d) => (
                  <TableRow key={d.id} onClick={(e) => openRow(e, d.id)} className="cursor-pointer hover:bg-muted/50">
                    <TableCell className="pl-6 font-medium">
                      <Link href={`/debtors/${d.id}`} className="hover:text-primary hover:underline">{d.fullName}</Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">{d.whatsapp_phone ?? "—"}</TableCell>
                    <TableCell><StatusBadge status={d.payment_status} /></TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">{formatMoney(d.total_debt)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{formatMoney(d.total_outstanding)}</TableCell>
                    <TableCell className="pr-6 text-right">
                      {d.total_outstanding > 0 && (
                        <Button size="sm" variant="outline" onClick={() => setPaying(d)}>Пардохт сабт кардан</Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          {/* Телефон: рӯйхати корт */}
          <ul className="space-y-3 md:hidden">
            {items.map((d) => (
              <li key={d.id}>
                <Card className="relative gap-3 p-4 transition-colors active:bg-muted/60">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/debtors/${d.id}`} className="min-w-0 after:absolute after:inset-0 after:content-['']">
                      <p className="truncate font-medium">{d.fullName}</p>
                      <p className="text-sm text-muted-foreground tabular-nums">{d.whatsapp_phone ?? "—"}</p>
                    </Link>
                    <StatusBadge status={d.payment_status} />
                  </div>
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xl font-semibold tabular-nums">{formatMoney(d.total_outstanding)}</p>
                      <p className="text-sm text-muted-foreground">Боқимонда</p>
                    </div>
                    {d.total_outstanding > 0 && (
                      <Button size="sm" className="relative z-10" onClick={() => setPaying(d)}>Пардохт сабт кардан</Button>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>

          {hasMore && (
            <div className="flex justify-center">
              <Button variant="outline" disabled={loadingMore} onClick={() => setSize(size + 1)}>
                {loadingMore && <Loader2 className="size-4 animate-spin" aria-hidden />}
                Бештар нишон додан
              </Button>
            </div>
          )}
        </>
      )}

      <PaymentDialog debtor={paying} onClose={() => setPaying(null)} onSaved={() => mutate()} />
    </div>
  );
}
