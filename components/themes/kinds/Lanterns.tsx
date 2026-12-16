"use client";

import { useState, type ReactNode } from "react";
import { rand } from "../engine";
import { ThemeArt, assetUrl } from "../assets";
import "./lanterns.css";

/** One kind of hanging lantern (Vesak and Poson). */
export type LanternKind = {
  asset: string;
  /** where the paper tails start, as % of the art's height: [owner's image, built-in drawing] */
  seam: [number, number];
  /** px on desktop (60% on phones) */
  width: number;
  /** colour of the warm glow behind it */
  glow: string;
  /** built-in drawing; `id` keeps SVG gradient ids unique, `i` picks a colour */
  fallback: (id: string, i: number) => ReactNode;
};

type Props = {
  theme: string;
  /** one entry per lantern, in order from left to right */
  kinds: LanternKind[];
  /** left position of each lantern in %; spread evenly over [from, to] when omitted */
  spots?: number[];
  spread?: [number, number];
  /** seconds after opening when they start lowering in */
  dropAt?: number;
  mobile: boolean;
  paused: boolean;
};

/**
 * Lanterns on thin strings from the top edge (behind the navbar), at
 * different heights. They lower in over ~2 s, then swing gently as
 * pendulums with a breathing glow; only the paper tails move in the breeze.
 */
export default function Lanterns({ theme, kinds, spots, spread = [0, 100], dropAt = 0, mobile, paused }: Props) {
  const count = kinds.length;
  const [lanterns] = useState(() =>
    kinds.map((kind, i) => ({
      kind,
      left: spots?.[i] ?? spread[0] + ((i + 0.5) / count) * (spread[1] - spread[0]) + rand(-2, 2),
      // different string lengths so they hang at different heights
      len: mobile ? [14, 46, 28][i % 3] + rand(0, 10) : i % 2 ? rand(55, 110) : rand(8, 45),
      width: kind.width * (mobile ? 0.6 : rand(0.92, 1.08)),
      sway: rand(6.5, 9.5),
      swayDelay: -rand(0, 9),
      amp: rand(1.4, 2.6),
      breathe: rand(4, 6),
      breeze: rand(3.2, 5),
      skew: rand(1.6, 2.8),
      drop: dropAt + rand(0, 0.45),
    })),
  );

  return (
    <>
      {lanterns.map((l, i) => {
        const seam = l.kind.seam[assetUrl(theme, l.kind.asset) ? 0 : 1];
        const art = (part: string) => <ThemeArt theme={theme} name={l.kind.asset} paused={paused} fallback={l.kind.fallback(`${theme}-lt-${i}-${part}`, i)} />;
        return (
          <div
            key={i}
            className="hang-drop"
            style={{
              left: `${l.left}%`,
              ["--w" as string]: `${l.width.toFixed(0)}px`,
              ["--len" as string]: `${l.len.toFixed(0)}px`,
              ["--drop-delay" as string]: `${l.drop.toFixed(2)}s`,
            }}
          >
            <div
              className="hang-lantern"
              style={{
                ["--dur" as string]: `${l.sway.toFixed(2)}s`,
                ["--delay" as string]: `${l.swayDelay.toFixed(2)}s`,
                ["--amp" as string]: `${l.amp.toFixed(2)}deg`,
              }}
            >
              <div className="hang-string" />
              <div
                className="hang-body"
                style={{
                  ["--seam" as string]: `${seam}%`,
                  ["--halo" as string]: l.kind.glow,
                  ["--breathe" as string]: `${l.breathe.toFixed(2)}s`,
                  ["--breeze" as string]: `${l.breeze.toFixed(2)}s`,
                  ["--skew" as string]: `${l.skew.toFixed(2)}deg`,
                }}
              >
                <span className="hang-halo" />
                {/* the art twice: the body stays still, only the tails below the seam move in the breeze */}
                <div className="hang-part hang-top">{art("a")}</div>
                <div className="hang-part hang-tails">{art("b")}</div>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
