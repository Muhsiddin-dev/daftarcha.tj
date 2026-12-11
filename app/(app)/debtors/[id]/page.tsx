import { Suspense } from "react";
import type { Metadata } from "next";
import { DebtorDetail } from "@/components/debtors/debtor-detail";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Профили қарздор" };

// id-ро DebtorDetail худаш аз useParams мегирад; Suspense барои `cacheComponents` лозим аст
export default function DebtorPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-xl" />}>
      <DebtorDetail />
    </Suspense>
  );
}
