import Link from "next/link";
import { TAX_RATE, formatCurrency, formatKRW, type ChartPoint } from "@/app/lib/calc";
import Sparkline from "@/app/components/Sparkline";

const CARD =
  "rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4 shadow-sm";
const LABEL = "text-sm text-neutral-500 dark:text-neutral-400";
const SUB = "text-xs text-neutral-400 dark:text-neutral-500";
const GOOD = "text-emerald-700 dark:text-emerald-400";
const BAD = "text-rose-600 dark:text-rose-400";

export default function SummaryCards({
  revenue,
  fixedCost,
  orderCost,
  tax,
  settlementBalance,
  rangeLabel,
  krwRate,
  series,
}: {
  revenue: number;
  /** Only the business-wide view passes this; other views show profit before fixed costs. */
  fixedCost?: number;
  orderCost: number;
  tax: number;
  settlementBalance: number;
  rangeLabel: string;
  krwRate: number;
  series: ChartPoint[];
}) {
  const netProfit = revenue - (fixedCost ?? 0) - orderCost - tax;
  const cards = [
    {
      label: "총 매출",
      value: revenue,
      spark: { values: series.map((p) => p.revenue), color: "var(--series-revenue)" },
    },
    {
      label: "발주 가격",
      value: orderCost,
      spark: { values: series.map((p) => p.orderCost), color: "var(--series-order)" },
    },
    {
      label: fixedCost === undefined ? "고정비 빼기 전 이익" : "순이익",
      value: netProfit,
      highlight: true,
      spark: { values: series.map((p) => p.netProfit), color: "var(--series-revenue)" },
    },
    ...(fixedCost === undefined
      ? []
      : [{ label: "고정비 →", value: fixedCost, note: "눌러서 관리 · 기간만큼 계산", href: "/costs" }]),
    { label: `세금 (${Math.round(TAX_RATE * 100)}%)`, value: tax, note: "매출 기준" },
  ];

  return (
    <div>
      <p className={`${LABEL} mb-2`}>{rangeLabel} 기준</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {cards.map((c) => {
          const body = (
            <>
              <p className={LABEL}>{c.label}</p>
              <p
                className={`mt-1 text-xl sm:text-2xl font-semibold ${
                  c.highlight ? (netProfit >= 0 ? GOOD : BAD) : ""
                }`}
              >
                {formatCurrency(c.value)}
              </p>
              <p className={SUB}>{formatKRW(c.value, krwRate)}</p>
              {c.spark ? (
                <Sparkline values={c.spark.values} color={c.spark.color} />
              ) : (
                <p className={`mt-3 ${SUB}`}>{c.note}</p>
              )}
            </>
          );
          return c.href ? (
            <Link key={c.label} href={c.href} className={`${CARD} transition hover:shadow-md`}>
              {body}
            </Link>
          ) : (
            <div key={c.label} className={c.highlight ? `${CARD} ring-2 ring-brand` : CARD}>
              {body}
            </div>
          );
        })}
        <Link
          href="/settlement"
          className="rounded-2xl border border-brand/20 bg-brand-soft dark:bg-brand/20 p-4 shadow-sm transition hover:shadow-md"
        >
          <p className="text-sm text-brand dark:text-green-300">정산 지갑 →</p>
          <p
            className={`mt-1 text-xl sm:text-2xl font-semibold ${
              settlementBalance >= 0 ? "text-brand-strong dark:text-green-200" : BAD
            }`}
          >
            {formatCurrency(settlementBalance)}
          </p>
          <p className="text-xs text-brand dark:text-green-300">
            {formatKRW(settlementBalance, krwRate)}
          </p>
          <p className="mt-3 text-xs text-brand dark:text-green-300">전체 누적 잔액</p>
        </Link>
      </div>
    </div>
  );
}
