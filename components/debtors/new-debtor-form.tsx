"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api-client";
import { formatMoney } from "@/lib/format";
import { BasketList, ScanPanel, useBasket } from "./basket";

/** POS: скан → сабад → маълумоти одам → як POST /debtors (дар як транзаксия). */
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
      router.push(`/debtors/${created.id}`);
    } catch (err) {
      // 404/409 бо рақами сатр: "Сатри 2: …" — ҳеҷ чиз сабт нашудааст
      setError(err instanceof Error ? err.message : "Сабт муяссар нашуд.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2">
          <Link href="/debtors"><ArrowLeft className="size-4" aria-hidden />Қарздорон</Link>
        </Button>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">Қарздори нав</h1>
        <p className="mt-1 text-muted-foreground">Маҳсулотро бо камера скан кунед, баъд маълумоти қарздорро пур кунед.</p>
      </header>

      <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <Card>
          <CardHeader><CardTitle>Маҳсулот</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <ScanPanel onProduct={basket.add} />
            <BasketList basket={basket} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Маълумоти қарздор</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="first_name">Ном</Label>
              <Input id="first_name" value={form.first_name} onChange={set("first_name")} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="last_name">Насаб</Label>
              <Input id="last_name" value={form.last_name} onChange={set("last_name")} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="whatsapp_phone">WhatsApp (ихтиёрӣ)</Label>
              <Input id="whatsapp_phone" type="tel" inputMode="tel" placeholder="+992…" value={form.whatsapp_phone} onChange={set("whatsapp_phone")} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Эзоҳ (ихтиёрӣ)</Label>
              <Textarea id="notes" rows={3} value={form.notes} onChange={set("notes")} />
            </div>

            <div aria-live="polite">
              {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            </div>

            <Button type="submit" disabled={saving} className="h-11 w-full text-base">
              {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Сабт кардан{basket.lines.length > 0 && ` · ${formatMoney(basket.total)}`}
            </Button>
            <p className="text-xs text-muted-foreground">
              Маблағи ниҳоӣ дар лаҳзаи сабт аз нархи склад ҳисоб мешавад. Агар ягон сатр хато бошад, ҳеҷ чиз сабт намешавад.
            </p>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
