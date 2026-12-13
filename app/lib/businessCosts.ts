import { prisma } from "@/app/lib/prisma";
import { commonCostForRange } from "@/app/lib/calc";
import { gskCostForShop, type GskShopLike } from "@/app/lib/gsk";

// Fixed GSK amounts that the per-shop calculation replaced. The rows stay in the database.
const RETIRED = ["service_gsk_first", "service_gsk_more"];

/** Everything charged to the business as a whole (shop subscriptions are counted per shop). */
export async function loadBusinessCosts() {
  const [commonCosts, assignments, setting] = await Promise.all([
    prisma.commonCost.findMany({
      where: { id: { notIn: RETIRED } },
      orderBy: { createdAt: "asc" },
      include: { overrides: { orderBy: { month: "desc" } } },
    }),
    prisma.gskAssignment.findMany(),
    prisma.gskSetting.findUnique({ where: { id: "gsk" } }),
  ]);
  const prepaidUntil = setting?.prepaidUntil ?? null;

  return {
    commonCosts,
    assignments,
    prepaidUntil,
    costForRange(shops: GskShopLike[], from: string, to: string): number {
      return shops.reduce(
        (sum, shop) => sum + gskCostForShop(shop, assignments, prepaidUntil, from, to),
        commonCostForRange(commonCosts, from, to)
      );
    },
  };
}
