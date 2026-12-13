import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { isMoney, isMonth } from "@/app/lib/costInput";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: costId } = await params;
  const { month, amount } = await req.json();
  if (!isMonth(month) || !isMoney(amount)) {
    return NextResponse.json({ error: "month and amount are required" }, { status: 400 });
  }
  const override = await prisma.commonCostOverride.upsert({
    where: { costId_month: { costId, month } },
    update: { amount },
    create: { costId, month, amount },
  });
  return NextResponse.json(override);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: costId } = await params;
  const month = req.nextUrl.searchParams.get("month");
  if (!isMonth(month)) {
    return NextResponse.json({ error: "month is required" }, { status: 400 });
  }
  await prisma.commonCostOverride.deleteMany({ where: { costId, month } });
  return NextResponse.json({ ok: true });
}
