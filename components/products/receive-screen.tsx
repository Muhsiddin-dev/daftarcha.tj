"use client";

import { useCallback, useState } from "react";
import { Loader2, ScanBarcode } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FlowHeader } from "@/components/layout/flow-header";
import { ScannerOverlay, type ScanStatus } from "@/components/scanner/scanner-overlay";
import { ApiError, api } from "@/lib/api-client";
import { formatMoney } from "@/lib/format";
import { normalizeProduct } from "@/lib/products";
import type { Product } from "@/lib/types";

type Step = { kind: "scan" } | { kind: "new"; barcode: string } | { kind: "restock"; product: Product };
interface LogEntry { id: number; name: string; qty: number; isNew: boolean }

const toPrice = (v: string) => Number(v.replace(",", "."));
let logSeq = 0;

/**
 * Қабули маҳсулот: скан → lookup → 404: маҳсулоти нав (POST /products)
 *                                  → 200: партияи нав (POST /products/{id}/add-stock).
 * Сканер экрани пурра аст ва пас аз ҳар сабт кушода мемонад — қабули пай дар пайи якчанд маҳсулот.
 */
export function ReceiveScreen() {
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState<Step>({ kind: "scan" });
  const [status, setStatus] = useState<ScanStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);

  const backToScan = useCallback(() => {
    setStep({ kind: "scan" });
    setName(""); setPrice(""); setQty(""); setError(null); setStatus(null);
  }, []);

  const lookup = useCallback(async (raw: string) => {
    const barcode = raw.trim();
    if (!barcode) return;
    setBusy(true);
    setError(null);
    setStatus({ tone: "info", text: "Ҷустуҷӯ…" });
    try {
      const product = normalizeProduct(
        await api<Record<string, unknown>>(`products/lookup?barcode=${encodeURIComponent(barcode)}`),
      );
      setPrice(String(product.price));
      setStep({ kind: "restock", product: { ...product, barcode: product.barcode || barcode } });
      setStatus({ tone: "ok", text: product.name });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setPrice("");
        setStep({ kind: "new", barcode });
        setStatus({ tone: "info", text: "Маҳсулоти нав" });
      } else {
        setStatus({ tone: "error", text: err instanceof Error ? err.message : "Скан муяссар нашуд." });
      }
    } finally {
      setBusy(false);
    }
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy || step.kind === "scan") return;
    setError(null);

    const quantity = Number(qty);
    if (!Number.isInteger(quantity) || quantity <= 0) return setError("Миқдор бояд адади бутуни мусбат бошад.");
    const p = toPrice(price);

    setBusy(true);
    try {
      if (step.kind === "new") {
        if (!name.trim()) return setError("Номи маҳсулотро ворид кунед.");
        if (!Number.isFinite(p) || p <= 0) return setError("Нархи дурустро ворид кунед.");
        await api("products", {
          method: "POST",
          body: JSON.stringify({ barcode: step.barcode, name: name.trim(), price: p, quantity }),
        });
        setLog((l) => [{ id: ++logSeq, name: name.trim(), qty: quantity, isNew: true }, ...l]);
        toast.success(`«${name.trim()}» қабул шуд: ${quantity} дона.`);
      } else {
        // Нарх ихтиёрӣ: танҳо агар тағйир ёфта бошад мефиристем
        const priceChanged = Number.isFinite(p) && p > 0 && p !== step.product.price;
        await api(`products/${step.product.id}/add-stock`, {
          method: "POST",
          body: JSON.stringify({ quantity, ...(priceChanged && { price: p }) }),
        });
        setLog((l) => [{ id: ++logSeq, name: step.product.name, qty: quantity, isNew: false }, ...l]);
        toast.success(`«${step.product.name}»: +${quantity} дона.`);
      }
      backToScan();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Қабул муяссар нашуд.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <FlowHeader title="Қабули маҳсулот" subtitle="Скан кунед — нав ё мавҷуд" backHref="/products" />

      <Button type="button" size="lg" className="h-14 w-full text-base" onClick={() => setOpen(true)}>
        <ScanBarcode className="size-5" aria-hidden />
        Скани маҳсулот
      </Button>

      <Card>
        <CardHeader><CardTitle>Қабулшуда дар ин сессия</CardTitle></CardHeader>
        <CardContent>
          {log.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Ҳанӯз чизе қабул нашудааст.</p>
          ) : (
            <ul className="divide-y">
              {log.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0 truncate font-medium">{e.name}</span>
                  <span className="shrink-0 text-income tabular-nums">
                    +{e.qty} дона{e.isNew && <span className="ml-2 text-xs text-muted-foreground">нав</span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {open && (
        <ScannerOverlay
          title="Қабули маҳсулот"
          paused={step.kind !== "scan"}
          status={status}
          onScan={(c) => void lookup(c)}
          onClose={() => setOpen(false)}
        >
          {step.kind === "scan" ? (
            <div className="space-y-3 p-4">
              <p className="py-1 text-center text-sm text-muted-foreground">
                {log.length > 0 ? `Қабул шуд: ${log.length} маҳсулот` : "Маҳсулотро скан кунед."}
              </p>
              <Button type="button" className="h-12 w-full text-base" onClick={() => setOpen(false)}>Тамом</Button>
            </div>
          ) : (
            <form onSubmit={save} className="space-y-3 p-4">
              {step.kind === "new" ? (
                <>
                  <p className="rounded-lg bg-muted px-3 py-2 text-sm">
                    Код <b className="tabular-nums">{step.barcode}</b> дар склад нест — маҳсулоти нав.
                  </p>
                  <div className="space-y-1.5">
                    <Label htmlFor="r_name">Ном</Label>
                    <Input id="r_name" autoFocus value={name} onChange={(e) => setName(e.target.value)} className="h-11" />
                  </div>
                </>
              ) : (
                <p className="rounded-lg bg-muted px-3 py-2 text-sm">
                  <b>{step.product.name}</b> · дар склад: <b className="tabular-nums">{step.product.quantity}</b> дона · {formatMoney(step.product.price)}
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="r_qty">{step.kind === "new" ? "Миқдор (дона)" : "Қабул (дона)"}</Label>
                  <Input id="r_qty" inputMode="numeric" autoFocus={step.kind === "restock"} value={qty} onChange={(e) => setQty(e.target.value)} className="h-11" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r_price">{step.kind === "new" ? "Нарх (сом.)" : "Нархи нав"}</Label>
                  <Input id="r_price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className="h-11" />
                </div>
              </div>

              <div aria-live="polite">{error && <p className="text-sm text-destructive">{error}</p>}</div>

              <div className="grid grid-cols-[auto_1fr] gap-3">
                <Button type="button" variant="outline" className="h-12" onClick={backToScan}>Бекор</Button>
                <Button type="submit" disabled={busy} className="h-12 text-base">
                  {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  Қабул кардан
                </Button>
              </div>
            </form>
          )}
        </ScannerOverlay>
      )}
    </div>
  );
}
