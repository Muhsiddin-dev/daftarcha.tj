"use client";

import { useCallback, useState } from "react";
import { Keyboard, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppDialogContent as DialogContent } from "@/components/ui/app-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CameraScanner } from "@/components/scanner/camera-scanner";
import { ApiError, api } from "@/lib/api-client";
import { formatMoney } from "@/lib/format";
import { normalizeProduct } from "@/lib/products";
import type { Product } from "@/lib/types";

type Step =
  | { kind: "scan" }
  | { kind: "new"; barcode: string }
  | { kind: "restock"; product: Product };

const toQty = (v: string) => Number(v);
const isQty = (n: number) => Number.isInteger(n) && n > 0;
const toPrice = (v: string) => Number(v.replace(",", "."));

/**
 * Қабули маҳсулот: скан → lookup → 404: маҳсулоти нав (POST /products)
 *                                  → 200: партияи нав (POST /products/{id}/add-stock).
 * Равзана баъд аз сабт кушода мемонад — барои қабули пай дар пайи якчанд маҳсулот.
 */
export function ReceiveDialog({ open, onOpenChange, onSaved }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const [step, setStep] = useState<Step>({ kind: "scan" });
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);

  const reset = useCallback(() => {
    setStep({ kind: "scan" });
    setCode(""); setName(""); setPrice(""); setQty(""); setError(null);
  }, []);

  const lookup = useCallback(async (raw: string) => {
    const barcode = raw.trim();
    if (!barcode) return;
    setBusy(true);
    setError(null);
    try {
      const product = normalizeProduct(
        await api<Record<string, unknown>>(`products/lookup?barcode=${encodeURIComponent(barcode)}`),
      );
      setPrice(String(product.price));
      setStep({ kind: "restock", product: { ...product, barcode: product.barcode || barcode } });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setPrice("");
        setStep({ kind: "new", barcode });
      } else {
        setError(err instanceof Error ? err.message : "Скан муяссар нашуд.");
      }
    } finally {
      setBusy(false);
    }
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || step.kind === "scan") return;
    setError(null);

    const quantity = toQty(qty);
    if (!isQty(quantity)) return setError("Миқдор бояд адади бутуни мусбат бошад.");

    setBusy(true);
    try {
      if (step.kind === "new") {
        const p = toPrice(price);
        if (!name.trim()) return setError("Номи маҳсулотро ворид кунед.");
        if (!Number.isFinite(p) || p <= 0) return setError("Нархи дурустро ворид кунед.");
        await api("products", {
          method: "POST",
          body: JSON.stringify({ barcode: step.barcode, name: name.trim(), price: p, quantity }),
        });
        toast.success(`«${name.trim()}» қабул шуд: ${quantity} дона.`);
      } else {
        const p = toPrice(price);
        // Нарх ихтиёрӣ: танҳо агар тағйир ёфта бошад мефиристем
        const priceChanged = Number.isFinite(p) && p > 0 && p !== step.product.price;
        await api(`products/${step.product.id}/add-stock`, {
          method: "POST",
          body: JSON.stringify({ quantity, ...(priceChanged && { price: p }) }),
        });
        toast.success(`«${step.product.name}»: +${quantity} дона.`);
      }
      onSaved();
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Қабул муяссар нашуд.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Қабули маҳсулот</DialogTitle>
          <DialogDescription>Маҳсулотро бо камера скан кунед — нав бошад, сабт мекунем; мавҷуд бошад, миқдорро зиёд мекунем.</DialogDescription>
        </DialogHeader>

        {step.kind === "scan" ? (
          <div className="space-y-3">
            <CameraScanner
              onScan={(c) => void lookup(c)}
              status={busy ? { tone: "info", text: "Ҷустуҷӯ…" } : error ? { tone: "error", text: error } : null}
              onUnavailable={() => setTyping(true)}
            />

            <Button type="button" variant="ghost" size="sm" onClick={() => setTyping((v) => !v)}>
              <Keyboard className="size-4" aria-hidden />
              {typing ? "Пинҳон кардани код" : "Код хонда намешавад? Дастӣ ворид кунед"}
            </Button>

            {typing && (
              <div className="space-y-2">
                <Label htmlFor="r_code">Код (barcode/QR)</Label>
                <div className="flex gap-2">
                  <Input
                    id="r_code"
                    autoComplete="off"
                    disabled={busy}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); void lookup(code); }
                    }}
                    className="h-11"
                  />
                  <Button type="button" className="h-11" disabled={busy || !code.trim()} onClick={() => void lookup(code)}>
                    Ёфтан
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={save} className="space-y-4">
            {step.kind === "new" ? (
              <>
                <p className="rounded-md bg-muted px-3 py-2 text-sm">
                  Код <b className="tabular-nums">{step.barcode}</b> дар склад нест — маҳсулоти нав.
                </p>
                <div className="space-y-2">
                  <Label htmlFor="r_name">Ном</Label>
                  <Input id="r_name" autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-11" />
                </div>
              </>
            ) : (
              <p className="rounded-md bg-muted px-3 py-2 text-sm">
                <b>{step.product.name}</b> · дар склад: <b className="tabular-nums">{step.product.quantity}</b> дона ·{" "}
                {formatMoney(step.product.price)}
              </p>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="r_qty">{step.kind === "new" ? "Миқдор (дона)" : "Миқдори қабулшуда (дона)"}</Label>
                <Input id="r_qty" inputMode="numeric" autoFocus={step.kind === "restock"} value={qty} onChange={(e) => setQty(e.target.value)} className="h-11" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="r_price">{step.kind === "new" ? "Нарх (сом.)" : "Нархи нав (ихтиёрӣ)"}</Label>
                <Input id="r_price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className="h-11" />
              </div>
            </div>

            <div aria-live="polite">{error && <p className="text-sm text-destructive">{error}</p>}</div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={reset}>Скани дигар</Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
                Қабул кардан
              </Button>
            </DialogFooter>
          </form>
        )}

        {step.kind === "scan" && typing && error && <p className="text-sm text-destructive">{error}</p>}
      </DialogContent>
    </Dialog>
  );
}
