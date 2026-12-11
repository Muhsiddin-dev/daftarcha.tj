"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { ArrowLeft, CircleCheck, HandCoins, Loader2, MessageCircle, Pencil, Plus, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppDialogContent as DialogContent } from "@/components/ui/app-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/dashboard/stat-card";
import { ApiError, api } from "@/lib/api-client";
import { normalizeDebtorDetail } from "@/lib/debtors";
import { formatDateTime, formatMoney } from "@/lib/format";
import { AddDebtDialog } from "./add-debt-dialog";
import { EditDebtorDialog } from "./edit-debtor-dialog";
import { PaymentDialog } from "./payment-dialog";
import { StatusBadge } from "./status-badge";

export function DebtorDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, isLoading, mutate } = useSWR(`debtors/${id}`, (key: string) =>
    api<Record<string, unknown>>(key),
  );
  const debtor = data ? normalizeDebtorDetail(data) : null;

  const [paying, setPaying] = useState(false);
  const [addingDebt, setAddingDebt] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  async function remove() {
    if (!debtor) return;
    setDeleteBusy(true);
    try {
      await api(`debtors/${debtor.id}`, { method: "DELETE" }); // 204 — бе тана
      toast.success("Қарздор нест карда шуд.");
      router.replace("/debtors");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Нест кардан муяссар нашуд.");
      setDeleteBusy(false);
    }
  }

  const back = (
    <Button asChild variant="ghost" size="sm" className="-ml-2">
      <Link href="/debtors"><ArrowLeft className="size-4" aria-hidden />Қарздорон</Link>
    </Button>
  );

  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="space-y-4">
        {back}
        <Card className="items-center gap-3 p-10 text-center">
          <p className="font-medium">{notFound ? "Қарздор ёфт нашуд." : "Маълумот бор нашуд."}</p>
          {!notFound && <Button variant="outline" onClick={() => mutate()}>Дубора кӯшиш кардан</Button>}
        </Card>
      </div>
    );
  }

  if (isLoading || !debtor) {
    return (
      <div className="space-y-4">
        {back}
        <Skeleton className="h-20 rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        {back}
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{debtor.fullName}</h1>
              <StatusBadge status={debtor.payment_status} />
            </div>
            <p className="mt-1 flex items-center gap-2 text-muted-foreground tabular-nums">
              {debtor.whatsapp_phone && <MessageCircle className="size-4" aria-hidden />}
              {debtor.whatsapp_phone ?? "WhatsApp нест"}
            </p>
            {debtor.notes && <p className="mt-2 max-w-xl text-sm">{debtor.notes}</p>}
          </div>

          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            {debtor.total_outstanding > 0 && <Button className="flex-1 sm:flex-none" onClick={() => setPaying(true)}>Пардохт сабт кардан</Button>}
            <Button variant="outline" onClick={() => setAddingDebt(true)}><Plus className="size-4" aria-hidden />Қарз</Button>
            <Button variant="outline" size="icon" aria-label="Таҳрир" onClick={() => setEditing(true)}><Pencil className="size-4" /></Button>
            <Button variant="outline" size="icon" aria-label="Нест кардан" onClick={() => setDeleting(true)}><Trash2 className="size-4 text-debt" /></Button>
          </div>
        </div>
      </div>

      <section aria-label="Боланс" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <StatCard label="Ҳамаи қарз" value={formatMoney(debtor.total_debt)} icon={HandCoins} />
        <StatCard label="Пардохт шудааст" value={formatMoney(debtor.total_paid)} icon={CircleCheck} valueClassName="text-income" />
        <StatCard className="col-span-2 sm:col-span-1" tone="ink" label="Боқимонда" value={formatMoney(debtor.total_outstanding)} icon={Wallet} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Қарзҳо</CardTitle></CardHeader>
          <CardContent>
            {debtor.debts.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Қарз ҳанӯз сабт нашудааст.</p>
            ) : (
              <ul className="divide-y">
                {debtor.debts.map((d) => (
                  <li key={d.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{d.item_name}</p>
                      <p className="text-sm text-muted-foreground tabular-nums">
                        {formatMoney(d.unit_price)} × {d.quantity} · {formatDateTime(d.created_at)}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">{formatMoney(d.total_amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Пардохтҳо</CardTitle></CardHeader>
          <CardContent>
            {debtor.payments.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">Пардохт ҳанӯз нест.</p>
            ) : (
              <ul className="divide-y">
                {debtor.payments.map((p) => (
                  <li key={p.id} className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="font-medium">{p.notes ?? "Пардохт"}</p>
                      <p className="text-sm text-muted-foreground">{formatDateTime(p.created_at)}</p>
                    </div>
                    <span className="font-semibold text-income tabular-nums">+{formatMoney(p.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <PaymentDialog debtor={paying ? debtor : null} onClose={() => setPaying(false)} onSaved={() => mutate()} />
      <AddDebtDialog debtorId={debtor.id} open={addingDebt} onOpenChange={setAddingDebt} onSaved={() => mutate()} />
      {/* key — то ки форма ҳангоми кушодан бо маълумоти нав пур шавад */}
      <EditDebtorDialog key={`${editing}`} debtor={debtor} open={editing} onOpenChange={setEditing} onSaved={() => mutate()} />

      <Dialog open={deleting} onOpenChange={(o) => !deleteBusy && setDeleting(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Қарздорро нест мекунед?</DialogTitle>
            <DialogDescription>
              «{debtor.fullName}» бо ҳамаи қарзҳо ва пардохтҳояш нест мешавад. Ин амал барнагардонданист.
              Маҳсулоти склад барнагардонида мешавад (мол воқеан дода шудааст).
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" disabled={deleteBusy} onClick={() => setDeleting(false)}>Не, бекор кардан</Button>
            <Button variant="destructive" disabled={deleteBusy} onClick={remove}>
              {deleteBusy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Ҳа, нест кардан
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
