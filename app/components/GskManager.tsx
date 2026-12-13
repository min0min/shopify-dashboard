"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatCurrency, formatKRW } from "@/app/lib/calc";

type Row = { id: string; name: string; role: "FIRST" | "ADDITIONAL" | "NONE"; cost: number };

const FIELD =
  "rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm";

export default function GskManager({
  month,
  shops,
  prepaidUntil,
  firstFee,
  ratePercent,
  total,
  krwRate,
}: {
  month: string;
  shops: Row[];
  prepaidUntil: string | null;
  firstFee: number;
  ratePercent: number;
  total: number;
  krwRate: number;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [until, setUntil] = useState(prepaidUntil ?? "");
  const monthName = `${Number(month.slice(5))}월`;

  async function save(url: string, body: object) {
    setPending(true);
    try {
      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      alert("저장하지 못했어요. 잠시 후 다시 시도해주세요.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-3 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800/50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">GSK 구독료</p>
        <p className="text-right font-semibold">
          {formatCurrency(total)}
          <span className="ml-2 text-xs font-normal text-neutral-400">{formatKRW(total, krwRate)}</span>
        </p>
      </div>
      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
        첫번째 샵 월 ${firstFee}, 추가 샵은 그 샵 매출의 {ratePercent}%. 여기서 바꾸면 {monthName}부터 적용돼요.
      </p>

      <ul className="mt-2 divide-y divide-neutral-200 dark:divide-neutral-700">
        {shops.map((shop) => (
          <li key={shop.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
            <span className="min-w-0 truncate">{shop.name}</span>
            <span className="flex items-center gap-3">
              <select
                aria-label={`${shop.name} GSK 구분`}
                value={shop.role}
                disabled={pending}
                onChange={(e) => save("/api/gsk/assignments", { shopId: shop.id, role: e.target.value, month })}
                className={FIELD}
              >
                <option value="NONE">GSK 미사용</option>
                <option value="FIRST">첫번째 샵</option>
                <option value="ADDITIONAL">추가 샵</option>
              </select>
              <span className="w-20 text-right font-medium">{formatCurrency(shop.cost)}</span>
            </span>
          </li>
        ))}
      </ul>

      <form
        className="mt-2 flex flex-wrap items-center gap-2 border-t border-neutral-200 pt-2 text-sm dark:border-neutral-700"
        onSubmit={(e) => {
          e.preventDefault();
          save("/api/gsk/settings", { prepaidUntil: until || null });
        }}
      >
        <label className="flex flex-wrap items-center gap-2">
          첫번째 샵 선납 면제 종료일
          <input type="date" value={until} onChange={(e) => setUntil(e.target.value)} className={FIELD} />
        </label>
        <button type="submit" disabled={pending} className="rounded-lg bg-brand px-3 py-1.5 text-white disabled:opacity-50">
          저장
        </button>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          {prepaidUntil ? `${prepaidUntil}까지 첫번째 샵은 $0` : `비워두면 월 $${firstFee}가 바로 계산돼요`}
        </span>
      </form>
    </div>
  );
}
