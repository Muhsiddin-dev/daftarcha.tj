"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { clearShop } from "@/lib/shop-context";

function safeNext(value: string | null) {
  // Танҳо роҳҳои дохилӣ; "//evil.com"-ро рад мекунем
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const expired = params.get("expired") === "1";
  const blocked = params.get("blocked");

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ username?: string; password?: string }>({});

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const errs: typeof fieldErrors = {};
    if (!username.trim()) errs.username = "Рақами телефон ё email-ро ворид кунед.";
    if (!password) errs.password = "Паролро ворид кунед.";
    setFieldErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.detail ?? "Ворид шудан муяссар нашуд.");
        return;
      }
      clearShop(); // мағозаи интихобшудаи сессияи пештара
      router.replace(safeNext(params.get("next")));
      router.refresh();
    } catch {
      setError("Алоқа бо сервер вуҷуд надорад. Интернетро санҷед.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      {blocked && !error && (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {blocked}
        </p>
      )}

      {expired && !error && (
        <p role="status" className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          Муддати сессия гузашт. Дубора ворид шавед.
        </p>
      )}

      <div className="space-y-2">
        <Label htmlFor="username">Телефон ё email</Label>
        <Input
          id="username"
          autoComplete="username"
          placeholder="Рақами телефон ё email"
          autoFocus
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          aria-invalid={!!fieldErrors.username}
          aria-describedby={fieldErrors.username ? "username-error" : undefined}
          className="h-11"
        />
        {fieldErrors.username && (
          <p id="username-error" className="text-sm text-destructive">{fieldErrors.username}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Парол</Label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!fieldErrors.password}
            aria-describedby={fieldErrors.password ? "password-error" : undefined}
            className="h-11 pr-11"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Пинҳон кардани парол" : "Нишон додани парол"}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        {fieldErrors.password && (
          <p id="password-error" className="text-sm text-destructive">{fieldErrors.password}</p>
        )}
      </div>

      <div aria-live="polite">
        {error && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
        )}
      </div>

      <Button type="submit" disabled={loading} className="h-11 w-full text-base">
        {loading && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {loading ? "Воридшавӣ…" : "Ворид шудан"}
      </Button>
    </form>
  );
}
