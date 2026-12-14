"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ActionBar } from "@/components/layout/action-bar";
import { FlowHeader } from "@/components/layout/flow-header";
import { api } from "@/lib/api-client";
import { normalizeDebtor, toNumber } from "@/lib/debtors";
import { formatMoney } from "@/lib/format";
import { ScanBasket, useBasket } from "./basket";

/** Қарз барои қарздори мавҷуд: скан → сабад → як POST /debts/batch (дар як транзаксия). */
export function AddDebtScreen() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const basket = useBasket();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data } = useSWR(`debtors/${id}`, (key: string) => api<Record<string, unknown>>(key));
  const debtor = data ? normalizeDebtor(data) : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (basket.lines.length === 0) return setError("Аввал ақаллан як маҳсулот илова кунед.");
    setError(null);
    setSaving(true);
    try {
      const res = await api<{ total_amount: string }>("debts/batch", {
        method: "POST",
        body: JSON.stringify({ debtor_id: Number(id), items: basket.items }),
      });
      toast.success(`Қарз илова шуд: ${formatMoney(toNumber(res.total_amount))}`);
      router.replace(`/debtors/${id}`);
    } catch (err) {
      // "Сатри N: …" — ҳеҷ чиз сабт нашудааст ва склад тағйир наёфтааст
      setError(err instanceof Error ? err.message : "Сабт муяссар нашуд.");
    } finally {
      setSaving(false);
    }
  }

  const label = `Қарз илова кардан${basket.lines.length > 0 ? ` · ${formatMoney(basket.total)}` : ""}`;
  const errorBox = (
    <div aria-live="polite">
      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl space-y-4 pb-32 lg:pb-0">
      <FlowHeader title="Қарз илова кардан" subtitle={debtor?.fullName} backHref={`/debtors/${id}`} />

      <Card>
        <CardHeader><CardTitle>Маҳсулот</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <ScanBasket basket={basket} />
          <div className="hidden space-y-3 lg:block">
            {errorBox}
            <Button type="submit" disabled={saving} className="h-11 w-full text-base">
              {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {label}
            </Button>
          </div>
        </CardContent>
      </Card>

      <ActionBar>
        {errorBox}
        <Button type="submit" disabled={saving} className="h-12 w-full text-base">
          {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {label}
        </Button>
      </ActionBar>
    </form>
  );
}
