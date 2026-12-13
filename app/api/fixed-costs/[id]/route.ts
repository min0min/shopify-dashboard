import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { isDate, isMoney } from "@/app/lib/costInput";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const startDate = body.startDate || null;
  const endDate = body.endDate || null;
  const discountUntil = body.discountUntil || null;
  const discountAmount = discountUntil ? body.discountAmount : null;
  const validDates = [startDate, endDate, discountUntil].every((d) => d === null || isDate(d));
  if (
    !isMoney(body.amount) ||
    !validDates ||
    (discountUntil !== null && !isMoney(discountAmount)) ||
    (startDate && endDate && endDate < startDate)
  ) {
    return NextResponse.json({ error: "invalid subscription" }, { status: 400 });
  }
  const item = await prisma.fixedCostItem.update({
    where: { id },
    data: { amount: body.amount, startDate, endDate, discountAmount, discountUntil },
  });
  return NextResponse.json(item);
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.fixedCostItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
