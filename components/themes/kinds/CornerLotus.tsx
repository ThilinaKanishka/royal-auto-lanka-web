"use client";

import { ThemeArt } from "../assets";
import { LotusArt } from "../art/vesak";
import "./lanterns.css";

/** A lotus in a bottom corner with a soft glow and a slow sway (desktop only; the caller hides it on phones). */
export default function CornerLotus({ theme, side, height, fadeAt = 0.6, paused }: { theme: string; side: "left" | "right"; height: number; fadeAt?: number; paused: boolean }) {
  return (
    <div className="corner-lotus" data-side={side} style={{ ["--lh" as string]: `${height}px`, ["--lotus-in" as string]: `${fadeAt}s` }}>
      <span className="corner-lotus-glow" />
      <div className="corner-lotus-sway">
        <ThemeArt theme={theme} name="lotus" paused={paused} fallback={<LotusArt />} />
      </div>
    </div>
  );
}
