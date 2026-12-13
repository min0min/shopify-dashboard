export type FixedCostItemLike = {
  amount: number;
  startDate: string | null;
  endDate: string | null;
  discountAmount: number | null;
  discountUntil: string | null;
};
export type CommonCostLike = {
  amount: number;
  quantity: number;
  startDate: string;
  endDate: string | null;
  overrides: { month: string; amount: number }[];
};
export type RevenueEntryLike = { date: string; amount: number; orderCost: number };
export type ShopLike = {
  createdAt: Date;
  activeFrom: string | null;
  fixedCostItems: FixedCostItemLike[];
  revenueEntries: RevenueEntryLike[];
};

/** 매출에 부과되는 세율 */
export const TAX_RATE = 0.12;

// The deployed server runs on UTC, so calendar dates are always worked out in Korean time.
const KOREAN_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** YYYY-MM-DD of the given moment in Korea. */
export function koreanDate(moment: Date): string {
  return KOREAN_DATE.format(moment);
}

export function currentDate(): string {
  return koreanDate(new Date());
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function shopRevenueForDate(shop: ShopLike, date: string): number {
  return shop.revenueEntries
    .filter((entry) => entry.date === date)
    .reduce((sum, entry) => sum + entry.amount, 0);
}

/** Truncates (never rounds) to 2 decimal places, e.g. 65.45555 -> 65.45 */
export function truncateToCents(amount: number): number {
  const sign = amount < 0 ? -1 : 1;
  // the tiny allowance keeps day-by-day sums such as 39.999999999 from dropping a cent
  return (sign * Math.floor(Math.abs(amount) * 100 + 1e-6)) / 100;
}

export function formatCurrency(amount: number): string {
  const truncated = truncateToCents(amount);
  return truncated.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Converts a USD amount to KRW using the given rate, truncated to a whole won. */
export function formatKRW(amountUsd: number, rate: number): string {
  const won = Math.floor(truncateToCents(amountUsd) * rate);
  return `${won < 0 ? "-" : ""}₩${Math.abs(won).toLocaleString("ko-KR")}`;
}

// ---------------------------------------------------------------------------
// Date ranges
// ---------------------------------------------------------------------------

export type DateRange = { from: string; to: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function inRange(date: string, from: string, to: string): boolean {
  return date >= from && date <= to;
}

export function parseDate(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function offsetDate(date: string, days: number): string {
  const d = parseDate(date);
  d.setDate(d.getDate() + days);
  return formatDate(d);
}

function rangeDayCount(from: string, to: string): number {
  const diff = parseDate(to).getTime() - parseDate(from).getTime();
  return Math.round(diff / 86400000) + 1;
}

function eachDateInRange(from: string, to: string): string[] {
  const dates: string[] = [];
  const end = parseDate(to);
  const cursor = parseDate(from);
  while (cursor <= end) {
    dates.push(formatDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return dates;
}

function monthsInRange(from: string, to: string): string[] {
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm] = to.split("-").map(Number);
  const months: string[] = [];
  let y = fy;
  let m = fm;
  while (y < ty || (y === ty && m <= tm)) {
    months.push(`${y}-${String(m).padStart(2, "0")}`);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return months;
}

export function defaultRange(): DateRange {
  const today = currentDate();
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

export function parseRangeParams(from?: string, to?: string): DateRange {
  if (from && to && DATE_RE.test(from) && DATE_RE.test(to) && from <= to) {
    return { from, to };
  }
  return defaultRange();
}

function formatDot(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}.${m}.${d}`;
}

export function formatCreatedDate(date: Date): string {
  return formatDot(formatDate(date));
}

export function formatRangeLabel({ from, to }: DateRange): string {
  if (from === to) return formatDot(from);
  const [fy, fm] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  if (fy === ty && fm === tm) return `${fy}.${fm}.${Number(from.split("-")[2])} - ${td}`;
  return `${formatDot(from)} - ${formatDot(to)}`;
}

export type PresetRange = { key: string; label: string; range: DateRange };

/** Shopify-style quick preset ranges, anchored on today. */
export function presetRanges(): PresetRange[] {
  const today = currentDate();
  const [ty, tm] = today.split("-").map(Number);

  const monthStart = `${ty}-${String(tm).padStart(2, "0")}-01`;
  const prevMonthDate = new Date(ty, tm - 2, 1);
  const prevY = prevMonthDate.getFullYear();
  const prevM = prevMonthDate.getMonth() + 1;
  const prevMonthStart = `${prevY}-${String(prevM).padStart(2, "0")}-01`;
  const prevMonthEnd = `${prevY}-${String(prevM).padStart(2, "0")}-${String(
    daysInMonth(prevY, prevM)
  ).padStart(2, "0")}`;

  const quarterStartMonth = Math.floor((tm - 1) / 3) * 3 + 1;
  const quarterStart = `${ty}-${String(quarterStartMonth).padStart(2, "0")}-01`;

  const yearStart = `${ty}-01-01`;
  const lastYear = ty - 1;

  return [
    { key: "today", label: "오늘", range: { from: today, to: today } },
    { key: "yesterday", label: "어제", range: { from: offsetDate(today, -1), to: offsetDate(today, -1) } },
    { key: "last7", label: "지난 7일", range: { from: offsetDate(today, -6), to: today } },
    { key: "last30", label: "지난 30일", range: { from: offsetDate(today, -29), to: today } },
    { key: "thisMonth", label: "이번 달", range: { from: monthStart, to: today } },
    { key: "lastMonth", label: "지난 달", range: { from: prevMonthStart, to: prevMonthEnd } },
    { key: "thisQuarter", label: "이번 분기", range: { from: quarterStart, to: today } },
    { key: "thisYear", label: "올해", range: { from: yearStart, to: today } },
    { key: "lastYear", label: "작년", range: { from: `${lastYear}-01-01`, to: `${lastYear}-12-31` } },
  ];
}

// ---------------------------------------------------------------------------
// Per-shop / totals for a date range
// ---------------------------------------------------------------------------

export function shopRevenueForRange(shop: ShopLike, from: string, to: string): number {
  return shop.revenueEntries
    .filter((entry) => inRange(entry.date, from, to))
    .reduce((sum, entry) => sum + entry.amount, 0);
}

export function shopOrderCostForRange(shop: ShopLike, from: string, to: string): number {
  return shop.revenueEntries
    .filter((entry) => inRange(entry.date, from, to))
    .reduce((sum, entry) => sum + entry.orderCost, 0);
}

export function shopTaxForRange(shop: ShopLike, from: string, to: string): number {
  return shopRevenueForRange(shop, from, to) * TAX_RATE;
}

/** The date fixed costs start applying from: the user-set override, or the shop's creation date. */
export function shopActiveFromDate(shop: ShopLike): string {
  return shop.activeFrom ?? koreanDate(shop.createdAt);
}

/** Monthly price of a shop subscription on a given day, honouring a temporary discount. */
export function shopItemPriceOn(item: FixedCostItemLike, date: string): number {
  return item.discountAmount !== null && item.discountUntil !== null && date <= item.discountUntil
    ? item.discountAmount
    : item.amount;
}

/** Total of a common cost for one month: the billed amount if entered, else price x quantity. */
export function commonCostForMonth(cost: CommonCostLike, month: string): number {
  return cost.overrides.find((o) => o.month === month)?.amount ?? cost.amount * cost.quantity;
}

/** Adds up a monthly price day by day over the range. */
export function prorate(from: string, to: string, monthlyOn: (date: string) => number): number {
  if (from > to) return 0;
  return eachDateInRange(from, to).reduce((sum, date) => {
    const [y, m] = date.split("-").map(Number);
    return sum + monthlyOn(date) / daysInMonth(y, m);
  }, 0);
}

/**
 * Shop subscription cost in the range. Nothing is charged before the shop's active date,
 * or outside an item's own start and end dates.
 */
export function shopFixedCostForRange(shop: ShopLike, from: string, to: string): number {
  const activeFrom = shopActiveFromDate(shop);
  return shop.fixedCostItems.reduce((total, item) => {
    let start = from > activeFrom ? from : activeFrom;
    if (item.startDate && item.startDate > start) start = item.startDate;
    const end = item.endDate && item.endDate < to ? item.endDate : to;
    return total + prorate(start, end, (date) => shopItemPriceOn(item, date));
  }, 0);
}

export function commonCostForRange(costs: CommonCostLike[], from: string, to: string): number {
  return costs.reduce((total, cost) => {
    const start = cost.startDate > from ? cost.startDate : from;
    const end = cost.endDate && cost.endDate < to ? cost.endDate : to;
    return total + prorate(start, end, (date) => commonCostForMonth(cost, date.slice(0, 7)));
  }, 0);
}

export function sumTotalsForRange(shops: ShopLike[], from: string, to: string) {
  return shops.reduce(
    (acc, shop) => {
      acc.revenue += shopRevenueForRange(shop, from, to);
      acc.fixedCost += shopFixedCostForRange(shop, from, to);
      acc.orderCost += shopOrderCostForRange(shop, from, to);
      acc.tax += shopTaxForRange(shop, from, to);
      return acc;
    },
    { revenue: 0, fixedCost: 0, orderCost: 0, tax: 0 }
  );
}

// ---------------------------------------------------------------------------
// Trend chart series
// ---------------------------------------------------------------------------

export type ChartPoint = {
  key: string;
  label: string;
  revenue: number;
  orderCost: number;
  netProfit: number;
};

function dailyLabel(date: string): string {
  const [, m, d] = date.split("-");
  return `${Number(m)}/${Number(d)}`;
}

function monthLabel(month: string): string {
  const [, m] = month.split("-");
  return `${Number(m)}월`;
}

/**
 * Daily points for ranges of a month or less, monthly points for longer ranges.
 * Pass the business-wide costs for the home view, where net profit subtracts all fixed
 * costs. Without them (account and shop views) the profit is before fixed costs.
 */
export function chartSeriesForRange(
  shops: ShopLike[],
  from: string,
  to: string,
  businessCosts?: (from: string, to: string) => number
): { granularity: "day" | "month"; points: ChartPoint[] } {
  const point = (key: string, label: string, start: string, end: string): ChartPoint => {
    const totals = sumTotalsForRange(shops, start, end);
    return {
      key,
      label,
      revenue: totals.revenue,
      orderCost: totals.orderCost,
      netProfit:
        totals.revenue -
        totals.orderCost -
        totals.tax -
        (businessCosts ? totals.fixedCost + businessCosts(start, end) : 0),
    };
  };

  if (rangeDayCount(from, to) <= 31) {
    const points = eachDateInRange(from, to).map((date) => point(date, dailyLabel(date), date, date));
    return { granularity: "day", points };
  }

  // Each month is clipped to the selected range so the bars add up to the totals.
  const points = monthsInRange(from, to).map((month) => {
    const [y, m] = month.split("-").map(Number);
    const first = `${month}-01`;
    const last = `${month}-${String(daysInMonth(y, m)).padStart(2, "0")}`;
    return point(month, monthLabel(month), first > from ? first : from, last < to ? last : to);
  });
  return { granularity: "month", points };
}
