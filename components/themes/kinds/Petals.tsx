"use client";

import { useEffect, useRef } from "react";
import type { Intensity } from "@/lib/themes";
import { particleCount, rand, useCanvasScene } from "../engine";
import { useAssetImage } from "../assets";
import { PETAL_SVGS } from "../art/vesak";

/**
 * Lotus petals drifting down very slowly in three depth layers (Vesak and
 * Poson). Uses /public/themes/<theme>/lotus-petal.* when there is one,
 * otherwise soft pink and white petals drawn in SVG. Sparse and calm.
 */

type Layer = { share: number; size: [number, number]; speed: [number, number]; alpha: number; blur: number; drift: number; spin: number };
/** far: small, faint, soft · mid · near: larger, clearer, a little faster. size = the petal's longest side in px */
const LAYERS: Layer[] = [
  { share: 0.4, size: [13, 18], speed: [7, 11], alpha: 0.45, blur: 1.3, drift: 0.5, spin: 0.18 },
  { share: 0.35, size: [20, 27], speed: [10, 15], alpha: 0.7, blur: 0.5, drift: 0.75, spin: 0.24 },
  { share: 0.25, size: [30, 38], speed: [14, 20], alpha: 0.88, blur: 0, drift: 1, spin: 0.3 },
];

type Petal = { layer: number; src: number; x: number; y: number; size: number; vy: number; rot: number; vr: number; sway: number; phase: number; tilt: number };
type Sprite = { canvas: HTMLCanvasElement; w: number; h: number; pad: number };

/** The petal pre-drawn per layer, already blurred for the far ones (blurring every frame would be slow). */
function layerSprite(img: CanvasImageSource, w: number, h: number, longest: number, blur: number): Sprite {
  const scale = (longest * 2) / Math.max(w, h); // 2× for sharp phone screens
  const pad = Math.ceil(blur * 4);
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * scale) + pad * 2;
  c.height = Math.ceil(h * scale) + pad * 2;
  const g = c.getContext("2d")!;
  if (blur > 0) g.filter = `blur(${blur * 2}px)`;
  g.drawImage(img, pad, pad, w * scale, h * scale);
  // drawn size relative to `longest`, and pad in the same units
  return { canvas: c, w: (w * scale) / (longest * 2), h: (h * scale) / (longest * 2), pad: pad / (longest * 2) };
}

/** A very light breeze that slowly changes (px/s). */
const breeze = (t: number) => 4 * Math.sin(t * 0.07) + 2 * Math.sin(t * 0.19 + 2) + 1.5;

export default function Petals({ theme, base = 10, intensity, mobile, paused }: { theme: string; base?: number; intensity: Intensity; mobile: boolean; paused: boolean }) {
  const image = useAssetImage(theme, "lotus-petal");
  const imageRef = useRef(image);
  useEffect(() => {
    imageRef.current = image;
  }, [image]);
  const count = particleCount(base, intensity, mobile);

  const ref = useCanvasScene(paused, mobile, (size) => {
    const svgs = PETAL_SVGS.map((svg) => {
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      return img;
    });
    let builtFor: HTMLImageElement | null | undefined;
    let sprites: Sprite[][] = []; // [source][layer]
    const build = (img: HTMLImageElement | null) => {
      if (img) {
        sprites = [LAYERS.map((l) => layerSprite(img, img.naturalWidth, img.naturalHeight, l.size[1], l.blur))];
      } else {
        if (!svgs.every((i) => i.complete && i.naturalWidth)) return;
        sprites = svgs.map((s) => LAYERS.map((l) => layerSprite(s, 40, 70, l.size[1], l.blur)));
      }
      builtFor = img;
    };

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
        const img = imageRef.current;
        if (builtFor === undefined || img !== builtFor) build(img);
        if (!sprites.length) return;
        const b = breeze(t);
        for (const p of petals) {
          const l = LAYERS[p.layer];
          p.y += p.vy * dt;
          p.x += (Math.sin(t * p.sway + p.phase) * 10 + b) * l.drift * dt;
          p.rot += p.vr * dt;
          if (p.y > s.h + 40 || p.x > s.w + 50 || p.x < -50) Object.assign(p, make(p.layer, false));
          const sp = sprites[p.src % sprites.length][p.layer];
          const w = sp.w * p.size;
          const h = sp.h * p.size;
          const pad = sp.pad * p.size;
          // a slow turn in the air: one axis narrows and widens
          const turn = 0.45 + 0.55 * Math.abs(Math.cos(t * 0.35 + p.tilt));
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
