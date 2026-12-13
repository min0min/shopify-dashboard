import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import {
  commonCostForRange,
  currentDate,
  daysInMonth,
  formatCurrency,
  presetRanges,
  sumTotalsForRange,
} from "@/app/lib/calc";
import { settlementBalance } from "@/app/lib/settlement";

export const dynamic = "force-dynamic";

/** Fixed question-and-answer set for the dashboard helper. No outside AI service is involved. */
export async function GET() {
  const [shops, settlementEntries, commonCosts] = await Promise.all([
    prisma.shop.findMany({ include: { fixedCostItems: true, revenueEntries: true } }),
    prisma.settlementEntry.findMany(),
    prisma.commonCost.findMany({ include: { overrides: true } }),
  ]);

  const today = currentDate();
  const thisMonth = presetRanges().find((p) => p.key === "thisMonth")!.range;

  // Compare with the same number of days last month, not the whole month.
  const [year, month, day] = today.split("-").map(Number);
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prefix = `${prevYear}-${String(prevMonth).padStart(2, "0")}`;
  const prevTo = `${prefix}-${String(Math.min(day, daysInMonth(prevYear, prevMonth))).padStart(2, "0")}`;

  const totalsFor = (from: string, to: string) => {
    const t = sumTotalsForRange(shops, from, to);
    const fixedCost = t.fixedCost + commonCostForRange(commonCosts, from, to);
    return { ...t, fixedCost, netProfit: t.revenue - fixedCost - t.orderCost - t.tax };
  };
  const now = totalsFor(thisMonth.from, thisMonth.to);
  const before = totalsFor(`${prefix}-01`, prevTo);
  const todayTotals = totalsFor(today, today);

  const change = (label: string, current: number, previous: number) => {
    const diff = current - previous;
    const direction = diff > 0 ? "늘었어요" : diff < 0 ? "줄었어요" : "같아요";
    const amount = diff === 0 ? "" : `${formatCurrency(Math.abs(diff))} `;
    return `${label}: ${formatCurrency(previous)} → ${formatCurrency(current)} (${amount}${direction})`;
  };

  const ranked = shops
    .map((shop) => ({ name: shop.name, revenue: sumTotalsForRange([shop], thisMonth.from, thisMonth.to).revenue }))
    .filter((shop) => shop.revenue > 0)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 3);

  return NextResponse.json([
    {
      question: "오늘 매출은?",
      answer: `오늘(${today}) 매출은 ${formatCurrency(todayTotals.revenue)}, 발주 가격은 ${formatCurrency(todayTotals.orderCost)}예요.`,
    },
    {
      question: "이번 달 순이익은?",
      answer: `${thisMonth.from}부터 오늘까지 순이익은 ${formatCurrency(now.netProfit)}예요.\n매출 ${formatCurrency(now.revenue)}에서 발주, 고정비, 세금을 뺀 금액이에요.`,
    },
    {
      question: "지난달보다 어때?",
      answer: `지난달 같은 기간(1일~${Number(prevTo.slice(8))}일)과 비교했어요.\n${change("매출", now.revenue, before.revenue)}\n${change("순이익", now.netProfit, before.netProfit)}`,
    },
    {
      question: "잘 팔리는 샵은?",
      answer: ranked.length
        ? `이번 달 매출 순위예요.\n${ranked.map((s, i) => `${i + 1}. ${s.name} ${formatCurrency(s.revenue)}`).join("\n")}`
        : "이번 달에는 아직 매출 기록이 없어요.",
    },
    {
      question: "이번 달 비용은?",
      answer: `발주 ${formatCurrency(now.orderCost)}\n고정비 ${formatCurrency(now.fixedCost)}\n세금 ${formatCurrency(now.tax)}\n합계 ${formatCurrency(now.orderCost + now.fixedCost + now.tax)}`,
    },
    {
      question: "정산 지갑 잔액은?",
      answer: `지금까지 입금과 출금을 합친 잔액은 ${formatCurrency(settlementBalance(settlementEntries))}예요.`,
    },
  ]);
}
