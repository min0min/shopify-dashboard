import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { isDate } from "@/app/lib/costInput";

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const prepaidUntil = body.prepaidUntil || null;
  if (prepaidUntil !== null && !isDate(prepaidUntil)) {
    return NextResponse.json({ error: "invalid date" }, { status: 400 });
  }
  const setting = await prisma.gskSetting.upsert({
    where: { id: "gsk" },
    update: { prepaidUntil },
    create: { id: "gsk", prepaidUntil },
  });
  return NextResponse.json(setting);
}
