export const ACCESS_COOKIE = "dc_access";
export const REFRESH_COOKIE = "dc_refresh";

// Ба муддати эътибори token-ҳои бекенд мувофиқ кунед.
export const ACCESS_MAX_AGE = 60 * 60 * 24; // 24 соат (ACCESS_TOKEN_EXPIRE_MINUTES)
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 30; // 30 рӯз (REFRESH_TOKEN_EXPIRE_DAYS)

export function cookieOptions(maxAge: number) {
  return {
    httpOnly: true, // JS-и браузер token-ро намебинад (ҳимоя аз XSS)
    secure: process.env.NODE_ENV === "production", // Vercel: ҳамеша HTTPS
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

/**
 * @deprecated Барои мувофиқат бо файлҳои кӯҳна. Коди нав аз `lib/backend.ts` (backendFetch) истифода барад:
 * он муҳитро месанҷад ва дар production бе BACKEND_URL ба localhost намеравад.
 */
export const BACKEND_URL = (process.env.BACKEND_URL ?? "http://localhost:8000").replace(/\/+$/, "");
