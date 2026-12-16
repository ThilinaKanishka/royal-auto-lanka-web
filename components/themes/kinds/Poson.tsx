"use client";

import { useEffect, useRef } from "react";
import type { Intensity } from "@/lib/themes";
import type { AnimProps } from "../engine";
import { ThemeArt } from "../assets";
import { FullMoon, Mihintale, PosonLantern } from "../art/poson";
import Lanterns, { type LanternKind } from "./Lanterns";
import Petals from "./Petals";
import CornerLotus from "./CornerLotus";
import LampRow from "./LampRow";
import "./poson.css";

/**
 * Poson: a full moon rising softly with a breathing glow, Mihintale faded
 * along the bottom with a slow parallax, white lanterns lowering in, a row of
 * clay lamps around a brass lamp lighting from the centre, a few lotus petals
 * and a small lotus. Calm, silent, never an image of the Buddha. The dansala
 * details are shown in the banner.
 *
 * Opening order: moon (0 s) → lanterns (1.2 s) → lamps (3.6 s) → petals.
 */

const LANTERN: LanternKind = { asset: "poson-lantern", seam: [58, 59], width: 60, glow: "rgb(255 236 200 / 0.55)", fallback: (id) => <PosonLantern id={id} /> };
const LANTERNS: Record<Intensity, number> = { low: 3, medium: 4, high: 5 };
const DROP_AT = 1.2;
const IGNITE_AT = 3.6;

export default function Poson({ intensity, mobile, paused }: AnimProps) {
  const count = mobile ? 2 : LANTERNS[intensity];
  return (
    <>
      <div className="ps-sky" />
      <div className="ps-moon">
        <span className="ps-halo" />
        <ThemeArt theme="poson" name="moon" paused={paused} fallback={<FullMoon />} />
      </div>
      <Hill paused={paused} />
      {/* kept left of the moon (upper right) */}
      <Lanterns
        key={`${mobile}-${intensity}`}
        theme="poson"
        kinds={Array.from({ length: count }, () => LANTERN)}
        spots={mobile ? [8, 28] : undefined}
        spread={[4, 76]}
        dropAt={DROP_AT}
        mobile={mobile}
        paused={paused}
      />
      {!mobile && <CornerLotus theme="poson" side="right" height={84} fadeAt={2} paused={paused} />}
      <div className="ps-in" style={{ ["--in" as string]: "4.4s", ["--in-dur" as string]: "3s" }}>
        <Petals theme="poson" base={8} intensity={intensity} mobile={mobile} paused={paused} />
      </div>
      {/* fewer lamps than Vesak, with the brass lamp in the middle */}
      <LampRow
        theme="poson"
        intensity={intensity === "high" ? "medium" : "low"}
        mobile={mobile}
        paused={paused}
        ignite={IGNITE_AT}
        brassCentre
        endGap={mobile ? undefined : 230}
      />
    </>
  );
}

/** Mihintale, faded, sinking a little as the page scrolls (slow parallax). Hidden on small phones by CSS. */
function Hill({ paused }: { paused: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node || paused) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      node.style.transform = `translate3d(0, ${Math.min(window.scrollY * 0.05, 40).toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, [paused]);
  return (
    <div className="ps-hill">
      <div ref={el} className="ps-hill-move">
        <ThemeArt theme="poson" name="mihintale" paused={paused} fallback={<Mihintale />} />
      </div>
    </div>
  );
}
