"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
}
const KEY = "dc_install_dismissed";

/** Танҳо дар телефон ва танҳо агар барнома ҳанӯз насб нашуда бошад. */
export function InstallPrompt() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    let dismissed = false;
    try {
      dismissed = !!window.localStorage.getItem(KEY);
    } catch {
      /* ignore */
    }
    if (standalone || !touch || dismissed) return;

    if (/iphone|ipad|ipod/i.test(navigator.userAgent)) {
      setIos(true);
      setShow(true);
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  function dismiss() {
    setShow(false);
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
  }

  if (!show) return null;

  return (
    <Card className="flex-row items-center gap-3 border-primary/20 bg-primary/5 p-4 lg:hidden">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
        <Download className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">Daftarcha-ро ҳамчун барнома насб кунед</p>
        {ios && !event ? (
          <p className="text-muted-foreground">
            Тугмаи <Share className="inline size-4 align-text-bottom" aria-label="Мубодила" /> → «Ба экрани асосӣ» (Add to Home Screen).
          </p>
        ) : (
          <p className="text-muted-foreground">Бе навори браузер, дар экрани асосӣ.</p>
        )}
      </div>
      {event && (
        <Button
          size="sm"
          onClick={async () => {
            await event.prompt();
            dismiss();
          }}
        >
          Насб
        </Button>
      )}
      <button onClick={dismiss} aria-label="Пӯшидан" className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground active:bg-muted">
        <X className="size-4" />
      </button>
    </Card>
  );
}
