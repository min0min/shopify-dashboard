import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import { getUsdToKrwRate } from "@/app/lib/exchangeRate";
import {
  chartSeriesForRange,
  formatRangeLabel,
  parseRangeParams,
  shopActiveFromDate,
  shopFixedCostForRange,
  shopOrderCostForRange,
  shopRevenueForRange,
  shopTaxForRange,
} from "@/app/lib/calc";
import { settlementBalance } from "@/app/lib/settlement";
import SummaryCards from "@/app/components/SummaryCards";
import FixedCostManager from "@/app/components/FixedCostManager";
import RevenueManager from "@/app/components/RevenueManager";
import RevenueChart from "@/app/components/RevenueChart";
import CostDonut from "@/app/components/CostDonut";
import InlineEditableName from "@/app/components/InlineEditableName";
import InlineEditableDate from "@/app/components/InlineEditableDate";

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { id } = await params;
  const { from, to } = await searchParams;

  const [shop, krwRate, settlementEntries] = await Promise.all([
    prisma.shop.findUnique({
      where: { id },
      include: {
        googleAccount: true,
        fixedCostItems: { orderBy: { createdAt: "asc" } },
        revenueEntries: { orderBy: { date: "desc" } },
      },
    }),
    getUsdToKrwRate(),
    prisma.settlementEntry.findMany(),
  ]);

  if (!shop) notFound();

  const range = parseRangeParams(from, to);
  const revenue = shopRevenueForRange(shop, range.from, range.to);
  const fixedCost = shopFixedCostForRange(shop, range.from, range.to);
  const orderCost = shopOrderCostForRange(shop, range.from, range.to);
  const tax = shopTaxForRange(shop, range.from, range.to);
  const chartSeries = chartSeriesForRange([shop], range.from, range.to).points;
  const settlement = settlementBalance(settlementEntries);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6">
      <div className="text-sm text-neutral-500 dark:text-neutral-400">
        <Link href="/" className="hover:text-neutral-800 dark:hover:text-neutral-200">
          전체 계정
        </Link>{" "}
        /{" "}
        <Link
          href={`/accounts/${shop.googleAccountId}`}
          className="hover:text-neutral-800 dark:hover:text-neutral-200"
        >
          {shop.googleAccount.name}
        </Link>
      </div>

      <div className="mt-3">
        <p className="text-xs uppercase tracking-wide text-neutral-400 dark:text-neutral-500">샵</p>
        <InlineEditableName
          url={`/api/shops/${shop.id}`}
          name={shop.name}
          as="h1"
          className="text-2xl font-bold text-neutral-900 dark:text-neutral-100"
        />
        <div className="mt-1">
          <InlineEditableDate url={`/api/shops/${shop.id}`} value={shopActiveFromDate(shop)} />
        </div>
      </div>

      <div className="mt-4">
        <SummaryCards
          series={chartSeries}
          revenue={revenue}
          fixedCost={fixedCost}
          orderCost={orderCost}
          tax={tax}
          settlementBalance={settlement}
          rangeLabel={formatRangeLabel(range)}
          krwRate={krwRate}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <RevenueChart title={`${shop.name} 매출과 발주`} data={chartSeries} />
        </div>
        <CostDonut revenue={revenue} fixedCost={fixedCost} orderCost={orderCost} tax={tax} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6">
        <FixedCostManager shopId={shop.id} items={shop.fixedCostItems} />
        <RevenueManager shopId={shop.id} entries={shop.revenueEntries} />
      </div>
    </main>
  );
}
