import type { Metadata } from "next";
import { NewDebtorForm } from "@/components/debtors/new-debtor-form";

export const metadata: Metadata = { title: "Қарздори нав" };

export default function NewDebtorPage() {
  return <NewDebtorForm />;
}
