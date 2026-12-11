"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppDialogContent as DialogContent } from "@/components/ui/app-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api-client";
import { formatMoney } from "@/lib/format";
import type { Debtor } from "@/lib/types";

interface Props {
  debtor: Debtor | null;
  onClose: () => void;
  onSaved: () => void;
}

export function PaymentDialog({ debtor, onClose, onSaved }: Props) {
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setAmount("");
    setNotes("");
    setError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!debtor) return;

    const value = Number(amount.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) return setError("Маблағи дурустро ворид кунед.");
    // Бекенд ҳоло пардохти изофиро манъ намекунад, аммо дар UI пешгирӣ мекунем
    if (value > debtor.total_outstanding) {
      return setError("Маблағ аз қарзи боқимонда зиёд аст.");
    }

    setSaving(true);
    try {
      // POST /payments — shop_id аз токен гирифта мешавад, фиристодан лозим нест
      await api("payments", {
        method: "POST",
        body: JSON.stringify({
          debtor_id: debtor.id,
          amount: value,
          ...(notes.trim() && { notes: notes.trim() }),
        }),
      });
      toast.success("Пардохт сабт шуд.");
      reset();
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Пардохт сабт нашуд.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={!!debtor}
      onOpenChange={(open) => {
        if (!open) {
          reset();
          onClose();
        }
      }}
    >
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Пардохт сабт кардан</DialogTitle>
            <DialogDescription>
              {debtor?.fullName}
              {debtor && ` · қарзи боқимонда ${formatMoney(debtor.total_outstanding)}`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="amount">Маблағ (сом.)</Label>
            <Input
              id="amount"
              inputMode="decimal"
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-invalid={!!error}
              aria-describedby={error ? "amount-error" : undefined}
              className="h-11"
            />
            {error && <p id="amount-error" className="text-sm text-destructive">{error}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Эзоҳ (ихтиёрӣ)</Label>
            <Input id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Масалан: пардохти нақдӣ" className="h-11" />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Бекор кардан</Button>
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
