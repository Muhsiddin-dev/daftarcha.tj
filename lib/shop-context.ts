"use client";

import { useMemo, useSyncExternalStore } from "react";
import { mutate } from "swr";

/**
 * SuperAdmin аз номи мағоза кор мекунад: мағозаи интихобшуда дар localStorage нигоҳ дошта мешавад
 * ва ба ҳар дархости /debtors, /debts, /payments, /products сарлавҳаи X-Shop-Id илова мешавад.
 * Барои Shop Owner ин ҳеҷ гоҳ истифода намешавад.
 */
const KEY = "dc_shop";
const EVENT = "dc-shop-change";

export interface ShopRef {
  id: number;
  name: string;
}

function read() {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): ShopRef | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return typeof v?.id === "number" && typeof v?.name === "string" ? v : null;
  } catch {
    return null;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export const getShop = () => parse(read());

export function setShop(shop: ShopRef | null) {
  try {
    if (shop) window.localStorage.setItem(KEY, JSON.stringify(shop));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* localStorage дастнорас (ҳолати хусусӣ) */
  }
  window.dispatchEvent(new Event(EVENT));
  // Маълумоти мағозаи пештара дар кэш намонад (auth/me ва stats-ро нигоҳ медорем)
  void mutate((key) => typeof key === "string" && /(debtors|debts|payments|products)/.test(key), undefined, {
    revalidate: true,
  });
}

export function clearShop() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function useShop() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return useMemo(() => parse(raw), [raw]);
}
