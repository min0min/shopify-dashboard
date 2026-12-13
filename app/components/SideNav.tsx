"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";

type Shop = { id: string; name: string };
type Account = { id: string; name: string; shops: Shop[] };

function itemClass(active: boolean): string {
  return `block truncate rounded-lg px-3 py-2 text-sm ${
    active ? "bg-brand-soft font-medium text-brand-strong" : "text-green-50 hover:bg-white/10"
  }`;
}

export default function SideNav({ accounts }: { accounts: Account[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [pending, setPending] = useState(false);

  const shopId = pathname.match(/^\/shops\/([^/]+)/)?.[1] ?? "";
  const accountId =
    pathname.match(/^\/accounts\/([^/]+)/)?.[1] ??
    accounts.find((a) => a.shops.some((s) => s.id === shopId))?.id ??
    "";
  const currentAccount = accounts.find((a) => a.id === accountId);

  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setPending(true);
    try {
      const res = await fetch("/api/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim() }),
      });
      if (!res.ok) throw new Error("생성 실패");
      setNewName("");
      setAdding(false);
      router.refresh();
    } catch {
      alert("계정 추가 중 오류가 발생했습니다.");
    } finally {
      setPending(false);
    }
  }

  const selectClass = "min-w-0 flex-1 rounded-lg bg-white px-2 py-1.5 text-sm text-neutral-900";

  return (
    <>
      <header className="space-y-2 bg-brand px-4 py-3 md:hidden dark:bg-brand-strong">
        <nav className="flex items-center gap-1">
          <span className="mr-auto font-semibold text-white">쇼피파이 대시보드</span>
          <Link href="/" className={itemClass(pathname === "/")}>
            홈
          </Link>
          <Link href="/costs" className={itemClass(pathname === "/costs")}>
            고정비
          </Link>
          <Link href="/settlement" className={itemClass(pathname === "/settlement")}>
            정산 지갑
          </Link>
        </nav>
        <div className="flex gap-2">
          <select
            aria-label="구글 계정 선택"
            value={accountId}
            onChange={(e) => router.push(e.target.value ? `/accounts/${e.target.value}` : "/")}
            className={selectClass}
          >
            <option value="">구글 계정 선택</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          {currentAccount && (
            <select
              aria-label="샵 선택"
              value={shopId}
              onChange={(e) => e.target.value && router.push(`/shops/${e.target.value}`)}
              className={selectClass}
            >
              <option value="">샵 선택</option>
              {currentAccount.shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </header>

      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col overflow-y-auto bg-brand px-3 pt-5 pb-20 md:flex dark:bg-brand-strong">
        <Link href="/" className="px-3 text-base font-semibold text-white">
          쇼피파이 대시보드
        </Link>

        <nav className="mt-5 space-y-1">
          <Link href="/" className={itemClass(pathname === "/")}>
            홈
          </Link>
          <Link href="/costs" className={itemClass(pathname === "/costs")}>
            고정비
          </Link>
          <Link href="/settlement" className={itemClass(pathname === "/settlement")}>
            정산 지갑
          </Link>
        </nav>

        <p className="mt-6 px-3 text-xs text-green-200">구글 계정</p>
        <nav className="mt-1 space-y-1">
          {accounts.map((account) => (
            <div key={account.id}>
              <Link href={`/accounts/${account.id}`} className={itemClass(account.id === accountId && !shopId)}>
                {account.name}
              </Link>
              {account.id === accountId && (
                <div className="ml-3 mt-1 space-y-1 border-l border-white/20 pl-2">
                  {account.shops.map((shop) => (
                    <Link key={shop.id} href={`/shops/${shop.id}`} className={itemClass(shop.id === shopId)}>
                      {shop.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        {adding ? (
          <form onSubmit={handleAddAccount} className="mt-2 space-y-2 px-1">
            <input
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="새 구글 계정 이름"
              className="w-full rounded-lg bg-white px-3 py-1.5 text-sm text-neutral-900 placeholder:text-neutral-400"
            />
            <div className="flex gap-3 text-sm text-white">
              <button type="submit" disabled={pending} className="font-medium disabled:opacity-50">
                {pending ? "추가중..." : "저장"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdding(false);
                  setNewName("");
                }}
                className="text-green-200"
              >
                취소
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="mt-2 rounded-lg px-3 py-2 text-left text-sm text-green-200 hover:bg-white/10"
          >
            + 계정 추가
          </button>
        )}
      </aside>
    </>
  );
}
