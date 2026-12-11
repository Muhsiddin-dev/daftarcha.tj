"use client";

import { useCallback, useState } from "react";
import { Keyboard, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CameraScanner } from "@/components/scanner/camera-scanner";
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

  const add = useCallback((line: Omit<BasketLine, "key" | "quantity">) => {
    setLines((prev) => {
      const i = line.barcode ? prev.findIndex((l) => l.barcode === line.barcode) : -1;
      if (i >= 0) {
        // Ҳамон маҳсулот дубора скан шуд → миқдор +1
        return prev.map((l, idx) =>
          idx === i ? { ...l, price: line.price, inStock: line.inStock, quantity: l.quantity + 1 } : l,
        );
      }
      return [...prev, { ...line, key: String(++seq), quantity: 1 }];
    });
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

  return { lines, add, setQuantity, remove, clear, total, items };
}
export type Basket = ReturnType<typeof useBasket>;

export function ScanPanel({ onProduct }: { onProduct: Basket["add"] }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [manual, setManual] = useState(false);
  const [mName, setMName] = useState("");
  const [mPrice, setMPrice] = useState("");
  const [typing, setTyping] = useState(false);
  const [camOpen, setCamOpen] = useState(true);

  const lookup = useCallback(
    async (raw: string) => {
      const barcode = raw.trim();
      if (!barcode) return;
      setBusy(true);
      setMessage(null);
      try {
        // ⚠️ Майдонҳои ҷавоб (name, price, quantity) тахминианд — lib/products.ts
        const product = normalizeProduct(
          await api<Record<string, unknown>>(`products/lookup?barcode=${encodeURIComponent(barcode)}`),
        );
        onProduct({ barcode: product.barcode || barcode, name: product.name, price: product.price, inStock: product.quantity });
        setMessage({ tone: "ok", text: `«${product.name}» илова шуд.` });
      } catch (err) {
        const text =
          err instanceof ApiError && err.status === 404
            ? `Маҳсулот бо коди «${barcode}» дар склад нест. Онро дар бахши «Склад» қабул кунед ё дастӣ илова кунед.`
            : err instanceof Error ? err.message : "Скан муяссар нашуд.";
        setMessage({ tone: "error", text });
      } finally {
        setBusy(false);
        setCode("");
      }
    },
    [onProduct],
  );

  function addManual() {
    const price = Number(mPrice.replace(",", "."));
    if (!mName.trim() || !Number.isFinite(price) || price <= 0) {
      return setMessage({ tone: "error", text: "Ном ва нархи дурустро ворид кунед." });
    }
    onProduct({ name: mName.trim(), price });
    setMName("");
    setMPrice("");
    setMessage(null);
  }

  return (
    <div className="space-y-3">
      {/* Камера бо кушодан худкор оғоз мешавад; натиҷа дар дохили видео нишон дода мешавад */}
      <CameraScanner
        onScan={(c) => void lookup(c)}
        status={busy ? { tone: "info", text: "Ҷустуҷӯ…" } : message}
        onOpenChange={setCamOpen}
        onUnavailable={() => setTyping(true)}
      />

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setTyping((v) => !v)}>
          <Keyboard className="size-4" aria-hidden />
          {typing ? "Пинҳон кардани код" : "Код хонда намешавад? Дастӣ ворид кунед"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setManual((v) => !v)}>
          {manual ? "Пинҳон кардани сатри дастӣ" : "Сатри дастӣ (бе код)"}
        </Button>
      </div>

      {typing && (
        <div className="space-y-2">
          <Label htmlFor="barcode">Код (barcode/QR)</Label>
          <div className="flex gap-2">
            <Input
              id="barcode"
              value={code}
              disabled={busy}
              autoComplete="off"
              inputMode="text"
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => {
                // Enter форма (POS)-ро ирсол накунад
                if (e.key === "Enter") {
                  e.preventDefault();
                  void lookup(code);
                }
              }}
              className="h-11"
            />
            <Button type="button" className="h-11" disabled={busy || !code.trim()} onClick={() => void lookup(code)}>
              Ёфтан
            </Button>
          </div>
        </div>
      )}

      {manual && (
        <div className="grid gap-2 rounded-xl border bg-muted/40 p-3 sm:grid-cols-[1fr_8rem_auto]">
          <Input aria-label="Номи маҳсулот ё хидмат" placeholder="Ном" value={mName} onChange={(e) => setMName(e.target.value)} />
          <Input aria-label="Нарх" placeholder="Нарх" inputMode="decimal" value={mPrice} onChange={(e) => setMPrice(e.target.value)} />
          <Button type="button" onClick={addManual}>Илова</Button>
        </div>
      )}

      {!camOpen && message && (
        <p aria-live="polite" className={message.tone === "error" ? "text-sm text-destructive" : "text-sm text-income"}>
          {message.text}
        </p>
      )}
    </div>
  );
}

export function BasketList({ basket }: { basket: Basket }) {
  const { lines, setQuantity, remove, total } = basket;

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
                <p className="text-sm text-muted-foreground tabular-nums">
                  {formatMoney(l.price)} × {l.quantity}
                </p>
                {over && <p className="text-sm text-debt">Дар склад танҳо {l.inStock} дона мавҷуд аст.</p>}
              </div>

              <div className="flex items-center gap-1">
                <Button type="button" size="icon" variant="outline" aria-label="Кам кардан" onClick={() => setQuantity(l.key, l.quantity - 1)}>
                  <Minus className="size-4" />
                </Button>
                <Input
                  aria-label={`Миқдор: ${l.name}`}
                  inputMode="numeric"
                  value={l.quantity}
                  onChange={(e) => setQuantity(l.key, Number(e.target.value))}
                  className={cn("h-9 w-14 text-center tabular-nums", over && "border-destructive")}
                />
                <Button type="button" size="icon" variant="outline" aria-label="Зиёд кардан" onClick={() => setQuantity(l.key, l.quantity + 1)}>
                  <Plus className="size-4" />
                </Button>
              </div>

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
