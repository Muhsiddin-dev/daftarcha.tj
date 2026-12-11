import type { Metadata } from "next";
import { DebtorsView } from "@/components/debtors/debtors-view";

export const metadata: Metadata = { title: "Қарздорон" };

export default function DebtorsPage() {
  return <DebtorsView />;
}
