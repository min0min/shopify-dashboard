import { prorate, shopActiveFromDate, type ShopLike } from "@/app/lib/calc";

/** Monthly fee of the one "first" shop, in USD. */
export const GSK_FIRST_FEE = 150;
/** Share of its own sales that every additional shop pays. */
export const GSK_RATE = 0.05;

export type GskRole = "FIRST" | "ADDITIONAL" | "NONE";
export type GskAssignmentLike = { shopId: string; role: string; fromMonth: string };
export type GskShopLike = ShopLike & { id: string };

/** The role a shop has in a month: its latest assignment that started by then. */
export function gskRole(assignments: GskAssignmentLike[], shopId: string, month: string): GskRole {
  let latest: GskAssignmentLike | undefined;
  for (const a of assignments) {
    if (a.shopId !== shopId || a.fromMonth > month) continue;
    if (!latest || a.fromMonth > latest.fromMonth) latest = a;
  }
  return (latest?.role as GskRole | undefined) ?? "NONE";
}

export function gskCostForShop(
  shop: GskShopLike,
  assignments: GskAssignmentLike[],
  prepaidUntil: string | null,
  from: string,
  to: string
): number {
  const roleOn = (date: string) => gskRole(assignments, shop.id, date.slice(0, 7));

  const percentage = shop.revenueEntries
    .filter((e) => e.date >= from && e.date <= to && roleOn(e.date) === "ADDITIONAL")
    .reduce((sum, e) => sum + e.amount * GSK_RATE, 0);

  const activeFrom = shopActiveFromDate(shop);
  const flat = prorate(from > activeFrom ? from : activeFrom, to, (date) =>
    roleOn(date) === "FIRST" && !(prepaidUntil && date <= prepaidUntil) ? GSK_FIRST_FEE : 0
  );

  return percentage + flat;
}
