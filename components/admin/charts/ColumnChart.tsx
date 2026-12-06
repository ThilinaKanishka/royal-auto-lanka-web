"use client";

import { useState } from "react";

/** Series color: brand gold stepped for chart use (validated on the dark panel). */
export const SERIES = "#bb944a";

export type Column = { day: string; value: number };

/** 0, 1, 2, 5, 10, 20, 50 … so the top gridline is a round number. */
export function niceMax(max: number) {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= max) return m * p;
  return 10 * p;
}

const dayLabel = (day: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(day + "T12:00:00").toLocaleDateString("en-GB", opts);

/**
 * One series per day as thin columns, with a hover tooltip and a table view.
 * The title names the series, so there is no legend.
 */
export default function ColumnChart({
  title,
  unit,
  columns,
  empty,
}: {
  title: string;
  unit: [string, string]; // singular, plural
  columns: Column[];
  empty: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const total = columns.reduce((n, c) => n + c.value, 0);
  const top = niceMax(Math.max(0, ...columns.map((c) => c.value)));
  const words = (n: number) => `${n.toLocaleString("en")} ${n === 1 ? unit[0] : unit[1]}`;
  const active = hover !== null ? columns[hover] : null;

  return (
    <figure className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
      <figcaption className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-medium">{title}</h2>
          <p className="text-sm text-mist">
            {words(total)} in the last {columns.length} days
          </p>
        </div>
        <button type="button" onClick={() => setTable((t) => !t)} className="shrink-0 text-xs text-mist underline-offset-2 hover:text-cream hover:underline">
          {table ? "Show chart" : "Show table"}
        </button>
      </figcaption>

      {table ? (
        <div className="max-h-64 overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-panel text-left text-xs text-mist">
              <tr>
                <th className="py-1.5 font-normal">Day</th>
                <th className="py-1.5 text-right font-normal">{unit[1][0].toUpperCase() + unit[1].slice(1)}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[...columns].reverse().map((c) => (
                <tr key={c.day}>
                  <td className="py-1.5 text-cream/80">{dayLabel(c.day, { weekday: "short", day: "numeric", month: "short" })}</td>
                  <td className="py-1.5 text-right tabular-nums">{c.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex gap-2">
          {/* y axis */}
          <div className="relative h-40 w-7 shrink-0 text-right text-[0.65rem] text-mist tabular-nums" aria-hidden="true">
            <span className="absolute top-0 right-0 -translate-y-1/2">{top}</span>
            <span className="absolute top-1/2 right-0 -translate-y-1/2">{top / 2}</span>
            <span className="absolute right-0 bottom-0 translate-y-1/2">0</span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="relative h-40" onMouseLeave={() => setHover(null)} role="img" aria-label={`${title}: ${words(total)} in the last ${columns.length} days`}>
              {/* hairline gridlines */}
              <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-line" />
              <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-line" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-cream/25" />

              <div className="absolute inset-0 flex items-end">
                {columns.map((c, i) => (
                  <div
                    key={c.day}
                    className="flex h-full flex-1 items-end justify-center px-px"
                    onMouseEnter={() => setHover(i)}
                    onPointerDown={() => setHover(i)}
                  >
                    {c.value > 0 && (
                      <div
                        className="w-full max-w-6 rounded-t-[4px] transition-opacity"
                        style={{ height: `${(c.value / top) * 100}%`, background: SERIES, opacity: hover === null || hover === i ? 1 : 0.45 }}
                      />
                    )}
                  </div>
                ))}
              </div>

              {total === 0 && <p className="absolute inset-0 flex items-center justify-center text-sm text-mist">{empty}</p>}

              {active && hover !== null && (
                <div
                  className={`pointer-events-none absolute top-1 z-10 rounded-lg border border-line bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lg ${
                    hover > columns.length / 2 ? "-translate-x-full" : ""
                  }`}
                  // beside the hovered column, on the side with more room
                  style={{
                    left: `calc(${((hover + (hover > columns.length / 2 ? 0 : 1)) / columns.length) * 100}% ${hover > columns.length / 2 ? "- 6px" : "+ 6px"})`,
                  }}
                >
                  <p className="text-mist">{dayLabel(active.day, { weekday: "short", day: "numeric", month: "short" })}</p>
                  <p className="font-medium text-cream">{words(active.value)}</p>
                </div>
              )}
            </div>

            {/* x axis: first, middle, last day */}
            {columns.length > 0 && (
              <div className="mt-1.5 flex justify-between text-[0.65rem] text-mist" aria-hidden="true">
                <span>{dayLabel(columns[0].day, { day: "numeric", month: "short" })}</span>
                <span>{dayLabel(columns[Math.floor(columns.length / 2)].day, { day: "numeric", month: "short" })}</span>
                <span>Today</span>
              </div>
            )}
          </div>
        </div>
      )}
    </figure>
  );
}
