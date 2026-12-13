import { prisma } from "@/app/lib/prisma";
import { getUsdToKrwRate } from "@/app/lib/exchangeRate";
import {
  chartSeriesForRange,
  formatRangeLabel,
  parseRangeParams,
  sumTotalsForRange,
} from "@/app/lib/calc";
import { settlementBalance } from "@/app/lib/settlement";
import { loadBusinessCosts } from "@/app/lib/businessCosts";
import SummaryCards from "@/app/components/SummaryCards";
import AccountCard from "@/app/components/AccountCard";
import AddAccountForm from "@/app/components/AddAccountForm";
import RevenueChart from "@/app/components/RevenueChart";
import CostDonut from "@/app/components/CostDonut";
import ShopRanking from "@/app/components/ShopRanking";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { from, to } = await searchParams;

  const [accounts, krwRate, settlementEntries, business] = await Promise.all([
    prisma.googleAccount.findMany({
      orderBy: { order: "asc" },
      include: {
        shops: {
          orderBy: { order: "asc" },
          include: { fixedCostItems: true, revenueEntries: true },
        },
      },
    }),
    getUsdToKrwRate(),
    prisma.settlementEntry.findMany(),
    loadBusinessCosts(),
  ]);

  const allShops = accounts.flatMap((a) => a.shops);
  const range = parseRangeParams(from, to);
  const totals = sumTotalsForRange(allShops, range.from, range.to);
  const chartSeries = chartSeriesForRange(allShops, range.from, range.to, (start, end) =>
    business.costForRange(allShops, start, end)
  ).points;
  // Shop subscriptions, common costs and service costs: only this view subtracts fixed costs.
  const fixedCost = totals.fixedCost + business.costForRange(allShops, range.from, range.to);
  const settlement = settlementBalance(settlementEntries);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
          매출 현황
        </h1>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          모든 샵을 합친 매출, 비용, 순이익이에요.
        </p>
      </div>

      <div className="mt-4">
        <SummaryCards
          series={chartSeries}
          revenue={totals.revenue}
          fixedCost={fixedCost}
          orderCost={totals.orderCost}
          tax={totals.tax}
          settlementBalance={settlement}
          rangeLabel={formatRangeLabel(range)}
          krwRate={krwRate}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <RevenueChart title="매출과 발주" data={chartSeries} />
        </div>
        <CostDonut revenue={totals.revenue} fixedCost={fixedCost} orderCost={totals.orderCost} tax={totals.tax} />
      </div>

      <div className="mt-4">
        <ShopRanking
          shops={allShops.map((shop) => ({
            id: shop.id,
            name: shop.name,
            revenue: sumTotalsForRange([shop], range.from, range.to).revenue,
          }))}
        />
      </div>

      <div className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            구글 계정
          </h2>
        </div>
        <div className="mb-4">
          <AddAccountForm />
        </div>
        {accounts.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 p-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
            아직 등록된 구글 계정이 없습니다. 위에서 추가해보세요.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.map((account) => {
              const accTotals = sumTotalsForRange(account.shops, range.from, range.to);
              return (
                <AccountCard
                  key={account.id}
                  id={account.id}
                  name={account.name}
                  shopCount={account.shops.length}
                  revenue={accTotals.revenue}
                  orderCost={accTotals.orderCost}
                />
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
