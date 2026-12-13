import { formatCurrency } from "@/app/lib/calc";

export default function CostDonut({
  revenue,
  fixedCost,
  orderCost,
  tax,
}: {
  revenue: number;
  fixedCost?: number;
  orderCost: number;
  tax: number;
}) {
  const costs = (fixedCost ?? 0) + orderCost + tax;
  const netProfit = revenue - costs;
  const total = netProfit >= 0 ? revenue : costs;
  const slices = [
    { label: "발주", value: orderCost, color: "var(--series-order)" },
    ...(fixedCost === undefined
      ? []
      : [{ label: "고정비", value: fixedCost, color: "var(--series-fixed)" }]),
    { label: "세금", value: tax, color: "var(--series-tax)" },
    { label: fixedCost === undefined ? "남은 금액" : "순이익", value: Math.max(netProfit, 0), color: "var(--series-revenue)" },
  ].map((s) => ({ ...s, percent: total > 0 ? (s.value / total) * 100 : 0 }));

  return (
    <div className="h-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-sm">
      <h2 className="text-base font-semibold">{netProfit >= 0 ? "매출이 나간 곳" : "비용 구성"}</h2>
      {total <= 0 ? (
        <p className="mt-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
          이 기간에는 계산할 금액이 없습니다.
        </p>
      ) : (
        <>
          <svg viewBox="0 0 42 42" className="mx-auto mt-3 h-32 w-32" aria-hidden>
            <g fill="none" strokeWidth="6" transform="rotate(-90 21 21)">
              {slices.map((s, i) => {
                if (s.percent <= 0) return null;
                const offset = slices.slice(0, i).reduce((sum, p) => sum + p.percent, 0);
                const length = Math.max(s.percent - 0.8, 0.2);
                return (
                  <circle
                    key={s.label}
                    cx="21"
                    cy="21"
                    r="15.915"
                    style={{ stroke: s.color }}
                    strokeDasharray={`${length} ${100 - length}`}
                    strokeDashoffset={-offset}
                  />
                );
              })}
            </g>
          </svg>
          <ul className="mt-3 space-y-1.5 text-sm">
            {slices.map((s) => (
              <li key={s.label} className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
                <span className="text-neutral-600 dark:text-neutral-400">{s.label}</span>
                <span className="ml-auto">{formatCurrency(s.value)}</span>
                <span className="w-10 text-right text-xs text-neutral-400 dark:text-neutral-500">
                  {Math.round(s.percent)}%
                </span>
              </li>
            ))}
          </ul>
          {netProfit < 0 && (
            <p className="mt-3 text-sm text-rose-600 dark:text-rose-400">
              비용이 매출보다 {formatCurrency(-netProfit)} 많아요.
            </p>
          )}
        </>
      )}
    </div>
  );
}
