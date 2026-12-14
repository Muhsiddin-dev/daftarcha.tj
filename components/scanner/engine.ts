import type { DecodeHintType as DecodeHint } from "@zxing/library"; // танҳо тип — ба bundle намеравад

/* Мотор: 1) BarcodeDetector (Chrome/Android, Edge…) — зуд; 2) @zxing/browser — iOS Safari, Firefox, нотбук. */

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<{ rawValue: string }[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

export type Stop = () => void;

function constraintsFor(deviceId?: string): MediaStreamConstraints {
  return {
    audio: false,
    video: deviceId
      ? { deviceId: { exact: deviceId } }
      : { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
  };
}

async function startNative(video: HTMLVideoElement, deviceId: string | undefined, onCode: (c: string) => void): Promise<Stop> {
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
      /* кадри холӣ */
    } finally {
      busy = false;
    }
  }, 200);
  return () => {
    window.clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
  };
}

async function startZxing(video: HTMLVideoElement, deviceId: string | undefined, onCode: (c: string) => void): Promise<Stop> {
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
}

export function startCamera(video: HTMLVideoElement, deviceId: string | undefined, onCode: (c: string) => void) {
  return (window.BarcodeDetector ? startNative : startZxing)(video, deviceId, onCode);
}

export function describeError(err: unknown) {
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

/** Садои кӯтоҳи сканер; дар ҷое, ки иҷозат нест, хомӯшона нодида гирифта мешавад. */
let audioCtx: AudioContext | null = null;
export function beep() {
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
