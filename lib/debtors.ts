import type { DebtorDetail, Debtor, PaymentStatus } from "./types";

type Raw = Record<string, unknown>;

/** Decimal аз Pydantic v2 ҳамчун сатр меояд ("300.00"). */
export function toNumber(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

const str = (v: unknown) => (typeof v === "string" ? v : "");
const strOrNull = (v: unknown) => (typeof v === "string" && v ? v : null);

export function normalizeDebtor(raw: Raw): Debtor {
  const first_name = str(raw.first_name);
  const last_name = str(raw.last_name);
  const total_debt = toNumber(raw.total_debt);
  const total_paid = toNumber(raw.total_paid);
  const total_outstanding =
    raw.total_outstanding != null ? toNumber(raw.total_outstanding) : total_debt - total_paid;

  const ps = raw.payment_status;
  const payment_status: PaymentStatus =
    ps === "debtor" || ps === "partial" || ps === "paid"
      ? ps
      : total_outstanding <= 0 ? "paid" : total_paid > 0 ? "partial" : "debtor";

  return {
    id: Number(raw.id),
    first_name,
    last_name,
    fullName: `${first_name} ${last_name}`.trim() || "—",
    whatsapp_phone: strOrNull(raw.whatsapp_phone),
    notes: strOrNull(raw.notes),
    created_at: str(raw.created_at),
    total_debt,
    total_paid,
    total_outstanding,
    payment_status,
  };
}

export function normalizeDebtorDetail(raw: Raw): DebtorDetail {
  const debts = Array.isArray(raw.debts) ? (raw.debts as Raw[]) : [];
  const payments = Array.isArray(raw.payments) ? (raw.payments as Raw[]) : [];
  return {
    ...normalizeDebtor(raw),
    debts: debts.map((d) => ({
      id: Number(d.id),
      product_id: d.product_id == null ? null : Number(d.product_id),
      item_name: str(d.item_name),
      unit_price: toNumber(d.unit_price),
      quantity: toNumber(d.quantity),
      total_amount: toNumber(d.total_amount),
      created_at: str(d.created_at),
    })),
    payments: payments.map((p) => ({
      id: Number(p.id),
      amount: toNumber(p.amount),
      notes: strOrNull(p.notes),
      created_at: str(p.created_at),
    })),
  };
}

/** Рӯйхат метавонад массив ё {items: []} бошад. */
export function normalizeDebtorList(data: unknown): Debtor[] {
  const list = Array.isArray(data) ? data : ((data as { items?: unknown[] })?.items ?? []);
  return list.map((r) => normalizeDebtor(r as Raw));
}
