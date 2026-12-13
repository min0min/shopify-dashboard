"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import DateRangePicker from "@/app/components/DateRangePicker";
import { parseRangeParams, presetRanges } from "@/app/lib/calc";

const QUICK = ["today", "last7", "thisMonth"];

export default function TopBar({ revenueByDate }: { revenueByDate: Record<string, number> }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // The wallet is a running balance and the costs page is by month, so no period picker there.
  if (pathname === "/settlement" || pathname === "/costs") return null;

  const current = parseRangeParams(
    searchParams.get("from") ?? undefined,
    searchParams.get("to") ?? undefined
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-end gap-2 px-4 pt-4 sm:px-6">
      {presetRanges()
        .filter((p) => QUICK.includes(p.key))
        .map((p) => {
          const active = p.range.from === current.from && p.range.to === current.to;
          return (
            <Link
              key={p.key}
              href={`${pathname}?from=${p.range.from}&to=${p.range.to}`}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                active
                  ? "bg-brand text-white"
                  : "border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800"
              }`}
            >
              {p.label}
            </Link>
          );
        })}
      <DateRangePicker revenueByDate={revenueByDate} />
    </div>
  );
}
