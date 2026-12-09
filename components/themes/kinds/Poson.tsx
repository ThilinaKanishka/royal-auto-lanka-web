"use client";

import type { AnimProps } from "../engine";
import { ThemeArt } from "../assets";
import { FullMoon, Mihintale } from "../art/poson";
import LampRow from "./LampRow";
import "./poson.css";

/**
 * Poson: a full moon with a soft glow, Mihintale in silhouette and a row of
 * clay lamps. Calmer and simpler than Vesak; silent; never an image of the Buddha.
 * The dansala details are shown in the banner.
 */
export default function Poson({ intensity, mobile, paused }: AnimProps) {
  return (
    <>
      <div className="ps-sky" />
      <div className="ps-moon">
        <span className="ps-halo" />
        <ThemeArt theme="poson" name="moon" paused={paused} fallback={<FullMoon />} />
      </div>
      <div className="ps-hill">
        <ThemeArt theme="poson" name="mihintale" paused={paused} fallback={<Mihintale />} />
      </div>
      {/* fewer lamps than Vesak */}
      <LampRow theme="poson" intensity={intensity === "high" ? "medium" : "low"} mobile={mobile} paused={paused} />
    </>
  );
}
