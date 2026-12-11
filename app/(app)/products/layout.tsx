import { ShopScope } from "@/components/layout/shop-scope";

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return <ShopScope>{children}</ShopScope>;
}
