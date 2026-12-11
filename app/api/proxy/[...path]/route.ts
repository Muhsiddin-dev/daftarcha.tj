import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import {
  ACCESS_COOKIE, ACCESS_MAX_AGE, BACKEND_URL,
  REFRESH_COOKIE, REFRESH_MAX_AGE, cookieOptions,
} from "@/lib/session";

type Ctx = { params: Promise<{ path: string[] }> };
type Tokens = { access_token: string; refresh_token?: string };

// POST /auth/refresh {refresh_token} → {access_token, ...}. Refresh token нав намешавад (stateless).
async function refreshTokens(refreshToken: string): Promise<Tokens | null> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
      cache: "no-store",
    });
    return res.ok ? ((await res.json()) as Tokens) : null;
  } catch {
    return null;
  }
}

async function handler(req: NextRequest, ctx: Ctx) {
  const { path } = await ctx.params;
  const jar = await cookies();
  const access = jar.get(ACCESS_COOKIE)?.value;
  const refresh = jar.get(REFRESH_COOKIE)?.value;

  const url = `${BACKEND_URL}/api/v1/${path.join("/")}${req.nextUrl.search}`;
  const contentType = req.headers.get("content-type");
  // SuperAdmin аз номи мағоза: фақат адади бутунро мегузаронем
  const shopHeader = req.headers.get("x-shop-id");
  const shopId = shopHeader && /^\d+$/.test(shopHeader) ? shopHeader : null;
  // Body-ро як бор мехонем, то ки дар retry истифода шавад
  const body = ["GET", "HEAD"].includes(req.method) ? undefined : await req.arrayBuffer();

  const forward = (token?: string) => {
    const headers = new Headers();
    if (contentType) headers.set("content-type", contentType);
    if (token) headers.set("authorization", `Bearer ${token}`);
    if (shopId) headers.set("x-shop-id", shopId);
    return fetch(url, { method: req.method, headers, body, cache: "no-store" });
  };

  let upstream: Response;
  try {
    upstream = await forward(access);
  } catch {
    return NextResponse.json({ detail: "Сервер дастрас нест." }, { status: 502 });
  }

  let renewed: Tokens | null = null;
  let sessionEnded = false;

  if (upstream.status === 401) {
    if (refresh) {
      renewed = await refreshTokens(refresh);
      if (renewed) upstream = await forward(renewed.access_token);
      else sessionEnded = true; // refresh низ кор накард — сессия воқеан тамом шуд
    } else {
      sessionEnded = true;
    }
    // Агар refresh муваффақ шуда, аммо retry боз 401 дод — ин мушкили нақш/дастрасӣ аст, на сессия
  }
  // 403 — обунаи мағоза тамом шудааст. Агар SuperAdmin аз номи мағоза кор кунад, ӯро аз система набароред.
  if (upstream.status === 403 && !shopId) sessionEnded = true;

  const res = new NextResponse(upstream.status === 204 ? null : upstream.body, {
    status: upstream.status,
    headers: { "content-type": upstream.headers.get("content-type") ?? "application/json" },
  });

  if (renewed) {
    res.cookies.set(ACCESS_COOKIE, renewed.access_token, cookieOptions(ACCESS_MAX_AGE));
    if (renewed.refresh_token) {
      res.cookies.set(REFRESH_COOKIE, renewed.refresh_token, cookieOptions(REFRESH_MAX_AGE));
    }
  }
  if (sessionEnded) {
    res.cookies.delete(ACCESS_COOKIE);
    res.cookies.delete(REFRESH_COOKIE);
    res.headers.set("x-session-ended", "1");
  }
  return res;
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
