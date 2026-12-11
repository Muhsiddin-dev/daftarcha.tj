"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppDialogContent as DialogContent } from "@/components/ui/app-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api-client";
import type { Debtor } from "@/lib/types";

interface Props {
  debtor: Debtor;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function EditDebtorDialog({ debtor, open, onOpenChange, onSaved }: Props) {
  const [form, setForm] = useState({
    first_name: debtor.first_name,
    last_name: debtor.last_name,
    whatsapp_phone: debtor.whatsapp_phone ?? "",
    notes: debtor.notes ?? "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    // PATCH: first_name/last_name-ро пок кардан мумкин нест (422)
    if (!form.first_name.trim() || !form.last_name.trim()) return setError("Ном ва насаб холӣ буда наметавонанд.");

    setSaving(true);
    try {
      await api(`debtors/${debtor.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          // WhatsApp ва эзоҳро бо null пок кардан мумкин аст
          whatsapp_phone: form.whatsapp_phone.trim() || null,
          notes: form.notes.trim() || null,
        }),
      });
      toast.success("Тағйирот сабт шуд.");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Сабт муяссар нашуд.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Таҳрири қарздор</DialogTitle>
            <DialogDescription>Қарзҳо ва пардохтҳо тағйир намеёбанд.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="e_first">Ном</Label>
              <Input id="e_first" value={form.first_name} onChange={set("first_name")} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="e_last">Насаб</Label>
              <Input id="e_last" value={form.last_name} onChange={set("last_name")} className="h-11" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="e_phone">WhatsApp</Label>
            <Input id="e_phone" type="tel" value={form.whatsapp_phone} onChange={set("whatsapp_phone")} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="e_notes">Эзоҳ</Label>
            <Textarea id="e_notes" rows={3} value={form.notes} onChange={set("notes")} />
          </div>

          <div aria-live="polite">{error && <p className="text-sm text-destructive">{error}</p>}</div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Бекор кардан</Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Сабт кардан
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
