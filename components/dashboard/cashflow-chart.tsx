import { formatMoney, weekdayShort } from "@/lib/format";
import type { CashflowPoint } from "@/lib/types";

/** Диаграммаи сабук бе китобхона: ду сутун барои ҳар рӯз. */
export function CashflowChart({ data }: { data: CashflowPoint[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expense]));
  const summary = data
    .map((d) => `${weekdayShort(d.date)}: даромад ${formatMoney(d.income)}, хароҷот ${formatMoney(d.expense)}`)
    .join("; ");

  return (
    <div>
      <div className="mb-4 flex gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-2"><i className="size-2.5 rounded-sm bg-income" />Даромад</span>
        <span className="flex items-center gap-2"><i className="size-2.5 rounded-sm bg-expense" />Хароҷот</span>
      </div>

      <div role="img" aria-label={summary} className="flex h-52 items-end gap-2 border-b sm:gap-4">
        {data.map((d) => (
          <div key={d.date} className="flex h-full flex-1 items-end justify-center gap-1">
            <div
              className="w-full max-w-5 rounded-t-sm bg-income"
              style={{ height: `${Math.max(2, (d.income / max) * 100)}%` }}
              title={`Даромад: ${formatMoney(d.income)}`}
            />
            <div
              className="w-full max-w-5 rounded-t-sm bg-expense"
              style={{ height: `${Math.max(2, (d.expense / max) * 100)}%` }}
              title={`Хароҷот: ${formatMoney(d.expense)}`}
            />
          </div>
        ))}
      </div>

      <div className="mt-2 flex gap-2 text-xs text-muted-foreground sm:gap-4" aria-hidden>
        {data.map((d) => (
          <span key={d.date} className="flex-1 text-center">{weekdayShort(d.date)}</span>
        ))}
      </div>
    </div>
  );
}
