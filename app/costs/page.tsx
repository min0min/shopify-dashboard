import Link from "next/link";
import { prisma } from "@/app/lib/prisma";
import { getUsdToKrwRate } from "@/app/lib/exchangeRate";
import {
  commonCostForRange,
  currentDate,
  daysInMonth,
  formatCurrency,
  formatKRW,
  shopActiveFromDate,
  shopFixedCostForRange,
} from "@/app/lib/calc";
import { isMonth } from "@/app/lib/costInput";
import { AddCommonCost, CommonCostRow, ShopSubscriptionRow } from "@/app/components/CostForms";

export default async function CostsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month: requested } = await searchParams;
  const month = isMonth(requested) ? requested : currentDate().slice(0, 7);
  const [year, m] = month.split("-").map(Number);
  const from = `${month}-01`;
  const to = `${month}-${String(daysInMonth(year, m)).padStart(2, "0")}`;
  const shift = (delta: number) => {
    const total = year * 12 + (m - 1) + delta;
    return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
  };

  const [commonCosts, shops, krwRate] = await Promise.all([
    prisma.commonCost.findMany({
      orderBy: { createdAt: "asc" },
      include: { overrides: { orderBy: { month: "desc" } } },
    }),
    prisma.shop.findMany({
      orderBy: [{ googleAccount: { order: "asc" } }, { order: "asc" }],
      include: { googleAccount: true, fixedCostItems: { orderBy: { createdAt: "asc" } } },
    }),
    getUsdToKrwRate(),
  ]);

  const shopRows = shops.map((shop) => ({ ...shop, revenueEntries: [] }));
  const commonTotal = commonCostForRange(commonCosts, from, to);
  const shopTotal = shopRows.reduce((sum, shop) => sum + shopFixedCostForRange(shop, from, to), 0);
  const card =
    "rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-sm";
  const muted = "text-sm text-neutral-500 dark:text-neutral-400";

  const isService = (id: string) => id.startsWith("service_");
  const row = (cost: (typeof commonCosts)[number]) => (
    <CommonCostRow
      key={`${cost.id}-${cost.amount}-${cost.quantity}-${cost.startDate}-${cost.endDate}`}
      cost={cost}
      month={month}
      monthTotal={commonCostForRange([cost], from, to)}
      krwRate={krwRate}
    />
  );

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-4 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">고정비</h1>
          <p className={`mt-1 ${muted}`}>금액은 달러로 입력해요. 원화는 현재 환율로 보여드려요.</p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link href={`/costs?month=${shift(-1)}`} aria-label="이전 달" className="px-2 py-1">
            ◀
          </Link>
          <span className="font-semibold">
            {year}년 {m}월
          </span>
          <Link href={`/costs?month=${shift(1)}`} aria-label="다음 달" className="px-2 py-1">
            ▶
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-brand/20 bg-brand-soft p-5 dark:bg-brand/20">
        <p className="text-sm text-brand dark:text-green-300">{m}월 고정비 (한 달 전체)</p>
        <p className="mt-1 text-3xl font-semibold text-brand-strong dark:text-green-200">
          {formatCurrency(commonTotal + shopTotal)}
        </p>
        <p className="text-sm text-brand dark:text-green-300">{formatKRW(commonTotal + shopTotal, krwRate)}</p>
        <p className="mt-2 text-sm text-brand dark:text-green-300">
          공통·서비스 비용 {formatCurrency(commonTotal)} + 샵 구독료 {formatCurrency(shopTotal)}
        </p>
      </div>

      <section className={card}>
        <h2 className="text-lg font-semibold">공통 비용</h2>
        <p className={muted}>구독을 끝낼 때는 삭제하지 말고 해지일을 넣어야 지난 기록이 남아요.</p>
        <ul className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
          {commonCosts.filter((cost) => !isService(cost.id)).map(row)}
        </ul>
        <AddCommonCost defaultStart={currentDate()} />
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">서비스 비용 (GSK, 회계사)</h2>
        <p className={muted}>
          확정된 청구서 금액을 넣었어요. 금액이 달라진 달은 수정에서 그 달 청구액을 입력하세요. 세금 12%는 매출에서
          따로 계산돼요.
        </p>
        <ul className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
          {commonCosts.filter((cost) => isService(cost.id)).map(row)}
        </ul>
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">샵 구독료</h2>
        <p className={muted}>샵을 추가하면 월 $39로 자동 등록돼요. 시작일을 비워두면 샵 생성일부터 계산해요.</p>
        <ul className="mt-3 divide-y divide-neutral-100 dark:divide-neutral-800">
          {shopRows.map((shop) => (
            <ShopSubscriptionRow
              key={shop.id}
              shopId={shop.id}
              shopName={`${shop.googleAccount.name} · ${shop.name}`}
              activeFrom={shopActiveFromDate(shop)}
              items={shop.fixedCostItems}
              monthTotal={shopFixedCostForRange(shop, from, to)}
              krwRate={krwRate}
            />
          ))}
        </ul>
      </section>
    </main>
  );
}
