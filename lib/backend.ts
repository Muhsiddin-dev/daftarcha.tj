import { NextResponse } from "next/server";

/**
 * Муроҷиат ба бекенди FastAPI аз тарафи сервер (route handler-ҳо).
 *  - BACKEND_URL-ро месанҷад (дар production бе он ба localhost намеравад — ин сабаби маъмулии 502 дар Vercel аст);
 *  - вақти интизориро маҳдуд мекунад (timeout), хатогиро ба BackendError табдил медиҳад ва дар логи Vercel менависад.
 */

let warnedHttp = false;

export type BackendErrorKind = "config" | "timeout" | "network";

export class BackendError extends Error {
  constructor(
    public kind: BackendErrorKind,
    message: string,
    public status: number,
    public code?: string,
  ) {
    super(message);
  }
}

/** Асоси суроға бе "/" ва бе "/api/v1" (ин ҷо худамон илова мекунем). */
export function backendBase(): string {
  const raw = process.env.BACKEND_URL?.trim();

  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      console.error("[backend] BACKEND_URL дар муҳит танзим нашудааст (Vercel → Settings → Environment Variables).");
      throw new BackendError("config", "Сервер дастрас нест. Баъдтар дубора кӯшиш кунед.", 503, "CONFIG_MISSING");
    }
    return "http://localhost:8000"; // танҳо барои таҳияи маҳаллӣ
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    console.error("[backend] BACKEND_URL суроғаи дуруст нест (бояд https://… бошад).");
    throw new BackendError("config", "Сервер дастрас нест. Баъдтар дубора кӯшиш кунед.", 503, "CONFIG_INVALID");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    console.error("[backend] BACKEND_URL бояд бо http:// ё https:// оғоз шавад.");
    throw new BackendError("config", "Сервер дастрас нест. Баъдтар дубора кӯшиш кунед.", 503, "CONFIG_INVALID");
  }
  if (!warnedHttp && process.env.NODE_ENV === "production" && url.protocol === "http:" && url.hostname !== "localhost") {
    warnedHttp = true; // танҳо як бор дар ҳар инстанси функсия
    console.warn("[backend] BACKEND_URL аз HTTP истифода мебарад — дар production HTTPS тавсия мешавад.");
  }

  return (url.origin + url.pathname).replace(/\/+$/, "").replace(/\/api\/v1$/, "");
}

/** `path` — бе "/api/v1/" (масалан "auth/login" ё "debtors?limit=30"). */
export async function backendFetch(path: string, init: RequestInit = {}, timeoutMs = 15_000): Promise<Response> {
  const base = backendBase();
  const clean = path.replace(/^\/+/, "");

  try {
    return await fetch(`${base}/api/v1/${clean}`, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const e = err as { name?: string; code?: string; cause?: { code?: string; message?: string } };
    const code = e.cause?.code ?? e.code;
    const where = clean.split("?")[0]; // бе параметрҳои ҷустуҷӯ (маълумоти шахсӣ дар лог нест)

    if (e.name === "TimeoutError" || e.name === "AbortError") {
      console.error(`[backend] timeout (${timeoutMs}ms): ${init.method ?? "GET"} /${where}`);
      throw new BackendError("timeout", "Сервер дер ҷавоб медиҳад. Баъдтар дубора кӯшиш кунед.", 504, "TIMEOUT");
    }
    // ECONNREFUSED / ENOTFOUND / ETIMEDOUT / CERT_* / UND_ERR_* …
    console.error(`[backend] fetch failed: ${init.method ?? "GET"} /${where} →`, code ?? e.cause?.message ?? e.name);
    throw new BackendError("network", "Сервер дастрас нест. Баъдтар дубора кӯшиш кунед.", 502, code ?? "NETWORK");
  }
}

/** Хатои BackendError → ҷавоби JSON; ҳар хатои дигар → 500 (бе ошкор кардани тафсилот). */
export function backendErrorResponse(err: unknown) {
  if (err instanceof BackendError) {
    return NextResponse.json({ detail: err.message, code: err.code ?? err.kind }, { status: err.status });
  }
  console.error("[api] unexpected error:", err);
  return NextResponse.json({ detail: "Хатои дохилӣ. Баъдтар дубора кӯшиш кунед." }, { status: 500 });
}
