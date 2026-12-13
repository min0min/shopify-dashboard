"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatCurrency, formatKRW } from "@/app/lib/calc";
import DeleteButton from "@/app/components/DeleteButton";

const INPUT =
  "w-full rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2 py-1.5 text-sm";
const PRIMARY = "rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-50";
const LINK = "text-xs text-neutral-500 dark:text-neutral-400 hover:underline";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0 text-xs text-neutral-500 dark:text-neutral-400">
      {label}
      <span className="mt-1 block text-neutral-900 dark:text-neutral-100">{children}</span>
    </label>
  );
}

function useSave() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  async function save(url: string, method: string, body?: object): Promise<boolean> {
    setPending(true);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      if (!res.ok) throw new Error();
      router.refresh();
      return true;
    } catch {
      alert("저장하지 못했어요. 금액과 날짜를 확인해주세요.");
      return false;
    } finally {
      setPending(false);
    }
  }
  return { pending, save };
}

const toNumber = (text: string) => (text.trim() === "" ? null : Number(text));

type CommonCost = {
  id: string;
  name: string;
  amount: number;
  quantity: number;
  startDate: string;
  endDate: string | null;
  overrides: { month: string; amount: number }[];
};

type CommonDraft = { name: string; amount: string; quantity: string; startDate: string; endDate: string };

function toBody(draft: CommonDraft) {
  return {
    name: draft.name,
    amount: toNumber(draft.amount),
    quantity: Number(draft.quantity),
    startDate: draft.startDate,
    endDate: draft.endDate || null,
  };
}

function CommonFields({ draft, onChange }: { draft: CommonDraft; onChange: (d: CommonDraft) => void }) {
  const set = (key: keyof CommonDraft) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...draft, [key]: e.target.value });
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      <Field label="항목 이름">
        <input className={INPUT} value={draft.name} onChange={set("name")} placeholder="예: 사무실" />
      </Field>
      <Field label="1개당 월 금액($)">
        <input className={INPUT} value={draft.amount} onChange={set("amount")} inputMode="decimal" />
      </Field>
      <Field label="인원/개수">
        <input className={INPUT} value={draft.quantity} onChange={set("quantity")} inputMode="numeric" />
      </Field>
      <Field label="시작일">
        <input className={INPUT} type="date" value={draft.startDate} onChange={set("startDate")} />
      </Field>
      <Field label="해지일(없으면 비움)">
        <input className={INPUT} type="date" value={draft.endDate} onChange={set("endDate")} />
      </Field>
    </div>
  );
}

export function AddCommonCost({ defaultStart }: { defaultStart: string }) {
  const empty = { name: "", amount: "", quantity: "1", startDate: defaultStart, endDate: "" };
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<CommonDraft>(empty);
  const { pending, save } = useSave();

  if (!open) {
    return (
      <button type="button" className={`mt-3 ${PRIMARY}`} onClick={() => setOpen(true)}>
        + 고정비 추가
      </button>
    );
  }
  return (
    <form
      className="mt-3 space-y-2 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800/50"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await save("/api/common-costs", "POST", toBody(draft))) {
          setDraft(empty);
          setOpen(false);
        }
      }}
    >
      <CommonFields draft={draft} onChange={setDraft} />
      <div className="flex gap-3">
        <button type="submit" disabled={pending} className={PRIMARY}>
          추가
        </button>
        <button type="button" className={LINK} onClick={() => setOpen(false)}>
          취소
        </button>
      </div>
    </form>
  );
}

export function CommonCostRow({
  cost,
  month,
  monthTotal,
  krwRate,
}: {
  cost: CommonCost;
  month: string;
  monthTotal: number;
  krwRate: number;
}) {
  const [editing, setEditing] = useState(false);
  const [billed, setBilled] = useState("");
  const [draft, setDraft] = useState<CommonDraft>({
    name: cost.name,
    amount: String(cost.amount),
    quantity: String(cost.quantity),
    startDate: cost.startDate,
    endDate: cost.endDate ?? "",
  });
  const { pending, save } = useSave();
  const override = cost.overrides.find((o) => o.month === month);
  const monthName = `${Number(month.slice(5))}월`;

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">{cost.name}</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {formatCurrency(cost.amount)} × {cost.quantity} · {cost.startDate}부터
            {cost.endDate ? ` ${cost.endDate}까지` : ""}
            {override ? ` · ${monthName} 청구액 ${formatCurrency(override.amount)}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-semibold">{formatCurrency(monthTotal)}</p>
            <p className="text-xs text-neutral-400">{formatKRW(monthTotal, krwRate)}</p>
          </div>
          <button type="button" className={LINK} onClick={() => setEditing((v) => !v)}>
            {editing ? "닫기" : "수정"}
          </button>
        </div>
      </div>

      {editing && (
        <div className="mt-3 space-y-3 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800/50">
          <form
            className="space-y-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await save(`/api/common-costs/${cost.id}`, "PATCH", toBody(draft))) setEditing(false);
            }}
          >
            <CommonFields draft={draft} onChange={setDraft} />
            <div className="flex items-center gap-3">
              <button type="submit" disabled={pending} className={PRIMARY}>
                저장
              </button>
              <DeleteButton
                url={`/api/common-costs/${cost.id}`}
                confirmMessage={`"${cost.name}"을(를) 삭제할까요? 지난달 계산에서도 빠져요.`}
              />
            </div>
          </form>

          <form
            className="flex flex-wrap items-end gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-700"
            onSubmit={async (e) => {
              e.preventDefault();
              if (billed.trim() === "") return;
              const ok = await save(`/api/common-costs/${cost.id}/overrides`, "PUT", {
                month,
                amount: Number(billed),
              });
              if (ok) setBilled("");
            }}
          >
            <Field label={`${monthName} 실제 청구액($, 전체 금액)`}>
              <input
                className={INPUT}
                value={billed}
                onChange={(e) => setBilled(e.target.value)}
                placeholder={override ? String(override.amount) : "다를 때만 입력"}
                inputMode="decimal"
              />
            </Field>
            <button type="submit" disabled={pending} className={PRIMARY}>
              이 달에 적용
            </button>
            {override && (
              <button
                type="button"
                className={LINK}
                onClick={() => save(`/api/common-costs/${cost.id}/overrides?month=${month}`, "DELETE")}
              >
                기본 금액으로 되돌리기
              </button>
            )}
          </form>
        </div>
      )}
    </li>
  );
}

type Subscription = {
  id: string;
  name: string;
  amount: number;
  startDate: string | null;
  endDate: string | null;
  discountAmount: number | null;
  discountUntil: string | null;
};

function SubscriptionForm({ item }: { item: Subscription }) {
  const [draft, setDraft] = useState({
    amount: String(item.amount),
    discountAmount: item.discountAmount === null ? "" : String(item.discountAmount),
    discountUntil: item.discountUntil ?? "",
    startDate: item.startDate ?? "",
    endDate: item.endDate ?? "",
  });
  const [saved, setSaved] = useState(false);
  const { pending, save } = useSave();
  const set = (key: keyof typeof draft) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setSaved(false);
    setDraft({ ...draft, [key]: e.target.value });
  };

  return (
    <form
      className="space-y-2 rounded-xl bg-neutral-50 p-3 dark:bg-neutral-800/50"
      onSubmit={async (e) => {
        e.preventDefault();
        if (Boolean(draft.discountAmount) !== Boolean(draft.discountUntil)) {
          alert("할인가와 할인 종료일은 함께 입력해주세요.");
          return;
        }
        setSaved(
          await save(`/api/fixed-costs/${item.id}`, "PATCH", {
            amount: toNumber(draft.amount),
            discountAmount: toNumber(draft.discountAmount),
            discountUntil: draft.discountUntil || null,
            startDate: draft.startDate || null,
            endDate: draft.endDate || null,
          })
        );
      }}
    >
      <p className="text-sm font-medium">{item.name}</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <Field label="정상 월 금액($)">
          <input className={INPUT} value={draft.amount} onChange={set("amount")} inputMode="decimal" />
        </Field>
        <Field label="할인가($)">
          <input className={INPUT} value={draft.discountAmount} onChange={set("discountAmount")} inputMode="decimal" />
        </Field>
        <Field label="할인 종료일">
          <input className={INPUT} type="date" value={draft.discountUntil} onChange={set("discountUntil")} />
        </Field>
        <Field label="시작일">
          <input className={INPUT} type="date" value={draft.startDate} onChange={set("startDate")} />
        </Field>
        <Field label="해지일">
          <input className={INPUT} type="date" value={draft.endDate} onChange={set("endDate")} />
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={PRIMARY}>
          저장
        </button>
        {saved && <span className="text-sm text-emerald-700 dark:text-emerald-400">저장했어요</span>}
        <DeleteButton url={`/api/fixed-costs/${item.id}`} confirmMessage={`"${item.name}" 항목을 삭제할까요?`} />
      </div>
    </form>
  );
}

export function ShopSubscriptionRow({
  shopId,
  shopName,
  activeFrom,
  items,
  monthTotal,
  krwRate,
}: {
  shopId: string;
  shopName: string;
  activeFrom: string;
  items: Subscription[];
  monthTotal: number;
  krwRate: number;
}) {
  const [editing, setEditing] = useState(false);
  const { pending, save } = useSave();
  const summary = items
    .map((i) =>
      i.discountUntil && i.discountAmount !== null
        ? `${formatCurrency(i.discountAmount)} (${i.discountUntil}까지) → ${formatCurrency(i.amount)}`
        : `월 ${formatCurrency(i.amount)}`
    )
    .join(" + ");

  return (
    <li className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">{shopName}</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            {summary || "등록된 구독료가 없어요"} · 생성일 {activeFrom}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-semibold">{formatCurrency(monthTotal)}</p>
            <p className="text-xs text-neutral-400">{formatKRW(monthTotal, krwRate)}</p>
          </div>
          <button type="button" className={LINK} onClick={() => setEditing((v) => !v)}>
            {editing ? "닫기" : "수정"}
          </button>
        </div>
      </div>
      {editing && (
        <div className="mt-3 space-y-2">
          {items.map((item) => (
            <SubscriptionForm key={item.id} item={item} />
          ))}
          {items.length === 0 && (
            <button
              type="button"
              disabled={pending}
              className={PRIMARY}
              onClick={() =>
                save(`/api/shops/${shopId}/fixed-costs`, "POST", { name: "Shopify 구독료", amount: 39 })
              }
            >
              + 구독료 $39 등록
            </button>
          )}
        </div>
      )}
    </li>
  );
}
