"use client";

import { useState } from "react";
import type { Intensity } from "@/lib/themes";
import { rand, type AnimProps } from "../engine";
import { ThemeArt } from "../assets";
import { LANTERN_COLOURS, OctagonLantern, StarLantern } from "../art/vesak";
import LampRow from "./LampRow";
import "./vesak.css";

const LANTERNS: Record<Intensity, number> = { low: 4, medium: 6, high: 8 };

/**
 * Vesak: lanterns (vesak kudu) swaying slowly from the top, a row of clay
 * lamps with gently moving flames, and a warm golden glow. Calm, silent,
 * no flashing, never any image of the Buddha.
 */
export default function Vesak({ intensity, mobile, paused }: AnimProps) {
  const count = Math.max(2, Math.round(LANTERNS[intensity] * (mobile ? 0.5 : 1)));
  const [lanterns] = useState(() =>
    Array.from({ length: count }, (_, i) => {
      // spread across the width, keeping clear of the very edges
      const left = ((i + 0.5) / count) * 100 + rand(-3, 3);
      return {
        left,
        shape: i % 3 === 1 ? ("star" as const) : ("octagon" as const),
        colours: LANTERN_COLOURS[i % LANTERN_COLOURS.length],
        // lanterns hang below the navbar at different heights
        len: (mobile ? 70 : 90) + (i % 2 ? rand(40, 90) : rand(0, 40)),
        width: (mobile ? 44 : 62) * rand(0.85, 1.1),
        dur: rand(6, 9),
        delay: -rand(0, 8),
        amp: rand(1.8, 3.2),
      };
    }),
  );

  return (
    <>
      <div className="vk-glow" />
      {lanterns.map((l, i) => (
        <div
          key={i}
          className="vk-lantern"
          style={{
            left: `${l.left}%`,
            ["--w" as string]: `${l.width.toFixed(0)}px`,
            ["--len" as string]: `${l.len.toFixed(0)}px`,
            ["--dur" as string]: `${l.dur.toFixed(2)}s`,
            ["--delay" as string]: `${l.delay.toFixed(2)}s`,
            ["--amp" as string]: `${l.amp.toFixed(2)}deg`,
            ["--halo" as string]: `color-mix(in srgb, ${l.colours.paper} 55%, transparent)`,
          }}
        >
          <div className="vk-string" />
          <div className="vk-body">
            <span className="vk-halo" />
            {l.shape === "star" ? (
              <ThemeArt theme="vesak" name="lantern-star" paused={paused} fallback={<StarLantern c={l.colours} id={`vk-${i}`} />} />
            ) : (
              <ThemeArt theme="vesak" name="lantern-octagon" paused={paused} fallback={<OctagonLantern c={l.colours} id={`vk-${i}`} />} />
            )}
          </div>
        </div>
      ))}
      <LampRow theme="vesak" intensity={intensity} mobile={mobile} paused={paused} />
    </>
  );
}
