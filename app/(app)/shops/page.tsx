import type { Metadata } from "next";
import { ShopsView } from "@/components/shops/shops-view";

export const metadata: Metadata = { title: "Мағозаҳо" };

export default function ShopsPage() {
  return <ShopsView />;
}
