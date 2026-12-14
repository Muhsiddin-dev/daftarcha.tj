export type Role = "SUPER_ADMIN" | "SHOP_OWNER";

// GET /auth/me
export interface Me {
  id: number;
  role: Role;
  email: string | null;
  shop_id: number | null;
}

// GET /stats — Decimal дар Pydantic v2 ҳамчун сатр меояд ("3150.00")
export interface ShopStats {
  role: "SHOP_OWNER";
  total_debtors: number;
  total_debt_amount: string;
  active_debtors_count: number;
  partially_paid_debtors_count: number;
  average_debt_per_debtor: string;
}

export interface AdminStats {
  role: "SUPER_ADMIN";
  total_shops: number;
  active_shops: number;
  total_debtors_platform: number;
  total_platform_debt_amount: string;
  total_debts_count: number;
}

export type Stats = ShopStats | AdminStats;

// payment_status аз бекенд: debtor | partial | paid
export type PaymentStatus = "debtor" | "partial" | "paid";

export interface Debtor {
  id: number;
  first_name: string;
  last_name: string;
  fullName: string;
  whatsapp_phone: string | null;
  notes: string | null;
  created_at: string;
  total_debt: number;
  total_paid: number;
  total_outstanding: number;
  payment_status: PaymentStatus;
}

export interface CashflowPoint {
  date: string;
  income: number;
  expense: number;
}

export interface DebtLine {
  id: number;
  product_id: number | null; // null — сабти дастӣ ё маҳсулот нест шудааст
  item_name: string;
  unit_price: number;
  quantity: number;
  total_amount: number;
  created_at: string;
}

export interface PaymentRecord {
  id: number;
  amount: number;
  notes: string | null;
  created_at: string;
}

export interface DebtorDetail extends Debtor {
  debts: DebtLine[];
  payments: PaymentRecord[];
}

export interface Product {
  id: number;
  barcode: string;
  name: string;
  price: number;
  quantity: number;
}

// GET /admin/shops (SuperAdmin)
export interface Shop {
  id: number;
  shop_name: string;
  owner_name: string;
  phone: string;
  is_active: boolean;
  created_at: string;
  last_active_at: string | null;
  subscription_paid_at: string | null;
  subscription_expires_at: string | null;
  is_subscription_expired: boolean;
  debtors_count: number;
}
