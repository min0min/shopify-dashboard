"use client";

import { useEffect, useRef, useState } from "react";

type Item = { question: string; answer: string };

export default function ChatBot() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [asked, setAsked] = useState<Item[]>([]);
  const [failed, setFailed] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [asked]);

  async function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    setFailed(false);
    setAsked([]);
    // Reload on every open so the answers match the latest entries.
    setItems([]);
    try {
      const res = await fetch("/api/assistant", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setItems(await res.json());
    } catch {
      setFailed(true);
    }
  }

  return (
    <div className="fixed bottom-4 left-4 z-40">
      {open && (
        <div className="mb-2 flex w-[calc(100vw-2rem)] max-w-80 flex-col rounded-2xl border border-neutral-200 bg-white text-neutral-900 shadow-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100">
          <div className="flex items-center justify-between rounded-t-2xl bg-brand px-4 py-3 text-white">
            <p className="text-sm font-semibold">대시보드 도우미</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="닫기">
              ✕
            </button>
          </div>

          <div className="max-h-64 space-y-2 overflow-y-auto p-3 text-sm">
            <p className="w-fit rounded-xl bg-neutral-100 px-3 py-2 dark:bg-neutral-800">
              {failed
                ? "정보를 불러오지 못했어요. 창을 닫았다가 다시 열어주세요."
                : items.length
                  ? "궁금한 걸 아래에서 골라주세요."
                  : "불러오는 중이에요…"}
            </p>
            {asked.map((item, i) => (
              <div key={i} className="space-y-2">
                <p className="ml-auto w-fit rounded-xl bg-brand px-3 py-2 text-white">{item.question}</p>
                <p className="w-fit whitespace-pre-line rounded-xl bg-neutral-100 px-3 py-2 dark:bg-neutral-800">
                  {item.answer}
                </p>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-neutral-200 p-3 dark:border-neutral-700">
            {items.map((item) => (
              <button
                key={item.question}
                type="button"
                onClick={() => setAsked((list) => [...list, item])}
                className="rounded-full border border-neutral-300 px-3 py-1.5 text-xs hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
              >
                {item.question}
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="rounded-full border border-white/30 bg-brand px-4 py-3 text-sm font-medium text-white shadow-lg"
      >
        💬 도우미
      </button>
    </div>
  );
}
