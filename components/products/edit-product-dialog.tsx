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
import type { Product } from "@/lib/types";

export function EditProductDialog({ product, onClose, onSaved }: {
  product: Product;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: product.name,
    price: String(product.price),
    barcode: product.barcode,
    quantity: String(product.quantity),
  });
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);

    const price = Number(form.price.replace(",", "."));
    const quantity = Number(form.quantity);
    if (!form.name.trim() || !form.barcode.trim()) return setError("Ном ва кодро ворид кунед.");
    if (!Number.isFinite(price) || price <= 0) return setError("Нархи дурустро ворид кунед.");
    if (!Number.isInteger(quantity) || quantity < 0) return setError("Миқдор бояд адади бутуни ғайриманфӣ бошад.");

    // PATCH: танҳо майдонҳои тағйирёфта
    const patch: Record<string, unknown> = {};
    if (form.name.trim() !== product.name) patch.name = form.name.trim();
    if (form.barcode.trim() !== product.barcode) patch.barcode = form.barcode.trim();
    if (price !== product.price) patch.price = price;
    if (quantity !== product.quantity) patch.quantity = quantity;
    if (Object.keys(patch).length === 0) return onClose();

    setBusy(true);
    try {
      await api(`products/${product.id}`, { method: "PATCH", body: JSON.stringify(patch) });
      toast.success("Тағйирот сабт шуд.");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Сабт муяссар нашуд.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api(`products/${product.id}`, { method: "DELETE" }); // 204
      toast.success("Маҳсулот нест шуд.");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Нест кардан муяссар нашуд.");
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !busy && !o && onClose()}>
      <DialogContent>
        <form onSubmit={save} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Таҳрири маҳсулот</DialogTitle>
            <DialogDescription>Миқдорро барои ислоҳи инвентаризатсия иваз кунед.</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="p_name">Ном</Label>
            <Input id="p_name" value={form.name} onChange={set("name")} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="p_barcode">Код (barcode/QR)</Label>
            <Input id="p_barcode" value={form.barcode} onChange={set("barcode")} className="h-11 tabular-nums" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="p_price">Нарх (сом.)</Label>
              <Input id="p_price" inputMode="decimal" value={form.price} onChange={set("price")} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="p_qty">Миқдор (дона)</Label>
              <Input id="p_qty" inputMode="numeric" value={form.quantity} onChange={set("quantity")} className="h-11" />
            </div>
          </div>

          <div aria-live="polite">{error && <p className="text-sm text-destructive">{error}</p>}</div>

          {confirmDelete ? (
            <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3">
              <p className="text-sm">Маҳсулотро нест мекунед? Қарзҳои пештара мемонанд (ном ва нарх дар онҳо нигоҳ дошта шудааст).</p>
              <div className="flex gap-2">
                <Button type="button" variant="outline" disabled={busy} onClick={() => setConfirmDelete(false)}>Не</Button>
                <Button type="button" variant="destructive" disabled={busy} onClick={remove}>Ҳа, нест кардан</Button>
              </div>
            </div>
          ) : (
            <DialogFooter className="sm:justify-between">
              <Button type="button" variant="ghost" className="text-debt" onClick={() => setConfirmDelete(true)}>Нест кардан</Button>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={onClose}>Бекор кардан</Button>
                <Button type="submit" disabled={busy}>
                  {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  Сабт кардан
                </Button>
              </div>
            </DialogFooter>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
