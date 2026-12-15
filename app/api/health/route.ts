import { NextResponse, connection } from "next/server";
import { BackendError, backendFetch } from "@/lib/backend";

export const maxDuration = 15;

/**
 * Санҷиши зуд: оё BACKEND_URL танзим шудааст ва оё бекенд аз Vercel дастрас аст?
 * Суроғаи бекенд нишон дода намешавад. Кушоед: https://<домен>/api/health
 * (бекенд бояд ҷавоби ягон HTTP баргардонад; `auth/me` бе токен 401 медиҳад — ин муқаррарӣ аст).
 */
export async function GET() {
  await connection(); // ҳамеша динамикӣ (на дар вақти build)

  const configured = !!process.env.BACKEND_URL?.trim();
  const headers = { "Cache-Control": "no-store" };

  try {
    const res = await backendFetch("auth/me", { method: "GET", headers: { Accept: "application/json" } }, 8_000);
    await res.body?.cancel();
    return NextResponse.json({ ok: true, configured, reachable: true, backendStatus: res.status }, { headers });
  } catch (err) {
    const code = err instanceof BackendError ? (err.code ?? err.kind) : "UNKNOWN";
    return NextResponse.json({ ok: false, configured, reachable: false, code }, { status: 503, headers });
  }
}
