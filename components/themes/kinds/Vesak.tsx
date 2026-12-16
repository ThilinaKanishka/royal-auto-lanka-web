"use client";

import type { Intensity } from "@/lib/themes";
import type { AnimProps } from "../engine";
import { BucketLantern, LANTERN_COLOURS, OctagonLantern, StarLantern } from "../art/vesak";
import Lanterns, { type LanternKind } from "./Lanterns";
import Petals from "./Petals";
import CornerLotus from "./CornerLotus";
import LampRow from "./LampRow";
import "./vesak.css";

/**
 * Vesak: paper lanterns lowering in and swaying gently from the top, a row of
 * clay lamps lighting up from the centre, a lotus in the corner, a few lotus
 * petals drifting down and a soft golden glow. Calm and slow, silent, no
 * flashing, never any image of the Buddha.
 */

const colours = (i: number) => LANTERN_COLOURS[i % LANTERN_COLOURS.length];
const OCTAGON: LanternKind = { asset: "lantern-octagon", seam: [64, 56], width: 74, glow: "rgb(255 190 110 / 0.6)", fallback: (id, i) => <OctagonLantern c={colours(i)} id={id} /> };
const STAR: LanternKind = { asset: "lantern-star", seam: [61, 51], width: 72, glow: "rgb(255 226 150 / 0.55)", fallback: (id, i) => <StarLantern c={colours(i)} id={id} /> };
const BUCKET: LanternKind = { asset: "lantern-bucket", seam: [70, 52], width: 62, glow: "rgb(255 205 185 / 0.55)", fallback: (id, i) => <BucketLantern c={colours(i)} id={id} /> };
const ORDER = [OCTAGON, STAR, BUCKET, STAR, OCTAGON, BUCKET, OCTAGON];
const LANTERNS: Record<Intensity, number> = { low: 5, medium: 6, high: 7 };
/** phones: three small lanterns near the edges, clear of the page's content */
const MOBILE = { kinds: [OCTAGON, BUCKET, STAR], spots: [7, 21, 92] };

/** the lamps start lighting once the lanterns have come down */
const IGNITE_AT = 2.3;

export default function Vesak({ intensity, mobile, paused }: AnimProps) {
  const kinds = mobile ? MOBILE.kinds : ORDER.slice(0, LANTERNS[intensity]);
  return (
    <>
      <div className="vk-glow" />
      <Lanterns key={`${mobile}-${intensity}`} theme="vesak" kinds={kinds} spots={mobile ? MOBILE.spots : undefined} mobile={mobile} paused={paused} />
      {!mobile && <CornerLotus theme="vesak" side="left" height={120} paused={paused} />}
      <div className="vk-in" style={{ ["--in" as string]: "3.2s", ["--in-dur" as string]: "3s" }}>
        <Petals theme="vesak" intensity={intensity} mobile={mobile} paused={paused} />
      </div>
      <LampRow theme="vesak" intensity={intensity} mobile={mobile} paused={paused} ignite={IGNITE_AT} startGap={mobile ? 0 : 190} />
    </>
  );
}
