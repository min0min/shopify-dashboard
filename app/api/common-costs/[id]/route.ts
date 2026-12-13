import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { parseCommonCost } from "@/app/lib/costInput";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = parseCommonCost(await req.json());
  if (!data) {
    return NextResponse.json({ error: "invalid cost" }, { status: 400 });
  }
  const cost = await prisma.commonCost.update({ where: { id }, data });
  return NextResponse.json(cost);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.commonCostOverride.deleteMany({ where: { costId: id } });
  await prisma.commonCost.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
