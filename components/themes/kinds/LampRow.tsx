"use client";

import { useEffect, useState } from "react";
import type { Intensity } from "@/lib/themes";
import { rand } from "../engine";
import { ThemeArt, assetUrl } from "../assets";
import { BRASS_FLAMES_AT, BrassPahana, PAHANA_FLAME_AT, Pahana } from "../art/lamps";
import "./lamps.css";

const SPACING: Record<Intensity, number> = { low: 150, medium: 105, high: 78 };
/** Where the wick is on the owner's pahana.webp (percent of width and height). */
const IMAGE_FLAME_AT = { x: 21.7, y: 51 };

type Props = {
  theme: string;
  intensity: Intensity;
  mobile: boolean;
  paused: boolean;
  /** seconds after opening when the lamps start lighting, centre first; omit to show them lit */
  ignite?: number;
  /** px kept free on the left (for a corner decoration) */
  startGap?: number;
  /** px kept free on the right; by default just the WhatsApp corner */
  endGap?: number;
  /** a standing brass lamp in the centre of the row (Poson) */
  brassCentre?: boolean;
};

/** The flames drawn by code: where the wicks are (percent of the art), and how wide a flame is (px). */
type LampSpec = { width: number; flames: { x: number; y: number }[]; fw: number };

/** Clay oil lamps along the bottom of the screen (the WhatsApp corner is left free), optionally with a brass lamp in the centre. */
export default function LampRow({ theme, intensity, mobile, paused, ignite, startGap = 0, endGap, brassCentre = false }: Props) {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const lampW = mobile ? 38 : 52;
  const usable = width - startGap - (endGap ?? (mobile ? 84 : 120));
  let n = Math.max(2, Math.floor(usable / (SPACING[intensity] * (mobile ? 1.4 : 1))));
  // with a brass lamp in the middle the row needs an odd number of lamps, and
  // at least one clay lamp on each side of it
  if (brassCentre) n = Math.max(3, n % 2 ? n : n - 1);
  const step = usable / n;
  // irregular, per-lamp timings so no two flames move together
  const [timing] = useState(() =>
    Array.from({ length: 60 }, () => ({ flicker: rand(1.7, 2.9), glow: rand(2.6, 4.2), delay: -rand(0, 4), lean: rand(-1, 1) })),
  );
  const clay: LampSpec = { width: lampW, flames: [assetUrl(theme, "pahana") ? IMAGE_FLAME_AT : PAHANA_FLAME_AT], fw: lampW * 0.18 };
  const brassW = mobile ? 30 : 40;
  // the same wick positions for brass-pahana.webp and the built-in drawing
  const brass: LampSpec = { width: brassW, flames: BRASS_FLAMES_AT, fw: brassW * 0.17 };
  const mid = (n - 1) / 2;

  return (
    <div className="lamp-row" data-ignite={ignite === undefined ? undefined : ""}>
      {Array.from({ length: n }, (_, i) => {
        const tm = timing[i % timing.length];
        const isBrass = brassCentre && i === mid;
        const spec = isBrass ? brass : clay;
        // centre lamp first, then outwards on both sides
        const order = Math.round(Math.abs(i - mid));
        return (
          <div
            key={i}
            className={isBrass ? "lamp lamp-brass" : "lamp"}
            style={{
              left: startGap + step / 2 + i * step - spec.width / 2,
              width: spec.width,
              ["--fw" as string]: `${spec.fw.toFixed(1)}px`,
              ["--flicker" as string]: `${tm.flicker.toFixed(2)}s`,
              ["--glow" as string]: `${tm.glow.toFixed(2)}s`,
              ["--flicker-delay" as string]: `${tm.delay.toFixed(2)}s`,
              ["--lean" as string]: `${(tm.lean * 2).toFixed(2)}deg`,
              ["--ignite" as string]: `${((ignite ?? 0) + order * 0.32).toFixed(2)}s`,
            }}
          >
            <div className="lamp-body">
              {isBrass ? (
                <ThemeArt theme={theme} name="brass-pahana" paused={paused} fallback={<BrassPahana id={`${theme}-brass`} />} />
              ) : (
                <ThemeArt theme={theme} name="pahana" paused={paused} fallback={<Pahana id={`${theme}-lamp-${i}`} />} />
              )}
            </div>
            {spec.flames.map((at, k) => (
              <span
                key={k}
                className="lamp-flame"
                style={{ left: `${at.x}%`, top: `${at.y}%`, ["--flicker-delay" as string]: `${(tm.delay - k * 0.7).toFixed(2)}s` }}
              >
                <span className="lamp-halo" />
                <svg className="lamp-fire" viewBox="0 0 20 44" aria-hidden>
                  <path d="M10 43C3 39 2 30 5.5 21 7.5 15 9 8 10 1c1.6 7 3.4 13.5 5 20 3.4 9 2 18-5 22Z" fill="url(#lamp-fire-grad)" />
                  <path d="M10 42c-3.2-2-3.6-7-1.6-12.5.6-2 1.2-4.5 1.6-7 .6 2.5 1.2 5 1.8 7 2 5.5 1.6 10.5-1.8 12.5Z" fill="#fffbe8" opacity=".92" />
                </svg>
              </span>
            ))}
          </div>
        );
      })}
      {/* one shared gradient for every flame */}
      <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="lamp-fire-grad" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ff7a18" />
            <stop offset=".4" stopColor="#ffb534" />
            <stop offset=".8" stopColor="#ffe08a" />
            <stop offset="1" stopColor="#fff3c8" stopOpacity=".6" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
