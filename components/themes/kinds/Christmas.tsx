"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { particleCount, rand, useCanvasScene, type AnimProps, type Size } from "../engine";
import { ThemeArt, useAssetImage } from "../assets";
import { SantaHat } from "../art/christmas";
import "./christmas.css";

/** Christmas: soft snow, fairy lights along the navbar, a Santa hat on the logo. */
export default function Christmas({ intensity, mobile, paused }: AnimProps) {
  return (
    <>
      <Snow intensity={intensity} mobile={mobile} paused={paused} />
      <FairyLights mobile={mobile} />
      <Hat paused={paused} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Snow
// ---------------------------------------------------------------------------

type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number; a: number };

/** A soft round flake drawn once and reused (cheap to stamp many times). */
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

function Snow({ intensity, mobile, paused }: Pick<AnimProps, "intensity" | "mobile" | "paused">) {
  const image = useAssetImage("christmas", "snowflake");
  const imageRef = useRef(image);
  useEffect(() => {
    imageRef.current = image;
  }, [image]);
  const count = particleCount(110, intensity, mobile);

  const ref = useCanvasScene(paused, mobile, (size) => {
    const sprite = flakeSprite();
    const make = (s: Size, anywhere: boolean): Flake => {
      const r = rand(1, 3.4);
      return { x: rand(0, s.w), y: anywhere ? rand(-s.h, s.h) : rand(-40, -5), r, vy: 18 + r * 13 + rand(0, 10), sway: rand(0.4, 1.1), phase: rand(0, 6.3), a: rand(0.45, 0.9) };
    };
    const flakes = Array.from({ length: count }, () => make(size, true));
    return {
      frame(ctx, dt, t, s) {
        const img = imageRef.current;
        for (const f of flakes) {
          f.y += f.vy * dt;
          f.x += Math.sin(t * f.sway + f.phase) * 14 * dt;
          if (f.y > s.h + 8 || f.x < -10 || f.x > s.w + 10) Object.assign(f, make(s, false));
          ctx.globalAlpha = f.a;
          if (img) {
            const d = f.r * 4;
            ctx.drawImage(img, f.x - d / 2, f.y - d / 2, d, d);
          } else {
            const d = f.r * 3.2;
            ctx.drawImage(sprite, f.x - d / 2, f.y - d / 2, d, d);
          }
        }
        ctx.globalAlpha = 1;
      },
    };
  });
  return <canvas ref={ref} />;
}

// ---------------------------------------------------------------------------
// Fairy lights along the top of the navbar
// ---------------------------------------------------------------------------

const BULB_COLOURS = ["#e0414b", "#f2d39b", "#fff1d0", "#e0414b", "#d4a94f"];
const STEP_S = 0.22; // one bulb lights up after another

function FairyLights({ mobile }: { mobile: boolean }) {
  const [anchor] = useState(() => document.querySelector<HTMLElement>('[data-season-anchor="navbar"]'));
  const [width, setWidth] = useState(() => anchor?.clientWidth ?? 0);
  useEffect(() => {
    if (!anchor) return;
    const ro = new ResizeObserver(() => setWidth(anchor.clientWidth));
    ro.observe(anchor);
    return () => ro.disconnect();
  }, [anchor]);
  if (!anchor || width < 100) return null;

  const gap = mobile ? 34 : 46;
  const n = Math.max(6, Math.floor(width / gap));
  const step = width / n;
  const xs = Array.from({ length: n }, (_, i) => step / 2 + i * step);
  // the wire droops between bulbs
  const wire = xs.reduce((d, x, i) => d + (i === 0 ? `M0 2 Q${x / 2} 6 ${x} 7` : ` Q${x - step / 2} 11 ${x} 7`), "") + ` Q${width - step / 4} 6 ${width} 2`;
  const cycle = `${(n * STEP_S).toFixed(2)}s`;

  return createPortal(
    <div className="season-deco xmas-lights" aria-hidden>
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
    <span className="season-deco" aria-hidden>
      <ThemeArt theme="christmas" name="santa-hat" className="xmas-hat" paused={paused} fallback={<SantaHat className="xmas-hat" />} />
    </span>,
    anchor,
  );
}
