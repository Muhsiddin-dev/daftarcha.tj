import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { backendErrorResponse, backendFetch, BackendError } from "@/lib/backend";
import {
  ACCESS_COOKIE, ACCESS_MAX_AGE, REFRESH_COOKIE, REFRESH_MAX_AGE, cookieOptions,
} from "@/lib/session";

export const maxDuration = 30; // Vercel: муҳлати функсия (сония)

type Ctx = { params: Promise<{ path: string[] }> };
type Tokens = { access_token: string; refresh_token?: string };
type Refresh = { status: "ok"; tokens: Tokens } | { status: "rejected" } | { status: "error" };

// Танҳо роҳҳои маълум аз браузер ба бекенд мегузаранд (login/refresh аз ин ҷо намегузаранд)
const ALLOWED = /^(?:auth\/me|stats|debtors|debts|payments|products|admin\/shops)(?:\/|$)/;

/** POST/PATCH/DELETE танҳо аз ҳамин сайт (ҳимояи иловагӣ ба болои SameSite=Lax). */
function sameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  return [req.headers.get("host"), req.headers.get("x-forwarded-host")]
    .filter((h): h is string => !!h)
    .some((h) => h.split(",")[0].trim() === host);
}

/** POST /auth/refresh {refresh_token} → {access_token}. «rejected» ≠ «error»: агар бекенд нест, корбарро аз система набароред. */
async function refreshTokens(refreshToken: string): Promise<Refresh> {
  try {
    const res = await backendFetch(
      "auth/refresh",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      },
      10_000,
    );
    if (res.status === 401 || res.status === 403) return { status: "rejected" };
    if (!res.ok) return { status: "error" };
    const tokens = (await res.json().catch(() => null)) as Tokens | null;
    return tokens?.access_token ? { status: "ok", tokens } : { status: "error" };
  } catch {
    return { status: "error" };
  }
}

async function handler(req: NextRequest, ctx: Ctx) {
  try {
    const { path } = await ctx.params;

    if (path.some((seg) => !seg || seg === "." || seg === ".." || /[\\/]/.test(seg))) {
      return NextResponse.json({ detail: "Роҳи нодуруст." }, { status: 400 });
    }
    const joined = path.join("/");
    if (!ALLOWED.test(joined)) {
      return NextResponse.json({ detail: "Ёфт нашуд." }, { status: 404 });
    }
    if (!["GET", "HEAD"].includes(req.method) && !sameOrigin(req)) {
      return NextResponse.json({ detail: "Дархост рад шуд." }, { status: 403 });
    }

    const jar = await cookies();
    const access = jar.get(ACCESS_COOKIE)?.value;
    const refresh = jar.get(REFRESH_COOKIE)?.value;

    const target = `${joined}${req.nextUrl.search}`;
    const contentType = req.headers.get("content-type");
    // SuperAdmin аз номи мағоза: танҳо адади бутунро мегузаронем
    const shopHeader = req.headers.get("x-shop-id");
    const shopId = shopHeader && /^\d+$/.test(shopHeader) ? shopHeader : null;
    // Body-ро як бор мехонем, то ки дар retry истифода шавад
    const body = ["GET", "HEAD"].includes(req.method) ? undefined : await req.arrayBuffer();

    const forward = (token?: string) => {
      const headers = new Headers({ Accept: "application/json" });
      if (contentType) headers.set("content-type", contentType);
      if (token) headers.set("authorization", `Bearer ${token}`);
      if (shopId) headers.set("x-shop-id", shopId);
      return backendFetch(target, { method: req.method, headers, body }, 25_000);
    };

    let upstream = await forward(access);

    let renewed: Tokens | null = null;
    let sessionEnded = false;

    if (upstream.status === 401) {
      if (refresh) {
        const r = await refreshTokens(refresh);
        if (r.status === "ok") {
          renewed = r.tokens;
          upstream = await forward(renewed.access_token);
        } else if (r.status === "rejected") {
          sessionEnded = true; // refresh-token кӯҳна ё рад шуд — сессия воқеан тамом шуд
        } else {
          // Бекенд ҳангоми refresh дастрас нест — сессияро нигоҳ медорем
          throw new BackendError("network", "Сервер дастрас нест. Баъдтар дубора кӯшиш кунед.", 502, "REFRESH_UNAVAILABLE");
        }
      } else {
        sessionEnded = true;
      }
      // Агар refresh муваффақ шуда, аммо retry боз 401 дод — ин мушкили нақш/дастрасӣ аст, на сессия
    }
    // 403 — обунаи мағоза тамом шудааст. Агар SuperAdmin аз номи мағоза кор кунад, ӯро аз система набароред.
    if (upstream.status === 403 && !shopId) sessionEnded = true;

    const noBody = upstream.status === 204 || upstream.status === 205 || upstream.status === 304;
    const res = new NextResponse(noBody ? null : upstream.body, {
      status: upstream.status,
      headers: {
        "content-type": upstream.headers.get("content-type") ?? "application/json",
        "cache-control": "private, no-store", // маълумоти шахсӣ — ҳеҷ гоҳ кэш нашавад
      },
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
  } catch (err) {
    return backendErrorResponse(err);
  }
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
