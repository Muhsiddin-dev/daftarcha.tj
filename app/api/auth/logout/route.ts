import { NextResponse } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/session";

export async function POST() {
  const out = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  out.cookies.delete(ACCESS_COOKIE);
  out.cookies.delete(REFRESH_COOKIE);
  return out;
}
