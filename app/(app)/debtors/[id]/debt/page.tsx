import { Suspense } from "react";
import type { Metadata } from "next";
import { AddDebtScreen } from "@/components/debtors/add-debt-screen";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Қарз илова кардан" };

export default function AddDebtPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
      <AddDebtScreen />
    </Suspense>
  );
}
