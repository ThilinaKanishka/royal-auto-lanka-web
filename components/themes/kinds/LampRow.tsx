"use client";

import { useEffect, useState } from "react";
import type { Intensity } from "@/lib/themes";
import { rand } from "../engine";
import { ThemeArt } from "../assets";
import { Pahana } from "../art/lamps";
import "./lamps.css";

const SPACING: Record<Intensity, number> = { low: 150, medium: 105, high: 78 };

/** Clay oil lamps along the bottom of the screen (the WhatsApp corner is left free). */
export default function LampRow({ theme, intensity, mobile, paused }: { theme: string; intensity: Intensity; mobile: boolean; paused: boolean }) {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const usable = width - (mobile ? 84 : 120);
  const n = Math.max(2, Math.floor(usable / (SPACING[intensity] * (mobile ? 1.15 : 1))));
  const step = usable / n;
  const [timing] = useState(() => Array.from({ length: 60 }, () => ({ flicker: rand(2.2, 3.4), glow: rand(3, 4.5), delay: -rand(0, 4) })));

  return (
    <div className="lamp-row">
      {Array.from({ length: n }, (_, i) => {
        const tm = timing[i % timing.length];
        return (
          <div
            key={i}
            className="lamp"
            style={{
              left: step / 2 + i * step - (mobile ? 17 : 23),
              ["--flicker" as string]: `${tm.flicker.toFixed(2)}s`,
              ["--glow" as string]: `${tm.glow.toFixed(2)}s`,
              ["--flicker-delay" as string]: `${tm.delay.toFixed(2)}s`,
            }}
          >
            <ThemeArt theme={theme} name="pahana" paused={paused} fallback={<Pahana id={`${theme}-lamp-${i}`} />} />
          </div>
        );
      })}
    </div>
  );
}
