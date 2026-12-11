import { Suspense } from "react";
import type { Metadata } from "next";
import { LedgerPanel } from "@/components/auth/ledger-panel";
import { LoginForm } from "@/components/auth/login-form";
import { Brand } from "@/components/layout/brand";

export const metadata: Metadata = { title: "Ворид шудан" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <LedgerPanel />

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <Brand className="mb-10 lg:hidden" />
          <h1 className="text-2xl font-semibold tracking-tight">Ба Daftarcha ворид шавед</h1>
          <p className="mt-2 mb-8 text-muted-foreground">
            Ҳисоби мағоза ё дорухонаи худро идора кунед.
          </p>
          {/* useSearchParams дар LoginForm Suspense-ро талаб мекунад */}
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
