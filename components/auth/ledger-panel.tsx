import { Brand } from "@/components/layout/brand";
import { cn } from "@/lib/utils";

// Намунаи сатрҳо (маълумоти воқеӣ нест)
const ENTRIES = [
  { label: "Фурӯши рӯзона", amount: "+3 480", tone: "in" },
  { label: "Хариди мол аз таъминкунанда", amount: "−1 900", tone: "out" },
  { label: "Раҳмонов Ҷ. — қарз", amount: "−450", tone: "debt" },
  { label: "Каримова Н. — пардохт", amount: "+300", tone: "in" },
  { label: "Иҷораи мағоза", amount: "−1 200", tone: "out" },
  { label: "Фурӯши рӯзона", amount: "+2 915", tone: "in" },
] as const;

const TONE = { in: "text-income", out: "text-expense", debt: "text-debt" } as const;

export function LedgerPanel() {
  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
      <Brand className="text-white" />

      <div className="max-w-xl">
        <h2 className="mb-8 text-3xl font-semibold leading-tight tracking-tight text-white">
          Даромад, хароҷот ва қарзҳо — дар як дафтарча.
        </h2>

        {/* Саҳифаи дафтар: сатрҳо бо баландии 40px, ҳошияи норанҷӣ */}
        <div className="ledger-lines relative rounded-xl bg-white/[0.04] pt-10 pb-10 pl-16 pr-6" aria-hidden>
          <div className="absolute inset-y-0 left-12 w-px bg-expense/60" />
          <ul>
            {ENTRIES.map((e, i) => (
              <li key={i} className="flex h-10 items-center justify-between gap-4 text-[15px]">
                <span className="truncate text-white/90">{e.label}</span>
                <span className={cn("font-medium tabular-nums", TONE[e.tone])}>{e.amount}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="text-sm text-sidebar-foreground/70">Барои мағозаҳо, дорухонаҳо ва соҳибкорони хурд.</p>
    </aside>
  );
}
