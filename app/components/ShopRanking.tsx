import Link from "next/link";
import { formatCurrency } from "@/app/lib/calc";

export default function ShopRanking({ shops }: { shops: { id: string; name: string; revenue: number }[] }) {
  const sorted = [...shops].sort((a, b) => b.revenue - a.revenue);
  const max = Math.max(1, ...sorted.map((s) => s.revenue));
  return (
    <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-sm">
      <h2 className="text-base font-semibold">샵별 매출</h2>
      {sorted.length === 0 ? (
        <p className="mt-4 text-sm text-neutral-500 dark:text-neutral-400">아직 등록된 샵이 없습니다.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {sorted.map((shop) => (
            <li key={shop.id}>
              <Link href={`/shops/${shop.id}`} className="block hover:opacity-80">
                <span className="flex justify-between gap-3 text-sm">
                  <span className="truncate">{shop.name}</span>
                  <span className="font-medium">{formatCurrency(shop.revenue)}</span>
                </span>
                <span className="mt-1 block h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800">
                  <span
                    className="block h-1.5 rounded-full"
                    style={{ width: `${(shop.revenue / max) * 100}%`, background: "var(--series-revenue)" }}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
