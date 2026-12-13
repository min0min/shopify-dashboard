import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { parseCommonCost } from "@/app/lib/costInput";

export async function POST(req: NextRequest) {
  const data = parseCommonCost(await req.json());
  if (!data) {
    return NextResponse.json({ error: "invalid cost" }, { status: 400 });
  }
  const cost = await prisma.commonCost.create({ data });
  return NextResponse.json(cost, { status: 201 });
}
