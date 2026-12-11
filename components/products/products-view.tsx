"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { PackagePlus, Pencil, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api-client";
import { formatMoney } from "@/lib/format";
import { normalizeProductList } from "@/lib/products";
import type { Product } from "@/lib/types";
import { PageHeader } from "@/components/layout/page-header";
import { EditProductDialog } from "./edit-product-dialog";
import { ReceiveDialog } from "./receive-dialog";

function Stock({ quantity }: { quantity: number }) {
  if (quantity <= 0) {
    return <Badge variant="secondary" className="border-transparent bg-debt/10 font-medium text-debt">Тамом шудааст</Badge>;
  }
  return <span className="font-semibold tabular-nums">{quantity}</span>;
}

export function ProductsView() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [receiving, setReceiving] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  // GET /products?search= (ном ё barcode), бо тартиби ҳарфӣ
  const key = debounced ? `products?search=${encodeURIComponent(debounced)}` : "products";
  const { data, error, isLoading, mutate } = useSWR(key, async (k: string) => normalizeProductList(await api<unknown>(k)), {
    keepPreviousData: true,
  });
  const items = data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Склад"
        description={data ? `${items.length} навъи маҳсулот` : "Маҳсулот ва боқимонда"}
        actions={<Button onClick={() => setReceiving(true)}><PackagePlus className="size-4" aria-hidden />Қабули маҳсулот</Button>}
      />

      <div className="relative sm:w-80">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Ҷустуҷӯ аз рӯи ном ё код"
          aria-label="Ҷустуҷӯи маҳсулот"
          className="h-10 pl-9"
        />
      </div>

      {error ? (
        <Card className="items-center gap-3 p-10 text-center">
          <p className="font-medium">Склад бор нашуд.</p>
          <p className="text-sm text-muted-foreground">{error.message}</p>
          <Button variant="outline" onClick={() => mutate()}>Дубора кӯшиш кардан</Button>
        </Card>
      ) : isLoading || !data ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
        </div>
      ) : items.length === 0 ? (
        <Card className="items-center gap-3 p-12 text-center">
          <p className="font-medium">Маҳсулот ёфт нашуд.</p>
          <p className="text-sm text-muted-foreground">
            {debounced ? "Ҷустуҷӯро иваз кунед." : "Аввалин маҳсулотро қабул кунед — скан кунед ва маълумотро пур кунед."}
          </p>
          {!debounced && <Button onClick={() => setReceiving(true)}>Қабули маҳсулот</Button>}
        </Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden p-0 md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Ном</TableHead>
                  <TableHead>Код</TableHead>
                  <TableHead className="text-right">Нарх</TableHead>
                  <TableHead className="text-right">Боқимонда</TableHead>
                  <TableHead className="w-20 pr-6"><span className="sr-only">Амал</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((p) => (
                  <TableRow key={p.id} onClick={(e) => { if (!(e.target as HTMLElement).closest("button")) setEditing(p); }} className="cursor-pointer hover:bg-muted/50">
                    <TableCell className="pl-6 font-medium">{p.name}</TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">{p.barcode}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatMoney(p.price)}</TableCell>
                    <TableCell className="text-right"><Stock quantity={p.quantity} /></TableCell>
                    <TableCell className="pr-6 text-right">
                      <Button size="icon" variant="ghost" aria-label={`Таҳрир: ${p.name}`} onClick={() => setEditing(p)}>
                        <Pencil className="size-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <ul className="space-y-3 md:hidden">
            {items.map((p) => (
              <li key={p.id}>
                <Card className="relative flex-row items-center justify-between gap-3 p-4 transition-colors active:bg-muted/60">
                  <div className="min-w-0">
                    <button type="button" onClick={() => setEditing(p)} className="block max-w-full truncate text-left font-medium after:absolute after:inset-0 after:content-['']">
                      {p.name}
                    </button>
                    <p className="text-sm text-muted-foreground tabular-nums">{p.barcode} · {formatMoney(p.price)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Stock quantity={p.quantity} />
                    <Pencil className="size-4 text-muted-foreground" aria-hidden />
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      <ReceiveDialog open={receiving} onOpenChange={setReceiving} onSaved={() => mutate()} />
      {editing && <EditProductDialog product={editing} onClose={() => setEditing(null)} onSaved={() => mutate()} />}
    </div>
  );
}
