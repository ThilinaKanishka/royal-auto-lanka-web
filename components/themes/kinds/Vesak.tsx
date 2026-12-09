"use client";

import { useState } from "react";
import type { Intensity } from "@/lib/themes";
import { particleCount, rand, useCanvasScene, type AnimProps } from "../engine";
import { ThemeArt, assetUrl } from "../assets";
import { BucketLantern, LANTERN_COLOURS, LotusArt, OctagonLantern, PETAL_SVGS, StarLantern, type LanternColours } from "../art/vesak";
import LampRow from "./LampRow";
import "./vesak.css";

/**
 * Vesak: paper lanterns lowering in and swaying gently from the top, a row of
 * clay lamps lighting up from the centre, a lotus in the corner, a few lotus
 * petals drifting down and a soft golden glow. Calm and slow, silent, no
 * flashing, never any image of the Buddha.
 */

const LANTERNS: Record<Intensity, number> = { low: 5, medium: 6, high: 7 };
/** the lamps start lighting once the lanterns have come down */
const IGNITE_AT = 2.3;

export default function Vesak({ intensity, mobile, paused }: AnimProps) {
  return (
    <>
      <div className="vk-glow" />
      <Lanterns count={mobile ? 3 : LANTERNS[intensity]} mobile={mobile} paused={paused} />
      {!mobile && <Lotus paused={paused} />}
      <div className="vk-in" style={{ ["--in" as string]: "3.2s", ["--in-dur" as string]: "3s" }}>
        <Petals intensity={intensity} mobile={mobile} paused={paused} />
      </div>
      <LampRow theme="vesak" intensity={intensity} mobile={mobile} paused={paused} ignite={IGNITE_AT} startGap={mobile ? 0 : 190} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Lanterns
// ---------------------------------------------------------------------------

type Kind = "octagon" | "star" | "bucket";
type KindInfo = {
  asset: string;
  /** where the paper tails start, as % of the art's height: [owner's image, built-in drawing] */
  seam: [number, number];
  width: number;
  glow: string;
  Fallback: (p: { c: LanternColours; id: string }) => React.ReactNode;
};
const KINDS: Record<Kind, KindInfo> = {
  octagon: { asset: "lantern-octagon", seam: [64, 56], width: 74, glow: "rgb(255 190 110 / 0.6)", Fallback: OctagonLantern },
  star: { asset: "lantern-star", seam: [61, 51], width: 72, glow: "rgb(255 226 150 / 0.55)", Fallback: StarLantern },
  bucket: { asset: "lantern-bucket", seam: [70, 52], width: 62, glow: "rgb(255 205 185 / 0.55)", Fallback: BucketLantern },
};
const ORDER: Kind[] = ["octagon", "star", "bucket", "star", "octagon", "bucket", "octagon"];
/** phones: three small lanterns near the edges, clear of the page's content */
const MOBILE_SPOTS = [7, 21, 92];

function Lanterns({ count, mobile, paused }: { count: number; mobile: boolean; paused: boolean }) {
  const [lanterns] = useState(() =>
    Array.from({ length: count }, (_, i) => {
      const kind = mobile ? (["octagon", "bucket", "star"] as Kind[])[i] : ORDER[i % ORDER.length];
      return {
        kind,
        left: mobile ? MOBILE_SPOTS[i] : ((i + 0.5) / count) * 100 + rand(-2.5, 2.5),
        colours: LANTERN_COLOURS[i % LANTERN_COLOURS.length],
        // different string lengths so they hang at different heights
        len: mobile ? [14, 46, 28][i] + rand(0, 10) : (i % 2 ? rand(55, 110) : rand(8, 45)),
        width: KINDS[kind].width * (mobile ? 0.6 : rand(0.92, 1.08)),
        sway: rand(6.5, 9.5),
        swayDelay: -rand(0, 9),
        amp: rand(1.4, 2.6),
        breathe: rand(4, 6),
        breeze: rand(3.2, 5),
        skew: rand(1.6, 2.8),
        drop: rand(0, 0.45),
      };
    }),
  );

  return (
    <>
      {lanterns.map((l, i) => {
        const info = KINDS[l.kind];
        const seam = info.seam[assetUrl("vesak", info.asset) ? 0 : 1];
        const art = (part: string) => (
          <ThemeArt theme="vesak" name={info.asset} paused={paused} fallback={<info.Fallback c={l.colours} id={`vk-${i}-${part}`} />} />
        );
        return (
          <div
            key={i}
            className="vk-drop"
            style={{
              left: `${l.left}%`,
              ["--w" as string]: `${l.width.toFixed(0)}px`,
              ["--len" as string]: `${l.len.toFixed(0)}px`,
              ["--drop-delay" as string]: `${l.drop.toFixed(2)}s`,
            }}
          >
            <div
              className="vk-lantern"
              style={{
                ["--dur" as string]: `${l.sway.toFixed(2)}s`,
                ["--delay" as string]: `${l.swayDelay.toFixed(2)}s`,
                ["--amp" as string]: `${l.amp.toFixed(2)}deg`,
              }}
            >
              <div className="vk-string" />
              <div
                className="vk-body"
                style={{
                  ["--seam" as string]: `${seam}%`,
                  ["--halo" as string]: info.glow,
                  ["--breathe" as string]: `${l.breathe.toFixed(2)}s`,
                  ["--breeze" as string]: `${l.breeze.toFixed(2)}s`,
                  ["--skew" as string]: `${l.skew.toFixed(2)}deg`,
                }}
              >
                <span className="vk-halo" />
                {/* the art twice: the body stays still, only the tails below the seam move in the breeze */}
                <div className="vk-part vk-top">{art("a")}</div>
                <div className="vk-part vk-tails">{art("b")}</div>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------
// Lotus in the bottom-left corner (desktop only)
// ---------------------------------------------------------------------------

function Lotus({ paused }: { paused: boolean }) {
  return (
    <div className="vk-lotus">
      <span className="vk-lotus-glow" />
      <div className="vk-lotus-sway">
        <ThemeArt theme="vesak" name="lotus" paused={paused} fallback={<LotusArt />} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Lotus petals drifting down in three depth layers (sparse and slow)
// ---------------------------------------------------------------------------

type Layer = { share: number; size: [number, number]; speed: [number, number]; alpha: number; blur: number; drift: number; spin: number };
/** far: small, faint, soft · mid · near: larger, clearer, a little faster */
const LAYERS: Layer[] = [
  { share: 0.4, size: [11, 15], speed: [7, 11], alpha: 0.45, blur: 1.3, drift: 0.5, spin: 0.18 },
  { share: 0.35, size: [17, 23], speed: [10, 15], alpha: 0.7, blur: 0.5, drift: 0.75, spin: 0.24 },
  { share: 0.25, size: [25, 32], speed: [14, 20], alpha: 0.88, blur: 0, drift: 1, spin: 0.3 },
];

type Petal = { layer: number; src: number; x: number; y: number; size: number; vy: number; rot: number; vr: number; sway: number; phase: number; tilt: number };

/** The petal pre-drawn per layer, already blurred for the far ones (blurring every frame would be slow). */
function layerSprite(img: HTMLImageElement, height: number, blur: number) {
  const scale = (height * 2) / 70;
  const pad = Math.ceil(blur * 4);
  const c = document.createElement("canvas");
  c.width = Math.ceil(40 * scale) + pad * 2;
  c.height = Math.ceil(70 * scale) + pad * 2;
  const g = c.getContext("2d")!;
  if (blur > 0) g.filter = `blur(${blur * 2}px)`;
  g.drawImage(img, pad, pad, 40 * scale, 70 * scale);
  return { canvas: c, pad, contentH: 70 * scale };
}

/** A very light breeze that slowly changes (px/s). */
const breeze = (t: number) => 4 * Math.sin(t * 0.07) + 2 * Math.sin(t * 0.19 + 2) + 1.5;

function Petals({ intensity, mobile, paused }: { intensity: Intensity; mobile: boolean; paused: boolean }) {
  const count = particleCount(10, intensity, mobile);

  const ref = useCanvasScene(paused, mobile, (size) => {
    const images = PETAL_SVGS.map((svg) => {
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      return img;
    });
    let sprites: ReturnType<typeof layerSprite>[][] | null = null; // [colour][layer]

    const make = (layer: number, start: boolean): Petal => {
      const l = LAYERS[layer];
      return {
        layer,
        src: Math.random() < 0.55 ? 0 : 1,
        x: rand(-20, size.w + 20),
        // on opening some are already part way down; later ones start above the screen
        y: start ? rand(-0.15, 0.65) * size.h : rand(-60, -25),
        size: rand(l.size[0], l.size[1]) * (mobile ? 0.85 : 1),
        vy: rand(l.speed[0], l.speed[1]),
        rot: rand(0, Math.PI * 2),
        vr: rand(-1, 1) * l.spin,
        sway: rand(0.18, 0.35),
        phase: rand(0, 6.3),
        tilt: rand(0, 6.3),
      };
    };
    const petals: Petal[] = [];
    LAYERS.forEach((l, i) => {
      const n = Math.max(1, Math.round(count * l.share));
      for (let k = 0; k < n; k++) petals.push(make(i, true));
    });

    return {
      resize(s) {
        size = s;
      },
      frame(ctx, dt, t, s) {
        if (!sprites) {
          if (!images.every((i) => i.complete && i.naturalWidth)) return;
          sprites = images.map((img) => LAYERS.map((l) => layerSprite(img, l.size[1], l.blur)));
        }
        const b = breeze(t);
        for (const p of petals) {
          const l = LAYERS[p.layer];
          p.y += p.vy * dt;
          p.x += (Math.sin(t * p.sway + p.phase) * 10 + b) * l.drift * dt;
          p.rot += p.vr * dt;
          if (p.y > s.h + 40 || p.x > s.w + 50 || p.x < -50) Object.assign(p, make(p.layer, false));
          const sp = sprites[p.src][p.layer];
          const h = p.size;
          const w = (h * 40) / 70;
          // a slow turn in the air: one axis narrows and widens
          const turn = 0.45 + 0.55 * Math.abs(Math.cos(t * 0.35 + p.tilt));
          const pad = (sp.pad * h) / sp.contentH;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(turn, 1);
          ctx.globalAlpha = l.alpha;
          ctx.drawImage(sp.canvas, -w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      },
    };
  });
  return <canvas ref={ref} />;
}
