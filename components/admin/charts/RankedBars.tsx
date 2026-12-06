"use client";

import { useState } from "react";
import Link from "next/link";
import { SERIES } from "./ColumnChart";

export type RankedItem = { key: string; label: string; value: number; href?: string; note?: string };

/**
 * A short ranked list drawn as thin horizontal bars. The label sits above the
 * bar and the value at its end (text in text colors, never the bar color).
 * Hovering a row shows its detail note.
 */
export default function RankedBars({
  title,
  description,
  items,
  empty,
}: {
  title: string;
  description?: string;
  items: RankedItem[];
  empty: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <figure className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
      <figcaption className="mb-4">
        <h2 className="font-medium">{title}</h2>
        {description && <p className="text-sm text-mist">{description}</p>}
      </figcaption>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-mist">{empty}</p>
      ) : (
        <ol className="space-y-3" onMouseLeave={() => setHover(null)}>
          {items.map((item) => {
            const row = (
              <>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate text-cream/90">{item.label}</span>
                  <span className="shrink-0 text-cream tabular-nums">{item.value.toLocaleString("en")}</span>
                </div>
                <div className="h-2.5 w-full">
                  <div
                    className="h-full rounded-r-[4px] transition-opacity"
                    style={{
                      width: `${Math.max(2, (item.value / max) * 100)}%`,
                      background: SERIES,
                      opacity: hover === null || hover === item.key ? 1 : 0.45,
                    }}
                  />
                </div>
                {hover === item.key && item.note && <p className="mt-1 text-xs text-mist">{item.note}</p>}
              </>
            );
            return (
              <li key={item.key} onMouseEnter={() => setHover(item.key)} onFocus={() => setHover(item.key)}>
                {item.href ? (
                  <Link href={item.href} className="block rounded-md outline-offset-4">
                    {row}
                  </Link>
                ) : (
                  <div>{row}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </figure>
  );
}
