import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { isMonth } from "@/app/lib/costInput";

const ROLES = ["FIRST", "ADDITIONAL", "NONE"];

/** Sets a shop's GSK role from a month on. Earlier months keep what they had. */
export async function PUT(req: NextRequest) {
  const { shopId, role, month } = await req.json();
  if (typeof shopId !== "string" || !ROLES.includes(role) || !isMonth(month)) {
    return NextResponse.json({ error: "shopId, role and month are required" }, { status: 400 });
  }

  const set = (id: string, fromMonth: string, value: string) =>
    prisma.gskAssignment.upsert({
      where: { shopId_fromMonth: { shopId: id, fromMonth } },
      update: { role: value },
      create: { shopId: id, fromMonth, role: value },
    });

  // There is only one first shop, so whoever held that place becomes an additional shop.
  if (role === "FIRST") {
    const others = await prisma.gskAssignment.findMany({
      where: { shopId: { not: shopId } },
      orderBy: { fromMonth: "asc" },
    });
    const holding = new Map<string, string>();
    for (const a of others) {
      if (a.fromMonth <= month) holding.set(a.shopId, a.role);
    }
    for (const [id, current] of holding) {
      if (current === "FIRST") await set(id, month, "ADDITIONAL");
    }
    for (const a of others) {
      if (a.fromMonth > month && a.role === "FIRST") await set(a.shopId, a.fromMonth, "ADDITIONAL");
    }
  }

  return NextResponse.json(await set(shopId, month, role));
}
