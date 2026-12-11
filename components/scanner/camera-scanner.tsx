"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera, CameraOff, Check, Flashlight, FlashlightOff, Loader2, ScanBarcode, SwitchCamera, X,
} from "lucide-react";
import type { DecodeHintType as DecodeHint } from "@zxing/library"; // танҳо тип — ба bundle намеравад
import { cn } from "@/lib/utils";

/* ───────────────────────── Мотор ─────────────────────────
   1) BarcodeDetector (Chrome/Android, Edge ва ғ.) — зуд, батареяро кам сарф мекунад.
   2) @zxing/browser — барои Safari/iOS, Firefox, нотбук бе BarcodeDetector (dynamic import).
   Камера бо кушодани компонент ХУДКОР оғоз мешавад — аз корбар «скан ё дастӣ?» пурсида намешавад. */

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

type Stop = () => void;
type Starter = (video: HTMLVideoElement, deviceId: string | undefined, onCode: (code: string) => void) => Promise<Stop>;

function constraintsFor(deviceId?: string): MediaStreamConstraints {
  return {
    audio: false,
    video: deviceId
      ? { deviceId: { exact: deviceId } }
      : { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
  };
}

const startNative: Starter = async (video, deviceId, onCode) => {
  const detector = new window.BarcodeDetector!();
  const stream = await navigator.mediaDevices.getUserMedia(constraintsFor(deviceId));
  video.srcObject = stream;
  try {
    await video.play();
  } catch (err) {
    stream.getTracks().forEach((t) => t.stop());
    throw err;
  }

  let busy = false;
  const timer = window.setInterval(async () => {
    if (busy || video.readyState < 2) return;
    busy = true;
    try {
      const value = (await detector.detect(video))[0]?.rawValue;
      if (value) onCode(value);
    } catch {
      /* кадри холӣ — нодида мегирем */
    } finally {
      busy = false;
    }
  }, 200);

  return () => {
    window.clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  };
};

const startZxing: Starter = async (video, deviceId, onCode) => {
  const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] = await Promise.all([
    import("@zxing/browser"),
    import("@zxing/library"),
  ]);

  const hints = new Map<DecodeHint, unknown>([
    [
      DecodeHintType.POSSIBLE_FORMATS,
      [
        BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E,
        BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.ITF, BarcodeFormat.QR_CODE,
      ],
    ],
    [DecodeHintType.TRY_HARDER, true],
  ]);

  const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 150 });
  const controls = await reader.decodeFromConstraints(constraintsFor(deviceId), video, (result) => {
    if (result) onCode(result.getText());
  });
  return () => controls.stop();
};

function describeError(err: unknown) {
  if (typeof window !== "undefined" && (!window.isSecureContext || !navigator.mediaDevices)) {
    return "Камера танҳо дар пайвасти HTTPS (ё localhost) кор мекунад.";
  }
  const name = err instanceof DOMException ? err.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Иҷозати камера дода нашуд. Дар танзимоти браузер ба ин сайт иҷозат диҳед.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") return "Камера ёфт нашуд.";
  if (name === "NotReadableError" || name === "AbortError") {
    return "Камера аз ҷониби барномаи дигар истифода мешавад. Онро пӯшед ва дубора кӯшиш кунед.";
  }
  return "Камера кушода нашуд.";
}

/** Садои кӯтоҳи сканер (беep). Дар браузерҳое, ки иҷозат намедиҳанд, хомӯшона нодида гирифта мешавад. */
let audioCtx: AudioContext | null = null;
function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    audioCtx ??= new Ctx();
    void audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "square";
    osc.frequency.value = 1760;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.09);
  } catch {
    /* ignore */
  }
}

export interface ScanStatus {
  tone: "ok" | "error" | "info";
  text: string;
}

interface Props {
  onScan: (code: string) => void;
  /** Камера бо кушодани компонент худкор оғоз шавад (пешфарз: ҳа). */
  autoStart?: boolean;
  /** Паём дар дохили видео (ном ✓ / хатогӣ / «Ҷустуҷӯ…») — чашм аз камера дур намешавад. */
  status?: ScanStatus | null;
  onOpenChange?: (open: boolean) => void;
  /** Камера кушода нашуд (иҷозат нест, HTTPS нест…) — масалан, майдони кодро нишон диҳед. */
  onUnavailable?: () => void;
}

// Як код дар ин муддат такроран қабул намешавад (маҳсулот дар кадр монда бошад, миқдор зиёд нашавад)
const COOLDOWN_MS = 2500;

export function CameraScanner({ onScan, autoStart = true, status = null, onOpenChange, onUnavailable }: Props) {
  const [open, setOpen] = useState(autoStart);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<string[]>([]);
  const [deviceId, setDeviceId] = useState<string | undefined>();
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const [lastCode, setLastCode] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const cbs = useRef({ onScan, onOpenChange, onUnavailable });
  const last = useRef({ code: "", at: 0 });
  const clearTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    cbs.current = { onScan, onOpenChange, onUnavailable };
  });

  const changeOpen = useCallback((next: boolean) => {
    setOpen(next);
    cbs.current.onOpenChange?.(next);
  }, []);

  const handleCode = useCallback((raw: string) => {
    const code = raw.trim();
    if (!code || (code === last.current.code && Date.now() - last.current.at < COOLDOWN_MS)) return;
    last.current = { code, at: Date.now() };

    navigator.vibrate?.(60);
    beep();
    setFlashKey((k) => k + 1);
    setLastCode(code);
    window.clearTimeout(clearTimer.current);
    clearTimer.current = window.setTimeout(() => setLastCode(null), 1500);

    cbs.current.onScan(code);
  }, []);

  useEffect(() => {
    if (!open) return;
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
        const start = window.BarcodeDetector ? startNative : startZxing;
        const s = await start(video, deviceId, handleCode);
        if (cancelled) return s();
        stop = s;

        // Чароғак (torch) — танҳо дар Android/Chrome
        const track = (video.srcObject as MediaStream | null)?.getVideoTracks()[0];
        const caps = track?.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined;
        setTorchSupported(!!caps?.torch);

        // Рӯйхати камераҳо баъд аз иҷозат пур мешавад
        const all = await navigator.mediaDevices.enumerateDevices();
        if (!cancelled) setDevices(all.filter((d) => d.kind === "videoinput" && d.deviceId).map((d) => d.deviceId));
      } catch (err) {
        if (cancelled) return;
        setError(describeError(err));
        setOpen(false);
        cbs.current.onOpenChange?.(false);
        cbs.current.onUnavailable?.();
      } finally {
        if (!cancelled) setStarting(false);
      }
    })();

    return () => {
      cancelled = true;
      stop?.();
      window.clearTimeout(clearTimer.current);
    };
  }, [open, deviceId, handleCode]);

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

  /* ───── Камера пӯшида аст (корбар пӯшид ё хатогӣ) ───── */
  if (!open) {
    return (
      <div
        className={cn(
          "flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center",
          error ? "border-destructive/40 bg-destructive/5" : "border-border bg-muted/40",
        )}
      >
        <span className="grid size-12 place-items-center rounded-full bg-card shadow-sm">
          {error ? <CameraOff className="size-6 text-destructive" aria-hidden /> : <ScanBarcode className="size-6 text-primary" aria-hidden />}
        </span>
        <p role={error ? "alert" : undefined} className={cn("max-w-xs text-sm", error && "text-destructive")}>
          {error ?? "Камера пӯшида аст"}
        </p>
        <button
          type="button"
          onClick={() => changeOpen(true)}
          className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-5 text-base font-medium text-primary-foreground shadow-sm active:scale-[0.98]"
        >
          <Camera className="size-5" aria-hidden />
          {error ? "Дубора кӯшиш кардан" : "Камераро кушодан"}
        </button>
      </div>
    );
  }

  /* ───── Видоискатель ───── */
  const pill: ScanStatus | null = status ?? (lastCode ? { tone: "ok", text: lastCode } : null);
  const ctrl =
    "grid size-11 place-items-center rounded-full bg-black/45 text-white backdrop-blur-sm transition active:scale-95 focus-visible:outline-2 focus-visible:outline-white";

  return (
    <div className="relative isolate overflow-hidden rounded-2xl bg-black shadow-lg ring-1 ring-black/10">
      {/* playsInline + muted — барои iOS Safari ҳатмист */}
      <video
        ref={videoRef}
        playsInline
        muted
        autoPlay
        className="aspect-[4/3] max-h-[62dvh] w-full object-cover sm:aspect-video"
      />

      {/* Тирагии гирди чаҳорчӯба + гӯшаҳо + хати лазерӣ */}
      <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
        <div className="relative h-[44%] w-[82%] rounded-2xl shadow-[0_0_0_9999px_rgb(6_12_32/0.58)]">
          <i className="absolute -top-0.5 -left-0.5 size-8 rounded-tl-2xl border-t-4 border-l-4 border-white" />
          <i className="absolute -top-0.5 -right-0.5 size-8 rounded-tr-2xl border-t-4 border-r-4 border-white" />
          <i className="absolute -bottom-0.5 -left-0.5 size-8 rounded-bl-2xl border-b-4 border-l-4 border-white" />
          <i className="absolute -right-0.5 -bottom-0.5 size-8 rounded-br-2xl border-r-4 border-b-4 border-white" />
          {!starting && <span className="scan-line" />}
        </div>
      </div>

      {/* Лаҳзаи муваффақ: равшании сабз + аломати ✓ */}
      {flashKey > 0 && (
        <>
          <div key={`f${flashKey}`} className="scan-flash pointer-events-none absolute inset-0 bg-income/50" aria-hidden />
          <div key={`p${flashKey}`} className="scan-pop pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
            <span className="grid size-16 place-items-center rounded-full bg-income text-white shadow-xl">
              <Check className="size-9" strokeWidth={3} />
            </span>
          </div>
        </>
      )}

      {/* Боло: ҳолат + тугмаҳо */}
      <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-black/60 to-transparent p-3">
        <span className="flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex size-2 rounded-full bg-red-500" />
          </span>
          Скан
        </span>

        <div className="flex gap-2">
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
          <button type="button" onClick={() => changeOpen(false)} aria-label="Бастани камера" className={ctrl}>
            <X className="size-5" />
          </button>
        </div>
      </div>

      {/* Поён: роҳнамо ё натиҷа */}
      <div aria-live="polite" className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-black/65 to-transparent p-3 pt-8">
        {starting ? (
          <span role="status" className="flex items-center gap-2 rounded-full bg-black/55 px-4 py-2 text-sm text-white">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Камера кушода мешавад…
          </span>
        ) : pill ? (
          <span
            className={cn(
              "max-w-full rounded-2xl px-4 py-2 text-center text-sm font-medium text-white shadow-lg",
              pill.tone === "ok" && "bg-income",
              pill.tone === "error" && "bg-debt",
              pill.tone === "info" && "bg-black/60",
            )}
          >
            {pill.tone === "ok" && "✓ "}
            {pill.text}
          </span>
        ) : (
          <span className="rounded-full bg-black/45 px-4 py-2 text-sm text-white/95 backdrop-blur-sm">
            Штрих-код ё QR-ро дар чаҳорчӯба нигоҳ доред
          </span>
        )}
      </div>
    </div>
  );
}
