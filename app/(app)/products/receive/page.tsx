import type { Metadata } from "next";
import { ReceiveScreen } from "@/components/products/receive-screen";

export const metadata: Metadata = { title: "Қабули маҳсулот" };

export default function ReceivePage() {
  return <ReceiveScreen />;
}
