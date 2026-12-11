"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api-client";

const EMPTY = { first_name: "", last_name: "", phone: "", initial_debt_amount: "", initial_debt_item: "" };

export function AddDebtorDialog({ onSaved }: { onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!form.first_name.trim()) return setError("Номро ворид кунед.");
    const amount = form.initial_debt_amount ? Number(form.initial_debt_amount.replace(",", ".")) : 0;
    if (!Number.isFinite(amount) || amount < 0) return setError("Маблағи қарз нодуруст аст.");

    setSaving(true);
    try {
      // ⚠️ first_name / last_name / phone — номҳои тахминӣ; бо DebtorCreate мувофиқ кунед.
      // initial_debt_amount ва initial_debt_item — аз README-и бекенд.
      await api("debtors", {
        method: "POST",
        body: JSON.stringify({
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim() || undefined,
          phone: form.phone.trim() || undefined,
          initial_debt_amount: amount,
          ...(amount > 0 && form.initial_debt_item.trim() && { initial_debt_item: form.initial_debt_item.trim() }),
        }),
      });
      toast.success("Қарздор илова шуд.");
      setForm(EMPTY);
      setOpen(false);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Қарздор илова нашуд.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setForm(EMPTY); setError(null); } }}>
      <DialogTrigger >
        <Button><Plus className="size-4" aria-hidden />Қарздор илова кардан</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Қарздори нав</DialogTitle>
            <DialogDescription>Агар қарзи аввалин бошад, маблағро низ ворид кунед.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="first_name">Ном</Label>
              <Input id="first_name" value={form.first_name} onChange={set("first_name")} autoFocus className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="last_name">Насаб</Label>
              <Input id="last_name" value={form.last_name} onChange={set("last_name")} className="h-11" />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone">Телефон</Label>
            <Input id="phone" type="tel" inputMode="tel" value={form.phone} onChange={set("phone")} className="h-11" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="initial_debt_amount">Қарзи аввалин (сом.)</Label>
              <Input id="initial_debt_amount" inputMode="decimal" value={form.initial_debt_amount} onChange={set("initial_debt_amount")} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="initial_debt_item">Барои чӣ?</Label>
              <Input id="initial_debt_item" value={form.initial_debt_item} onChange={set("initial_debt_item")} placeholder="Қарзи ибтидоӣ" className="h-11" />
            </div>
          </div>

          <div aria-live="polite">{error && <p className="text-sm text-destructive">{error}</p>}</div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Бекор кардан</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Илова кардан
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
