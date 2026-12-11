import { clearShop } from "./shop-context";

export async function logout() {
  clearShop();
  await fetch("/api/auth/logout", { method: "POST" });
  window.location.href = "/login";
}
