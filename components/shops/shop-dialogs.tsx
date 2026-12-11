"use client";

import { useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AppDialogContent as DialogContent } from "@/components/ui/app-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api-client";
import type { Shop } from "@/lib/types";

/** Санаи тамомшавӣ аз санаи пардохт барвақттар буда наметавонад (бекенд низ 422 медиҳад). */
function datesError(paid: string, expires: string) {
  return paid && expires && expires < paid ? "Санаи тамомшавӣ аз санаи пардохт барвақттар буда наметавонад." : null;
}

export function CreateShopDialog({ onSaved }: { onSaved: () => void }) {
  const empty = { shop_name: "", owner_name: "", phone: "", password: "", subscription_paid_at: "", subscription_expires_at: "" };
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    if (!form.shop_name.trim() || !form.owner_name.trim() || !form.phone.trim() || !form.password) {
      return setError("Номи мағоза, соҳиб, телефон ва паролро ворид кунед.");
    }
    const dErr = datesError(form.subscription_paid_at, form.subscription_expires_at);
    if (dErr) return setError(dErr);

    setBusy(true);
    try {
      // ⚠️ shop_name / owner_name / phone / password — аз README ва мисоли ShopOut; бо ShopCreate санҷед
      await api("admin/shops", {
        method: "POST",
        body: JSON.stringify({
          shop_name: form.shop_name.trim(),
          owner_name: form.owner_name.trim(),
          phone: form.phone.trim(),
          password: form.password,
          ...(form.subscription_paid_at && { subscription_paid_at: form.subscription_paid_at }),
          ...(form.subscription_expires_at && { subscription_expires_at: form.subscription_expires_at }),
        }),
      });
      toast.success("Мағоза сохта шуд.");
      setForm(empty);
      setOpen(false);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Мағоза сохта нашуд."); // 409 — телефони такрорӣ
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setForm(empty); setError(null); } }}>
      <DialogTrigger asChild>
        <Button><Plus className="size-4" aria-hidden />Мағозаи нав</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Мағозаи нав</DialogTitle>
            <DialogDescription>Соҳиб бо рақами телефон ва парол ворид мешавад.</DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="s_name">Номи мағоза</Label>
            <Input id="s_name" value={form.shop_name} onChange={set("shop_name")} className="h-11" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="s_owner">Номи соҳиб</Label>
            <Input id="s_owner" value={form.owner_name} onChange={set("owner_name")} className="h-11" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s_phone">Телефон (воридшавӣ)</Label>
              <Input id="s_phone" type="tel" value={form.phone} onChange={set("phone")} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s_pass">Парол</Label>
              <Input id="s_pass" type="text" autoComplete="off" value={form.password} onChange={set("password")} className="h-11" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s_paid">Санаи пардохти обуна</Label>
              <Input id="s_paid" type="date" value={form.subscription_paid_at} onChange={set("subscription_paid_at")} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s_exp">Обуна то (рӯзи охир)</Label>
              <Input id="s_exp" type="date" value={form.subscription_expires_at} onChange={set("subscription_expires_at")} className="h-11" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Агар санаҳо холӣ бошанд, мӯҳлати обуна маҳдуд нест.</p>

          <div aria-live="polite">{error && <p className="text-sm text-destructive">{error}</p>}</div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Бекор кардан</Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Сохтан
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ExtendSubscriptionDialog({ shop, onClose, onSaved }: {
  shop: Shop;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [paid, setPaid] = useState(shop.subscription_paid_at ?? "");
  const [expires, setExpires] = useState(shop.subscription_expires_at ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const dErr = datesError(paid, expires);
    if (dErr) return setError(dErr);

    setBusy(true);
    try {
      // null — маҳдудияти мӯҳлат бардошта мешавад
      await api(`admin/shops/${shop.id}`, {
        method: "PATCH",
        body: JSON.stringify({ subscription_paid_at: paid || null, subscription_expires_at: expires || null }),
      });
      toast.success("Обуна навсозӣ шуд.");
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Навсозӣ муяссар нашуд.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !busy && !o && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Тамдиди обуна</DialogTitle>
            <DialogDescription>{shop.shop_name} · {shop.owner_name}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="x_paid">Санаи пардохт</Label>
              <Input id="x_paid" type="date" value={paid} onChange={(e) => setPaid(e.target.value)} className="h-11" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="x_exp">Обуна то (рӯзи охир)</Label>
              <Input id="x_exp" type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className="h-11" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">Холӣ мондани санаҳо маҳдудияти мӯҳлатро бармедорад.</p>
          <div aria-live="polite">{error && <p className="text-sm text-destructive">{error}</p>}</div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Бекор кардан</Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Сабт кардан
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
