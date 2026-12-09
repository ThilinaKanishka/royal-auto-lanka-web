"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Intensity } from "@/lib/themes";
import { particleCount, rand, useCanvasScene, type AnimProps, type Size } from "../engine";
import { ThemeArt, useAssetImage, useAssetImageOr } from "../assets";
import { ChristmasTree, Ornament, SantaHat, SLEIGH_SVG, SUV_SVG } from "../art/christmas";
import "./christmas.css";

/**
 * Christmas: soft snow, Santa's sleigh about once a minute, an SUV driving
 * along the bottom every 40–60 s, swinging ornaments, a small tree, fairy
 * lights and snow on the navbar, snow on the home page vehicle cards and a
 * Santa hat on the logo. Everything fades in when the page opens.
 */
export default function Christmas({ intensity, mobile, paused }: AnimProps) {
  // Turns on the CSS-only snow caps (navbar and home page vehicle cards)
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.xmasDeco = "";
    return () => {
      delete html.dataset.xmasDeco;
    };
  }, []);

  return (
    <>
      {!mobile && <Tree />}
      <div className="xmas-in" style={{ ["--in" as string]: "0s" }}>
        <Sky intensity={intensity} mobile={mobile} paused={paused} />
      </div>
      <Ornaments intensity={intensity} mobile={mobile} />
      <FairyLights mobile={mobile} />
      <Hat paused={paused} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Sprites (drawn once, stamped many times: cheap at 60fps)
// ---------------------------------------------------------------------------

function flakeSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.45, "rgba(255,255,255,0.75)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return c;
}

/** A small four-pointed sparkle with a warm glow. */
function sparkleSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 48;
  const g = c.getContext("2d")!;
  const glow = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  glow.addColorStop(0, "rgba(255,240,200,0.9)");
  glow.addColorStop(0.3, "rgba(242,193,78,0.35)");
  glow.addColorStop(1, "rgba(242,193,78,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 48, 48);
  g.fillStyle = "#fffbe8";
  g.beginPath();
  g.moveTo(24, 6);
  g.quadraticCurveTo(26, 22, 42, 24);
  g.quadraticCurveTo(26, 26, 24, 42);
  g.quadraticCurveTo(22, 26, 6, 24);
  g.quadraticCurveTo(22, 22, 24, 6);
  g.fill();
  return c;
}

// ---------------------------------------------------------------------------
// The sky canvas: snow, sleigh with a star trail, SUV kicking up snow
// ---------------------------------------------------------------------------

type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; a: number };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; g: number };
type Trip = { start: number; dur: number; w: number; h: number; y: number; amp: number };

const TRAIL_RATE: Record<Intensity, number> = { low: 18, medium: 28, high: 40 };

function navbarBottom() {
  return document.querySelector('[data-season-anchor="navbar"]')?.getBoundingClientRect().bottom ?? 80;
}

function Sky({ intensity, mobile, paused }: Pick<AnimProps, "intensity" | "mobile" | "paused">) {
  const flakeImage = useAssetImage("christmas", "snowflake");
  const flakeRef = useRef(flakeImage);
  useEffect(() => {
    flakeRef.current = flakeImage;
  }, [flakeImage]);
  const sleighRef = useAssetImageOr("christmas", "santa-sleigh", SLEIGH_SVG);
  const suvRef = useAssetImageOr("christmas", "christmas-suv", SUV_SVG);

  const count = particleCount(110, intensity, mobile);
  const trailRate = TRAIL_RATE[intensity] * (mobile ? 0.5 : 1);
  const kickRate = mobile ? 9 : 18;

  const ref = useCanvasScene(paused, mobile, (size) => {
    const flakeSp = flakeSprite();
    const sparkSp = sparkleSprite();
    const make = (s: Size, anywhere: boolean): Flake => {
      const r = rand(1, 3.4);
      return { x: rand(0, s.w), y: anywhere ? rand(-s.h, s.h) : rand(-40, -5), r, vy: 18 + r * 13 + rand(0, 10), sway: rand(0.4, 1.1), phase: rand(0, 6.3), a: rand(0.45, 0.9) };
    };
    const flakes = Array.from({ length: count }, () => make(size, true));
    const sparks: Spark[] = [];
    const kicks: Spark[] = [];
    let sleigh: Trip | null = null;
    let suv: Trip | null = null;
    // scene time only runs while the tab is visible, so these pause too
    let nextSleigh = 6;
    let nextSuv = 18;
    let trailDebt = 0;
    let kickDebt = 0;

    const drawFlake = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
      const img = flakeRef.current;
      const d = img ? r * 4 : r * 3.2;
      ctx.drawImage(img ?? flakeSp, x - d / 2, y - d / 2, d, d);
    };

    return {
      frame(ctx, dt, t, s) {
        // --- snow ---
        for (const f of flakes) {
          f.y += f.vy * dt;
          f.x += Math.sin(t * f.sway + f.phase) * 14 * dt;
          if (f.y > s.h + 8 || f.x < -10 || f.x > s.w + 10) Object.assign(f, make(s, false));
          ctx.globalAlpha = f.a;
          drawFlake(ctx, f.x, f.y, f.r);
        }

        // --- SUV along the very bottom, left to right ---
        const suvImg = suvRef.current;
        if (!suv && t >= nextSuv && suvImg) {
          const w = mobile ? 96 : 150;
          suv = { start: t, dur: mobile ? 11 : 16, w, h: (w * suvImg.naturalHeight) / suvImg.naturalWidth, y: 0, amp: 0 };
        }
        if (suv && suvImg) {
          const p = (t - suv.start) / suv.dur;
          if (p >= 1) {
            suv = null;
            nextSuv = t + rand(40, 60);
          } else {
            const x = -suv.w + p * (s.w + suv.w * 2);
            const bounce = Math.abs(Math.sin(t * 7)) * (mobile ? 1.4 : 2.2);
            const y = s.h - suv.h - 3 - bounce;
            // snow kicked up behind the rear wheel
            kickDebt += kickRate * dt;
            while (kickDebt >= 1 && kicks.length < 60) {
              kickDebt -= 1;
              kicks.push({ x: x + suv.w * 0.2, y: s.h - 6, vx: rand(-80, -25), vy: rand(-120, -50), age: 0, life: rand(0.6, 1.1), size: rand(1.8, 3.4), g: 230 });
            }
            ctx.globalAlpha = 1;
            ctx.save();
            ctx.translate(x + suv.w / 2, y + suv.h);
            ctx.rotate(Math.sin(t * 7) * 0.012);
            ctx.drawImage(suvImg, -suv.w / 2, -suv.h, suv.w, suv.h);
            ctx.restore();
          }
        }
        for (let i = kicks.length - 1; i >= 0; i--) {
          const k = kicks[i];
          k.age += dt;
          if (k.age >= k.life) {
            kicks.splice(i, 1);
            continue;
          }
          k.vy += k.g * dt;
          k.x += k.vx * dt;
          k.y += k.vy * dt;
          ctx.globalAlpha = 0.85 * (1 - k.age / k.life);
          drawFlake(ctx, k.x, k.y, k.size);
        }

        // --- Santa's sleigh across the top part, on a gentle wave ---
        const sleighImg = sleighRef.current;
        if (!sleigh && t >= nextSleigh && sleighImg) {
          const w = mobile ? 140 : 230;
          const h = (w * sleighImg.naturalHeight) / sleighImg.naturalWidth;
          const top = navbarBottom() + 16;
          sleigh = { start: t, dur: mobile ? 8 : 12, w, h, y: top + rand(0, Math.max(10, s.h * 0.12)), amp: mobile ? 9 : 16 };
        }
        if (sleigh && sleighImg) {
          const p = (t - sleigh.start) / sleigh.dur;
          if (p >= 1) {
            sleigh = null;
            nextSleigh = t + rand(55, 65);
          } else {
            const span = s.w + sleigh.w * 2;
            const x = -sleigh.w + p * span;
            const wave = Math.PI * 2 * 1.25;
            const y = sleigh.y + Math.sin(p * wave) * sleigh.amp;
            // tilt with the wave
            const slope = (Math.cos(p * wave) * wave * sleigh.amp) / span;
            // stars from behind the sleigh (its left end, the image faces right)
            trailDebt += trailRate * dt;
            while (trailDebt >= 1 && sparks.length < 90) {
              trailDebt -= 1;
              sparks.push({ x: x + sleigh.w * 0.06, y: y + sleigh.h * rand(0.45, 0.8), vx: rand(-30, -8), vy: rand(-6, 14), age: 0, life: rand(0.8, 1.4), size: rand(10, 20), g: 0 });
            }
            ctx.globalAlpha = 1;
            ctx.save();
            ctx.translate(x + sleigh.w / 2, y + sleigh.h / 2);
            ctx.rotate(Math.atan(slope) * 0.7);
            ctx.drawImage(sleighImg, -sleigh.w / 2, -sleigh.h / 2, sleigh.w, sleigh.h);
            ctx.restore();
          }
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.age += dt;
          if (sp.age >= sp.life) {
            sparks.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          const left = 1 - sp.age / sp.life;
          ctx.globalAlpha = Math.min(1, left * 1.3) * (0.75 + 0.25 * Math.sin(sp.age * 18 + sp.size));
          const d = sp.size * (0.5 + 0.5 * left);
          ctx.drawImage(sparkSp, sp.x - d / 2, sp.y - d / 2, d, d);
        }
        ctx.globalAlpha = 1;
      },
    };
  });
  return <canvas ref={ref} />;
}

// ---------------------------------------------------------------------------
// Ornaments hanging from the top edge, swinging like pendulums
// ---------------------------------------------------------------------------

const ORNAMENT_COUNT: Record<Intensity, number> = { low: 5, medium: 6, high: 7 };
// Left-to-right spots. On phones only the ones at the edges stay (`phone`).
const SPOTS = [
  { left: 4, phone: true },
  { left: 16, phone: false },
  { left: 29, phone: false },
  { left: 71, phone: false },
  { left: 84, phone: true },
  { left: 95.5, phone: true },
  { left: 42, phone: false },
];
const COLOURS = ["red", "gold", "silver"] as const;

function Ornaments({ intensity, mobile }: { intensity: Intensity; mobile: boolean }) {
  const [swings] = useState(() =>
    SPOTS.map((_, i) => ({
      len: [30, 95, 55, 115, 45, 75, 20][i] + rand(0, 12),
      dur: rand(3.2, 5),
      delay: -rand(0, 5),
      amp: rand(4, 7),
      shineEvery: rand(6, 10),
      shineDelay: rand(0, 6),
    })),
  );
  const spots = SPOTS.slice(0, ORNAMENT_COUNT[intensity]);

  return (
    <>
      {spots.map((spot, i) => {
        if (mobile && !spot.phone) return null;
        const sw = swings[i];
        const colour = COLOURS[i % 3];
        return (
          <div key={i} className="xmas-in xmas-orn-wrap" style={{ left: `${spot.left}%`, ["--in" as string]: `${0.2 + i * 0.15}s` }}>
            <div
              className="xmas-orn"
              style={{
                ["--len" as string]: `${Math.round(mobile ? sw.len * 0.7 : sw.len)}px`,
                ["--dur" as string]: `${sw.dur.toFixed(2)}s`,
                ["--delay" as string]: `${sw.delay.toFixed(2)}s`,
                ["--amp" as string]: `${sw.amp.toFixed(1)}deg`,
              }}
            >
              <div className="xmas-orn-string" />
              <div className="xmas-orn-ball">
                <ThemeArt theme="christmas" name={`ornament-${colour}`} fallback={<Ornament colour={colour} />} />
                <span className="xmas-orn-shine" style={{ ["--shine" as string]: `${sw.shineEvery.toFixed(1)}s`, ["--shine-delay" as string]: `${sw.shineDelay.toFixed(1)}s` }} />
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------------------
// Small tree in the bottom-right corner (desktop only), left of the WhatsApp button
// ---------------------------------------------------------------------------

// Lights placed inside the tree's outline (percent of the image box)
const TREE_LIGHTS = [
  [50, 22], [42, 33], [58, 36], [36, 47], [53, 50], [66, 46], [30, 61], [45, 64], [61, 63], [72, 59], [26, 75], [40, 78], [56, 77], [70, 74],
];
const TREE_LIGHT_COLOURS = ["#fff1d0", "#e0414b", "#f2d39b", "#fff1d0", "#d4a94f"];

function Tree() {
  return (
    <div className="xmas-in xmas-tree" style={{ ["--in" as string]: "0.8s" }}>
      <span className="xmas-tree-star" />
      <ThemeArt theme="christmas" name="christmas-tree" fallback={<ChristmasTree />} />
      {TREE_LIGHTS.map(([x, y], i) => (
        <span
          key={i}
          className="xmas-tree-light"
          style={{ left: `${x}%`, top: `${y}%`, ["--bulb" as string]: TREE_LIGHT_COLOURS[i % TREE_LIGHT_COLOURS.length], animationDelay: `${((i * 0.37) % 2.4).toFixed(2)}s` }}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Fairy lights (with a snow cap) along the top of the navbar
// ---------------------------------------------------------------------------

const BULB_COLOURS = ["#e0414b", "#f2d39b", "#fff1d0", "#e0414b", "#d4a94f"];
const STEP_S = 0.22; // one bulb lights up after another

function useAnchorWidth(anchor: HTMLElement | null) {
  const [width, setWidth] = useState(() => anchor?.clientWidth ?? 0);
  useEffect(() => {
    if (!anchor) return;
    const ro = new ResizeObserver(() => setWidth(anchor.clientWidth));
    ro.observe(anchor);
    return () => ro.disconnect();
  }, [anchor]);
  return width;
}

function FairyLights({ mobile }: { mobile: boolean }) {
  const [anchor] = useState(() => document.querySelector<HTMLElement>('[data-season-anchor="navbar"]'));
  const width = useAnchorWidth(anchor);
  if (!anchor || width < 100) return null;

  const gap = mobile ? 34 : 46;
  const n = Math.max(6, Math.floor(width / gap));
  const step = width / n;
  const xs = Array.from({ length: n }, (_, i) => step / 2 + i * step);
  // the wire droops between bulbs
  const wire = xs.reduce((d, x, i) => d + (i === 0 ? `M0 2 Q${x / 2} 6 ${x} 7` : ` Q${x - step / 2} 11 ${x} 7`), "") + ` Q${width - step / 4} 6 ${width} 2`;
  const cycle = `${(n * STEP_S).toFixed(2)}s`;

  return createPortal(
    <div className="season-deco xmas-in xmas-navbar-deco" style={{ ["--in" as string]: "0.3s" }} aria-hidden>
      <div className="xmas-lights">
        <svg viewBox={`0 0 ${width} 18`} preserveAspectRatio="none">
          <path d={wire} fill="none" stroke="#3b4246" strokeWidth="1.2" />
        </svg>
        {xs.map((x, i) => (
          <span
            key={i}
            className="xmas-bulb"
            style={{ left: x, top: 8, ["--bulb" as string]: BULB_COLOURS[i % BULB_COLOURS.length], ["--cycle" as string]: cycle, ["--delay" as string]: `${(i * STEP_S).toFixed(2)}s` }}
          />
        ))}
      </div>
      <div className="xmas-snowcap xmas-snowcap-nav" />
    </div>,
    anchor,
  );
}

// ---------------------------------------------------------------------------
// Santa hat on the navbar logo
// ---------------------------------------------------------------------------

function Hat({ paused }: { paused: boolean }) {
  const [anchor] = useState(() => document.querySelector<HTMLElement>('[data-season-anchor="logo"]'));
  if (!anchor) return null;
  return createPortal(
    <span className="season-deco xmas-in" style={{ ["--in" as string]: "0.5s" }} aria-hidden>
      <ThemeArt theme="christmas" name="santa-hat" className="xmas-hat" paused={paused} fallback={<SantaHat className="xmas-hat" />} />
    </span>,
    anchor,
  );
}

