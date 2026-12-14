"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ActionBar } from "@/components/layout/action-bar";
import { FlowHeader } from "@/components/layout/flow-header";
import { api } from "@/lib/api-client";
import { formatMoney } from "@/lib/format";
import { ScanBasket, useBasket } from "./basket";

/** POS: скан (экрани пурра) → сабад → маълумоти одам → як POST /debtors (дар як транзаксия). */
export function NewDebtorForm() {
  const router = useRouter();
  const basket = useBasket();
  const [form, setForm] = useState({ first_name: "", last_name: "", whatsapp_phone: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setError(null);

    if (!form.first_name.trim() || !form.last_name.trim()) return setError("Ном ва насабро ворид кунед.");

    setSaving(true);
    try {
      const created = await api<{ id: number }>("debtors", {
        method: "POST",
        body: JSON.stringify({
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          ...(form.whatsapp_phone.trim() && { whatsapp_phone: form.whatsapp_phone.trim() }),
          ...(form.notes.trim() && { notes: form.notes.trim() }),
          items: basket.items, // холӣ [] — танҳо қарздор сохта мешавад
        }),
      });
      toast.success("Қарздор сабт шуд.");
      router.replace(`/debtors/${created.id}`);
    } catch (err) {
      // 404/409 бо рақами сатр: "Сатри 2: …" — ҳеҷ чиз сабт нашудааст
      setError(err instanceof Error ? err.message : "Сабт муяссар нашуд.");
    } finally {
      setSaving(false);
    }
  }

  const label = `Сабт кардан${basket.lines.length > 0 ? ` · ${formatMoney(basket.total)}` : ""}`;
  const errorBox = (
    <div aria-live="polite">
      {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4 pb-32 lg:pb-0">
      <FlowHeader title="Қарздори нав" subtitle="Скан кунед, баъд маълумотро пур кунед" backHref="/debtors" />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <Card>
          <CardHeader><CardTitle>Маҳсулот</CardTitle></CardHeader>
          <CardContent><ScanBasket basket={basket} /></CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Маълумоти қарздор</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div className="space-y-2">
                <Label htmlFor="first_name">Ном</Label>
                <Input id="first_name" autoComplete="off" value={form.first_name} onChange={set("first_name")} className="h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="last_name">Насаб</Label>
                <Input id="last_name" autoComplete="off" value={form.last_name} onChange={set("last_name")} className="h-11" />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsapp_phone">WhatsApp (ихтиёрӣ)</Label>
              <Input id="whatsapp_phone" type="tel" inputMode="tel" placeholder="+992…" value={form.whatsapp_phone} onChange={set("whatsapp_phone")} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Эзоҳ (ихтиёрӣ)</Label>
              <Textarea id="notes" rows={3} value={form.notes} onChange={set("notes")} />
            </div>

            <div className="hidden space-y-3 lg:block">
              {errorBox}
              <Button type="submit" disabled={saving} className="h-11 w-full text-base">
                {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
                {label}
              </Button>
              <p className="text-xs text-muted-foreground">
                Маблағи ниҳоӣ дар лаҳзаи сабт аз нархи склад ҳисоб мешавад. Агар ягон сатр хато бошад, ҳеҷ чиз сабт намешавад.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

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
