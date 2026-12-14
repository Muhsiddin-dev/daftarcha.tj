"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Minus, Plus, ScanBarcode, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScannerOverlay, type ScanStatus } from "@/components/scanner/scanner-overlay";
import { ApiError, api } from "@/lib/api-client";
import { formatMoney } from "@/lib/format";
import { normalizeProduct } from "@/lib/products";
import { cn } from "@/lib/utils";

export interface BasketLine {
  key: string;
  barcode?: string; // бе barcode — сатри дастӣ
  name: string;
  price: number;
  quantity: number;
  inStock?: number;
}

let seq = 0;

/** Сабади маҳаллӣ (мисли кассаи супермаркет). Нарх дар сервер аз склад дубора гирифта мешавад. */
export function useBasket() {
  const [lines, setLines] = useState<BasketLine[]>([]);
  const [lastKey, setLastKey] = useState<string | null>(null);
  const linesRef = useRef(lines);
  useEffect(() => {
    linesRef.current = lines;
  });

  const add = useCallback((line: Omit<BasketLine, "key" | "quantity">) => {
    const existing = line.barcode ? linesRef.current.find((l) => l.barcode === line.barcode) : undefined;
    if (existing) {
      // Ҳамон маҳсулот дубора скан шуд → миқдор +1
      setLines((prev) =>
        prev.map((l) => (l.key === existing.key ? { ...l, price: line.price, inStock: line.inStock, quantity: l.quantity + 1 } : l)),
      );
      setLastKey(existing.key);
    } else {
      const key = String(++seq);
      setLines((prev) => [...prev, { ...line, key, quantity: 1 }]);
      setLastKey(key);
    }
  }, []);

  const setQuantity = useCallback(
    (key: string, q: number) =>
      setLines((prev) => prev.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, Math.floor(q) || 1) } : l))),
    [],
  );
  const remove = useCallback((key: string) => setLines((prev) => prev.filter((l) => l.key !== key)), []);
  const clear = useCallback(() => setLines([]), []);

  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  // Шакли дархост: сатри скан {barcode, quantity}, сатри дастӣ {item_name, unit_price, quantity}
  const items = lines.map((l) =>
    l.barcode
      ? { barcode: l.barcode, quantity: l.quantity }
      : { item_name: l.name, unit_price: l.price, quantity: l.quantity },
  );

  return { lines, lastKey, add, setQuantity, remove, clear, total, items };
}
export type Basket = ReturnType<typeof useBasket>;

/** GET /products/lookup?barcode= → ба сабад илова мекунад. */
function useScanLookup(add: Basket["add"]) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<ScanStatus | null>(null);

  const lookup = useCallback(
    async (raw: string) => {
      const barcode = raw.trim();
      if (!barcode) return;
      setBusy(true);
      try {
        // ⚠️ Майдонҳои ҷавоб (name, price, quantity) тахминианд — lib/products.ts
        const product = normalizeProduct(
          await api<Record<string, unknown>>(`products/lookup?barcode=${encodeURIComponent(barcode)}`),
        );
        add({ barcode: product.barcode || barcode, name: product.name, price: product.price, inStock: product.quantity });
        setMessage({ tone: "ok", text: `${product.name} · ${formatMoney(product.price)}` });
      } catch (err) {
        setMessage({
          tone: "error",
          text:
            err instanceof ApiError && err.status === 404
              ? `Код «${barcode}» дар склад нест. Аввал дар «Склад» қабул кунед.`
              : err instanceof Error ? err.message : "Скан муяссар нашуд.",
        });
      } finally {
        setBusy(false);
      }
    },
    [add],
  );

  return { lookup, busy, message };
}

function Stepper({ line, basket }: { line: BasketLine; basket: Basket }) {
  const over = line.inStock !== undefined && line.quantity > line.inStock;
  return (
    <div className="flex items-center gap-1">
      <Button type="button" size="icon" variant="outline" aria-label="Кам кардан" onClick={() => basket.setQuantity(line.key, line.quantity - 1)}>
        <Minus className="size-4" />
      </Button>
      <Input
        aria-label={`Миқдор: ${line.name}`}
        inputMode="numeric"
        value={line.quantity}
        onChange={(e) => basket.setQuantity(line.key, Number(e.target.value))}
        className={cn("h-9 w-14 text-center tabular-nums", over && "border-destructive")}
      />
      <Button type="button" size="icon" variant="outline" aria-label="Зиёд кардан" onClick={() => basket.setQuantity(line.key, line.quantity + 1)}>
        <Plus className="size-4" />
      </Button>
    </div>
  );
}

/** Варақаи поёнии сканер: охирин маҳсулот + ҷамъ + «Тайёр». */
function ScanSheet({ basket, onDone }: { basket: Basket; onDone: () => void }) {
  const last = basket.lines.find((l) => l.key === basket.lastKey);
  return (
    <div className="space-y-3 p-4">
      {last ? (
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{last.name}</p>
            <p className="text-sm text-muted-foreground tabular-nums">{formatMoney(last.price)}</p>
            {last.inStock !== undefined && last.quantity > last.inStock && (
              <p className="text-sm text-debt">Дар склад танҳо {last.inStock} дона</p>
            )}
          </div>
          <Stepper line={last} basket={basket} />
        </div>
      ) : (
        <p className="py-2 text-center text-sm text-muted-foreground">Маҳсулотро скан кунед — онҳо дар ин ҷо пайдо мешаванд.</p>
      )}

      <div className="flex items-center justify-between border-t pt-3">
        <span className="text-sm text-muted-foreground">Дар сабад: <b className="text-foreground">{basket.lines.length}</b></span>
        <span className="text-lg font-semibold tabular-nums">{formatMoney(basket.total)}</span>
      </div>
      <Button type="button" className="h-12 w-full text-base" onClick={onDone}>
        <Check className="size-5" aria-hidden />
        Тайёр{basket.lines.length > 0 && ` · ${formatMoney(basket.total)}`}
      </Button>
    </div>
  );
}

export function BasketList({ basket }: { basket: Basket }) {
  const { lines, remove, total } = basket;

  if (lines.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        Сабад холӣ аст. Маҳсулотро скан кунед.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <ul className="divide-y">
        {lines.map((l) => {
          const over = l.inStock !== undefined && l.quantity > l.inStock;
          return (
            <li key={l.key} className="flex flex-wrap items-center gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{l.name}</p>
                <p className="text-sm text-muted-foreground tabular-nums">{formatMoney(l.price)} × {l.quantity}</p>
                {over && <p className="text-sm text-debt">Дар склад танҳо {l.inStock} дона мавҷуд аст.</p>}
              </div>
              <Stepper line={l} basket={basket} />
              <p className="w-24 text-right font-semibold tabular-nums">{formatMoney(l.price * l.quantity)}</p>
              <Button type="button" size="icon" variant="ghost" aria-label={`Нест кардан: ${l.name}`} onClick={() => remove(l.key)}>
                <Trash2 className="size-4" />
              </Button>
            </li>
          );
        })}
      </ul>
      <div className="flex items-center justify-between border-t bg-muted/40 px-4 py-3">
        <span className="text-sm text-muted-foreground">Ҷамъ (тахминӣ)</span>
        <span className="text-lg font-semibold tabular-nums">{formatMoney(total)}</span>
      </div>
    </div>
  );
}

/**
 * Блоки скан + сабад. Сканери экрани пурра бо кушодани саҳифа ХУДКОР боз мешавад;
 * «Тайёр» онро мебандад ва сабад намоён мешавад. Тугмаи калон — барои скани дубора.
 */
export function ScanBasket({ basket, autoOpen = true }: { basket: Basket; autoOpen?: boolean }) {
  const [open, setOpen] = useState(autoOpen);
  const { lookup, busy, message } = useScanLookup(basket.add);
  const [manual, setManual] = useState(false);
  const [mName, setMName] = useState("");
  const [mPrice, setMPrice] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);

  function addManual() {
    const price = Number(mPrice.replace(",", "."));
    if (!mName.trim() || !Number.isFinite(price) || price <= 0) return setManualError("Ном ва нархи дурустро ворид кунед.");
    basket.add({ name: mName.trim(), price });
    setMName("");
    setMPrice("");
    setManualError(null);
  }

  return (
    <div className="space-y-4">
      <Button type="button" size="lg" className="h-14 w-full text-base" onClick={() => setOpen(true)}>
        <ScanBarcode className="size-5" aria-hidden />
        Скани маҳсулот
      </Button>

      <BasketList basket={basket} />

      <div>
        <Button type="button" variant="ghost" size="sm" onClick={() => setManual((v) => !v)}>
          {manual ? "Пинҳон кардани сатри дастӣ" : "Сатри дастӣ (бе код)"}
        </Button>
        {manual && (
          <div className="mt-2 space-y-2 rounded-xl border bg-muted/40 p-3">
            <div className="grid gap-2 sm:grid-cols-[1fr_8rem_auto]">
              <Input aria-label="Номи маҳсулот ё хидмат" placeholder="Ном" value={mName} onChange={(e) => setMName(e.target.value)} />
              <Input aria-label="Нарх" placeholder="Нарх" inputMode="decimal" value={mPrice} onChange={(e) => setMPrice(e.target.value)} />
              <Button type="button" onClick={addManual}>Илова</Button>
            </div>
            {manualError && <p className="text-sm text-destructive">{manualError}</p>}
          </div>
        )}
      </div>

      {open && (
        <ScannerOverlay
          title="Скани маҳсулот"
          onScan={(c) => void lookup(c)}
          onClose={() => setOpen(false)}
          status={busy ? { tone: "info", text: "Ҷустуҷӯ…" } : message}
        >
          <ScanSheet basket={basket} onDone={() => setOpen(false)} />
        </ScannerOverlay>
      )}
    </div>
  );
}

export function ScanPanel({ onProduct }: { onProduct: Basket["add"] }) {
  const [open, setOpen] = useState(false);
  const { lookup, busy, message } = useScanLookup(onProduct);

  return (
    <div className="space-y-3">
      <Button type="button" variant="outline" className="w-full" onClick={() => setOpen(true)}>
        <ScanBarcode className="size-4" aria-hidden />
        Скани маҳсулот
      </Button>

      {open && (
        <ScannerOverlay
          title="Скани маҳсулот"
          onScan={(c) => void lookup(c)}
          onClose={() => setOpen(false)}
          status={busy ? { tone: "info", text: "Ҷустуҷӯ…" } : message}
        >
          <div className="p-4 text-center text-sm text-muted-foreground">
            Штрих-кодро ба камера наздик кунед.
          </div>
        </ScannerOverlay>
      )}
    </div>
  );
}