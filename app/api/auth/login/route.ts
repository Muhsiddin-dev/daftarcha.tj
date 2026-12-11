import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE, ACCESS_MAX_AGE, BACKEND_URL,
  REFRESH_COOKIE, REFRESH_MAX_AGE, cookieOptions,
} from "@/lib/session";

export async function POST(req: Request) {
  const payload = await req.json().catch(() => null);
  const username = typeof payload?.username === "string" ? payload.username.trim() : "";
  const password = typeof payload?.password === "string" ? payload.password : "";

  if (!username || !password) {
    return NextResponse.json({ detail: "Телефон (ё email) ва паролро ворид кунед." }, { status: 422 });
  }

  let res: Response;
  try {
    // FastAPI OAuth2PasswordRequestForm: application/x-www-form-urlencoded
    res = await fetch(`${BACKEND_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ username, password }),
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ detail: "Сервер дастрас нест. Баъдтар дубора кӯшиш кунед." }, { status: 502 });
  }

  if (!res.ok) {
    const credentialsError = res.status === 400 || res.status === 401;
    let detail = credentialsError ? "Телефон/email ё парол нодуруст аст." : "Ворид шудан муяссар нашуд.";
    if (res.status === 403) {
      // "Мӯҳлати обунаи мағоза тамом шудааст…" — бояд ба корбар нишон дода шавад
      const data = await res.json().catch(() => null);
      if (typeof data?.detail === "string") detail = data.detail;
    }
    return NextResponse.json({ detail }, { status: res.status });
  }

  const tokens = (await res.json()) as { access_token: string; refresh_token: string };
  const out = NextResponse.json({ ok: true });
  out.cookies.set(ACCESS_COOKIE, tokens.access_token, cookieOptions(ACCESS_MAX_AGE));
  out.cookies.set(REFRESH_COOKIE, tokens.refresh_token, cookieOptions(REFRESH_MAX_AGE));
  return out;
}
