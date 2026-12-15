import { NextResponse } from "next/server";
import { BackendError, backendErrorResponse, backendFetch } from "@/lib/backend";
import {
  ACCESS_COOKIE, ACCESS_MAX_AGE, REFRESH_COOKIE, REFRESH_MAX_AGE, cookieOptions,
} from "@/lib/session";

export const maxDuration = 30; // Vercel: муҳлати функсия (сония)

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  try {
    let payload: { username?: unknown; password?: unknown } | null = null;
    try {
      payload = await req.json();
    } catch {
      /* бадани нодуруст */
    }
    const username = typeof payload?.username === "string" ? payload.username.trim() : "";
    const password = typeof payload?.password === "string" ? payload.password : "";

    if (!username || !password) {
      return NextResponse.json({ detail: "Телефон (ё email) ва паролро ворид кунед." }, { status: 422, headers: NO_STORE });
    }
    if (username.length > 254 || password.length > 1024) {
      return NextResponse.json({ detail: "Маълумоти ворид кардашуда нодуруст аст." }, { status: 422, headers: NO_STORE });
    }

    // FastAPI OAuth2PasswordRequestForm: application/x-www-form-urlencoded
    const res = await backendFetch(
      "auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
        body: new URLSearchParams({ username, password }),
      },
      20_000,
    );

    if (!res.ok) {
      let detail = "Ворид шудан муяссар нашуд.";
      let status = res.status;

      if (res.status === 400 || res.status === 401) {
        detail = "Телефон/email ё парол нодуруст аст.";
      } else if (res.status === 403) {
        // "Мӯҳлати обунаи мағоза тамом шудааст…" — бояд ба корбар нишон дода шавад
        const data = await res.json().catch(() => null);
        if (typeof data?.detail === "string") detail = data.detail;
      } else if (res.status === 422) {
        detail = "Маълумоти ворид кардашуда нодуруст аст.";
      } else if (res.status >= 500) {
        console.error(`[auth/login] бекенд ${res.status} баргардонд`);
        detail = "Сервер ҳозир ҷавоб дода наметавонад. Баъдтар дубора кӯшиш кунед.";
        status = 502;
      }
      return NextResponse.json({ detail }, { status, headers: NO_STORE });
    }

    const tokens = (await res.json().catch(() => null)) as { access_token?: string; refresh_token?: string } | null;
    if (!tokens?.access_token || !tokens?.refresh_token) {
      console.error("[auth/login] бекенд ҷавоби нодуруст (бе access_token/refresh_token) баргардонд");
      throw new BackendError("network", "Ҷавоби нодурусти сервер.", 502, "BAD_RESPONSE");
    }

    const out = NextResponse.json({ ok: true }, { headers: NO_STORE });
    out.cookies.set(ACCESS_COOKIE, tokens.access_token, cookieOptions(ACCESS_MAX_AGE));
    out.cookies.set(REFRESH_COOKIE, tokens.refresh_token, cookieOptions(REFRESH_MAX_AGE));
    return out;
  } catch (err) {
    return backendErrorResponse(err);
  }
}
