import { getShop } from "./shop-context";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Роҳҳое, ки ба мағоза тааллуқ доранд: SuperAdmin барои онҳо X-Shop-Id мефиристад
const SHOP_SCOPED = /^(debtors|debts|payments|products)(?:[/?]|$)/;

/** Ҳамаи дархостҳо тавассути /api/proxy мераванд; token дар cookie-и httpOnly аст. */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const clean = path.replace(/^\//, "");
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  const shop = typeof window !== "undefined" && SHOP_SCOPED.test(clean) ? getShop() : null;
  if (shop) headers.set("X-Shop-Id", String(shop.id));

  const res = await fetch(`/api/proxy/${clean}`, { ...init, headers });
  // Proxy ин нишонро танҳо вақте мефиристад, ки сессия воқеан тамом шудааст (refresh кор накард)
  const sessionEnded = res.headers.get("x-session-ended") === "1";

  if (res.status === 401) {
    if (sessionEnded) {
      if (typeof window !== "undefined") window.location.href = "/login?expired=1";
      throw new ApiError(401, "Муддати сессия гузашт.");
    }
    throw new ApiError(
      401,
      shop
        ? "Бекенд ҳанӯз иҷозат намедиҳад, ки SuperAdmin аз номи мағоза амал кунад (сарлавҳаи X-Shop-Id)."
        : "Дастрасӣ рад шуд.",
    );
  }

  if (res.status === 403) {
    // Мӯҳлати обунаи мағоза тамом шудааст
    const data = await res.json().catch(() => null);
    const msg = typeof data?.detail === "string" ? data.detail : "Дастрасӣ маҳдуд аст.";
    if (sessionEnded && typeof window !== "undefined") {
      window.location.href = `/login?blocked=${encodeURIComponent(msg.slice(0, 200))}`;
    }
    throw new ApiError(403, msg);
  }

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    // FastAPI: detail — сатр (HTTPException) ё массив (хатои 422-и Pydantic)
    const detail =
      typeof data?.detail === "string"
        ? data.detail
        : Array.isArray(data?.detail)
          ? "Маълумоти ворид кардашуда нодуруст аст."
          : "Хатогӣ рӯй дод. Дубора кӯшиш кунед.";
    throw new ApiError(res.status, detail);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export function fetcher<T>(path: string) {
  return api<T>(path);
}
