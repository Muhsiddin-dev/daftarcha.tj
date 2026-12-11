import { toNumber } from "./debtors";
import type { Product } from "./types";

type Raw = Record<string, unknown>;

/** ⚠️ Номи майдонҳо (name, price, quantity) тахминианд — бо ProductOut-и бекенд санҷед. */
export function normalizeProduct(raw: Raw): Product {
  return {
    id: Number(raw.id),
    barcode: String(raw.barcode ?? ""),
    name: String(raw.name ?? ""),
    price: toNumber(raw.price),
    quantity: toNumber(raw.quantity),
  };
}

export function normalizeProductList(data: unknown): Product[] {
  const list = Array.isArray(data) ? data : ((data as { items?: unknown[] })?.items ?? []);
  return list.map((r) => normalizeProduct(r as Raw));
}
