"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppDialogContent as DialogContent } from "@/components/ui/app-dialog";
import { api } from "@/lib/api-client";
import { toNumber } from "@/lib/debtors";
import { formatMoney } from "@/lib/format";
import { BasketList, ScanPanel, useBasket } from "./basket";

interface Props {
  debtorId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Қарз барои қарздори мавҷуд: сабад → як POST /debts/batch (дар як транзаксия). */
export function AddDebtDialog({ debtorId, open, onOpenChange, onSaved }: Props) {
  const basket = useBasket();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close(next: boolean) {
    if (!next) {
      basket.clear();
      setError(null);
    }
    onOpenChange(next);
  }

  async function submit() {
    if (saving) return;
    if (basket.lines.length === 0) return setError("Аввал ақаллан як маҳсулот илова кунед.");
    setError(null);
    setSaving(true);
    try {
      const res = await api<{ total_amount: string }>("debts/batch", {
        method: "POST",
        body: JSON.stringify({ debtor_id: debtorId, items: basket.items }),
      });
      toast.success(`Қарз илова шуд: ${formatMoney(toNumber(res.total_amount))}`);
      basket.clear();
      onSaved();
      onOpenChange(false);
    } catch (err) {
      // "Сатри N: …" — ҳеҷ чиз сабт нашудааст ва склад тағйир наёфтааст
      setError(err instanceof Error ? err.message : "Сабт муяссар нашуд.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Қарз илова кардан</DialogTitle>
          <DialogDescription>Маҳсулотро скан кунед; склад худкор кам мешавад.</DialogDescription>
        </DialogHeader>

        <ScanPanel onProduct={basket.add} />
        <BasketList basket={basket} />

        <div aria-live="polite">
          {error && <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => close(false)}>Бекор кардан</Button>
          <Button type="button" disabled={saving} onClick={submit}>
            {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
            Сабт кардан{basket.lines.length > 0 && ` · ${formatMoney(basket.total)}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
