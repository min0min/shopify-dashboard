"use client";

import { useState } from "react";
import { formatCurrency, type ChartPoint } from "@/app/lib/calc";

const WIDTH = 640;
const HEIGHT = 220;
const PAD_LEFT = 48;
const PAD_RIGHT = 8;
const PAD_TOP = 12;
const PAD_BOTTOM = 28;
const PLOT_WIDTH = WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_HEIGHT = HEIGHT - PAD_TOP - PAD_BOTTOM;
const BASE = PAD_TOP + PLOT_HEIGHT;

const SERIES = [
  { key: "revenue", label: "매출", color: "var(--series-revenue)" },
  { key: "orderCost", label: "발주", color: "var(--series-order)" },
] as const;

function niceMax(value: number): number {
  if (value <= 0) return 100;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  const normalized = value / magnitude;
  return (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
}

/** A bar with a rounded top that sits flat on the baseline. */
function barPath(x: number, width: number, height: number): string {
  const r = Math.min(4, width / 2, height);
  const top = BASE - height;
  return `M${x} ${BASE}V${top + r}Q${x} ${top} ${x + r} ${top}H${x + width - r}Q${x + width} ${top} ${
    x + width
  } ${top + r}V${BASE}Z`;
}

export default function RevenueChart({ title, data }: { title: string; data: ChartPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const empty = data.every((d) => d.revenue === 0 && d.orderCost === 0);
  const max = niceMax(Math.max(0, ...data.map((d) => Math.max(d.revenue, d.orderCost))));
  const group = PLOT_WIDTH / Math.max(data.length, 1);
  const barWidth = Math.max(2, Math.min(22, (group * 0.75 - 2) / 2));
  const labelEvery = Math.ceil(data.length / 8);
  const current = active === null ? undefined : data[active];

  return (
    <div className="h-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        <div className="flex gap-3 text-xs text-neutral-500 dark:text-neutral-400">
          {SERIES.map((s) => (
            <span key={s.key} className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      {empty ? (
        <p className="mt-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
          이 기간에는 매출 기록이 없습니다.
        </p>
      ) : (
        <>
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="mt-3 w-full"
            role="img"
            aria-label={`${title} 막대 그래프`}
            onMouseLeave={() => setActive(null)}
          >
            {[0, 0.5, 1].map((f) => {
              const y = BASE - f * PLOT_HEIGHT;
              const tick = Math.round(max * f);
              return (
                <g key={f}>
                  <line x1={PAD_LEFT} x2={WIDTH - PAD_RIGHT} y1={y} y2={y} style={{ stroke: "var(--chart-grid)" }} />
                  <text x={PAD_LEFT - 8} y={y + 4} textAnchor="end" fontSize={11} style={{ fill: "var(--chart-muted)" }}>
                    {tick >= 1000 ? `${Math.round(tick / 100) / 10}K` : tick}
                  </text>
                </g>
              );
            })}

            {data.map((d, i) => {
              const center = PAD_LEFT + group * i + group / 2;
              return (
                <g key={d.key}>
                  <rect
                    x={PAD_LEFT + group * i}
                    y={PAD_TOP}
                    width={group}
                    height={PLOT_HEIGHT}
                    style={{ fill: active === i ? "var(--chart-grid)" : "transparent" }}
                    opacity={0.5}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => setActive(i)}
                  />
                  {SERIES.map((s, j) =>
                    d[s.key] > 0 ? (
                      <path
                        key={s.key}
                        d={barPath(center + (j === 0 ? -barWidth - 1 : 1), barWidth, (d[s.key] / max) * PLOT_HEIGHT)}
                        style={{ fill: s.color }}
                        pointerEvents="none"
                      />
                    ) : null
                  )}
                  {i % labelEvery === 0 && (
                    <text x={center} y={HEIGHT - 8} textAnchor="middle" fontSize={11} style={{ fill: "var(--chart-muted)" }}>
                      {d.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
          <p className="mt-1 min-h-5 text-center text-sm text-neutral-600 dark:text-neutral-400">
            {current
              ? `${current.label} · 매출 ${formatCurrency(current.revenue)} · 발주 ${formatCurrency(current.orderCost)}`
              : "막대에 마우스를 올리면 금액이 보여요."}
          </p>
        </>
      )}
    </div>
  );
}
