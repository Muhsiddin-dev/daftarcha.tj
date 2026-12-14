"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CameraOff, Check, Flashlight, FlashlightOff, Keyboard, Loader2, RefreshCw, SwitchCamera, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { beep, describeError, startCamera, type Stop } from "./engine";

export interface ScanStatus {
  tone: "ok" | "error" | "info";
  text: string;
}

interface Props {
  onScan: (code: string) => void;
  onClose: () => void;
  /** Паём зери чаҳорчӯба (ном ✓ / хатогӣ / «Ҷустуҷӯ…»). */
  status?: ScanStatus | null;
  /** Камера мемонад, аммо кодҳо қабул намешаванд (масалан, варақаи маҳсулот кушода аст). */
  paused?: boolean;
  title?: string;
  /** Варақаи поёнӣ (сабад, маълумоти маҳсулот…). */
  children?: React.ReactNode;
}

// Як код дар ин муддат такроран қабул намешавад (маҳсулот дар кадр монад, миқдор зиёд намешавад)
const COOLDOWN_MS = 2500;

/**
 * Сканери экрани пурра — мисли барномаҳои сканер: камера тамоми экранро мегирад, боло — тугмаҳо,
 * поён — варақа бо натиҷа. Бо кушодан худкор оғоз мешавад. Тавассути portal ба <body> кашида мешавад.
 */
export function ScannerOverlay({ onScan, onClose, status = null, paused = false, title = "Скан", children }: Props) {
  const [mounted, setMounted] = useState(false);
  const [starting, setStarting] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [devices, setDevices] = useState<string[]>([]);
  const [deviceId, setDeviceId] = useState<string | undefined>();
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [manual, setManual] = useState(false);
  const [manualCode, setManualCode] = useState("");
  const [flashKey, setFlashKey] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const cbs = useRef({ onScan, onClose });
  const pausedRef = useRef(paused);
  const last = useRef({ code: "", at: 0 });

  useEffect(() => {
    cbs.current = { onScan, onClose };
    pausedRef.current = paused;
  });
  useEffect(() => setMounted(true), []);

  // Саҳифа дар зери сканер лағжиш нахӯрад; Escape — пӯшидан
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cbs.current.onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const handleCode = useCallback((raw: string) => {
    const code = raw.trim();
    if (!code || pausedRef.current) return;
    if (code === last.current.code && Date.now() - last.current.at < COOLDOWN_MS) return;
    last.current = { code, at: Date.now() };
    navigator.vibrate?.(60);
    beep();
    setFlashKey((k) => k + 1);
    cbs.current.onScan(code);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    let stop: Stop | undefined;
    setStarting(true);
    setError(null);
    setTorchOn(false);

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no-media");
        const s = await startCamera(video, deviceId, handleCode);
        if (cancelled) return s();
        stop = s;

        const track = (video.srcObject as MediaStream | null)?.getVideoTracks()[0];
        const caps = track?.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined;
        setTorchSupported(!!caps?.torch);

        const all = await navigator.mediaDevices.enumerateDevices();
        if (!cancelled) setDevices(all.filter((d) => d.kind === "videoinput" && d.deviceId).map((d) => d.deviceId));
      } catch (err) {
        if (cancelled) return;
        setError(describeError(err));
        setManual(true); // камера нест → кодгузории дастӣ худкор пайдо мешавад
      } finally {
        if (!cancelled) setStarting(false);
      }
    })();

    return () => {
      cancelled = true;
      stop?.();
    };
  }, [mounted, deviceId, attempt, handleCode]);

  function switchCamera() {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    const current = stream?.getVideoTracks()[0]?.getSettings().deviceId ?? deviceId;
    const i = devices.indexOf(current ?? "");
    setDeviceId(devices[(i + 1) % devices.length]);
  }

  async function toggleTorch() {
    const track = (videoRef.current?.srcObject as MediaStream | null)?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as unknown as MediaTrackConstraintSet] });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  }

  function submitManual(e: React.FormEvent) {
    e.preventDefault();
    const code = manualCode.trim();
    if (!code || pausedRef.current) return;
    setManualCode("");
    cbs.current.onScan(code);
  }

  if (!mounted) return null;

  const ctrl =
    "grid size-11 place-items-center rounded-full bg-black/40 text-white backdrop-blur-md transition active:scale-90 active:bg-black/60 focus-visible:outline-2 focus-visible:outline-white";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      // pointer-events: auto — агар диалоги Radix кушода бошад, ӯ ба body «none» мегузорад
      style={{ pointerEvents: "auto" }}
      className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-black text-white"
    >
      <video ref={videoRef} playsInline muted autoPlay className={cn("absolute inset-0 size-full object-cover", error && "hidden")} />

      {/* ── Чаҳорчӯба, хати лазерӣ, роҳнамо ── */}
      {!error && (
        <div className="pointer-events-none absolute inset-x-0 top-[17%] flex flex-col items-center gap-4 px-6">
          <div className="relative h-44 w-full max-w-sm rounded-2xl shadow-[0_0_0_9999px_rgb(6_12_32/0.62)]" aria-hidden>
            <i className="absolute -top-0.5 -left-0.5 size-9 rounded-tl-2xl border-t-4 border-l-4 border-white" />
            <i className="absolute -top-0.5 -right-0.5 size-9 rounded-tr-2xl border-t-4 border-r-4 border-white" />
            <i className="absolute -bottom-0.5 -left-0.5 size-9 rounded-bl-2xl border-b-4 border-l-4 border-white" />
            <i className="absolute -right-0.5 -bottom-0.5 size-9 rounded-br-2xl border-r-4 border-b-4 border-white" />
            {!starting && !paused && <span className="scan-line" />}
            {flashKey > 0 && (
              <span key={flashKey} className="scan-pop absolute inset-0 grid place-items-center">
                <span className="grid size-16 place-items-center rounded-full bg-income text-white shadow-xl">
                  <Check className="size-9" strokeWidth={3} />
                </span>
              </span>
            )}
          </div>

          <div aria-live="polite" className="flex min-h-10 justify-center">
            {starting ? (
              <span role="status" className="flex items-center gap-2 rounded-full bg-black/55 px-4 py-2 text-sm">
                <Loader2 className="size-4 animate-spin" aria-hidden />
                Камера кушода мешавад…
              </span>
            ) : status ? (
              <span
                className={cn(
                  "max-w-full rounded-2xl px-4 py-2 text-center text-sm font-medium shadow-lg",
                  status.tone === "ok" && "bg-income",
                  status.tone === "error" && "bg-debt",
                  status.tone === "info" && "bg-black/60",
                )}
              >
                {status.tone === "ok" && "✓ "}
                {status.text}
              </span>
            ) : (
              <span className="rounded-full bg-black/45 px-4 py-2 text-sm text-white/95 backdrop-blur-sm">
                Штрих-код ё QR-ро дар чаҳорчӯба нигоҳ доред
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Хатогӣ (камера нест) ── */}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-8 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-white/10">
            <CameraOff className="size-8" aria-hidden />
          </span>
          <p role="alert" className="max-w-xs text-base">{error}</p>
          <button
            type="button"
            onClick={() => setAttempt((a) => a + 1)}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-5 font-medium text-black active:scale-95"
          >
            <RefreshCw className="size-4" aria-hidden />
            Дубора кӯшиш кардан
          </button>
        </div>
      )}

      {/* ── Навори боло ── */}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 bg-gradient-to-b from-black/70 to-transparent px-3 pb-6 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button type="button" onClick={onClose} aria-label="Бастани сканер" className={ctrl}>
          <X className="size-5" />
        </button>

        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-red-500" />
          </span>
          {title}
        </span>

        <div className="flex gap-2">
          <button type="button" onClick={() => setManual((v) => !v)} aria-pressed={manual} aria-label="Кодро дастӣ ворид кардан" className={cn(ctrl, manual && "bg-white text-black")}>
            <Keyboard className="size-5" />
          </button>
          {torchSupported && (
            <button type="button" onClick={toggleTorch} aria-pressed={torchOn} aria-label="Чароғак" className={cn(ctrl, torchOn && "bg-amber-400 text-black")}>
              {torchOn ? <FlashlightOff className="size-5" /> : <Flashlight className="size-5" />}
            </button>
          )}
          {devices.length > 1 && (
            <button type="button" onClick={switchCamera} aria-label="Камераи дигар" className={ctrl}>
              <SwitchCamera className="size-5" />
            </button>
          )}
        </div>
      </div>

      {/* ── Кодгузории дастӣ (захира) ── */}
      {manual && (
        <form onSubmit={submitManual} className="absolute inset-x-3 top-[calc(max(0.75rem,env(safe-area-inset-top))+4.25rem)] z-10 flex gap-2">
          <input
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            autoComplete="off"
            placeholder="Кодро ворид кунед"
            aria-label="Код (barcode/QR)"
            className="h-12 min-w-0 flex-1 rounded-xl bg-white px-4 text-base text-black outline-none placeholder:text-black/40"
          />
          <button type="submit" className="h-12 rounded-xl bg-primary px-5 font-medium text-primary-foreground active:scale-95">
            Ёфтан
          </button>
        </form>
      )}

      {/* ── Варақаи поёнӣ ── */}
      {children && (
        <div className="absolute inset-x-0 bottom-0 z-10 max-h-[62dvh] animate-in overflow-y-auto rounded-t-3xl bg-card pb-[max(0.5rem,env(safe-area-inset-bottom))] text-card-foreground shadow-2xl duration-300 slide-in-from-bottom">
          <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-muted-foreground/30" aria-hidden />
          {children}
        </div>
      )}
    </div>,
    document.body,
  );
}
