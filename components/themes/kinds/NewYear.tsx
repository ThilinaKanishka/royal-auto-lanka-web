"use client";

import { newYearClock, type Intensity } from "@/lib/themes";
import { particleCount, rand, useCanvasScene, type AnimProps, type Size } from "../engine";

/**
 * New Year: gold and white confetti tumbles down when the page opens (about
 * 4 s), then a firework bursts in the upper part of the screen every few
 * seconds. On 31 December, at midnight Sri Lanka time, a big burst of
 * fireworks runs for about 10 s (the banner changes to the greeting then too).
 * Everything is drawn on one canvas.
 */
export default function NewYear({ intensity, mobile, paused }: AnimProps) {
  const ref = useCanvasScene(paused, mobile, (size) => createScene(size, intensity, mobile));
  return <canvas ref={ref} />;
}

// ---------------------------------------------------------------------------
// Colours and sprites
// ---------------------------------------------------------------------------

type RGB = readonly [number, number, number];
const GOLD: RGB = [255, 204, 102];
const RED: RGB = [255, 86, 80];
const WHITE: RGB = [255, 247, 234];
const BLUE: RGB = [150, 196, 255];
const FIREWORK_COLOURS = [GOLD, RED, WHITE, BLUE, GOLD] as const; // gold a little more often

/** A soft round glow with a bright core, drawn once per colour and stamped many times. */
function glowSprite([r, g, b]: RGB) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const x = c.getContext("2d")!;
  const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.12, `rgba(${r},${g},${b},0.95)`);
  grad.addColorStop(0.35, `rgba(${r},${g},${b},0.3)`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = grad;
  x.fillRect(0, 0, 64, 64);
  return c;
}

const CONFETTI_GOLD = ["#d4a94f", "#f2c14e", "#ffe08a", "#c9973a"];
const CONFETTI_WHITE = ["#fffaf0", "#f3ede2"];

function darken(hex: string, f: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.round(((n >> s) & 255) * f);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

function navbarBottom() {
  return document.querySelector('[data-season-anchor="navbar"]')?.getBoundingClientRect().bottom ?? 80;
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

type Piece = { x: number; y: number; vy: number; w: number; h: number; rot: number; vr: number; flip: number; vflip: number; sway: number; swayAmp: number; phase: number; front: string; back: string };
type Rocket = { x0: number; y0: number; tx: number; ty: number; age: number; dur: number; big: boolean };
type Particle = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; sprite: HTMLCanvasElement; rgb: RGB; drag: number; g: number; twinkle: boolean; crackle: boolean; streak: boolean };
type Flash = { x: number; y: number; age: number; life: number; r: number; sprite: HTMLCanvasElement };

/** Seconds between fireworks (normal, not the midnight burst). */
const GAP: Record<Intensity, [number, number]> = { low: [4.5, 7], medium: [2.8, 4.6], high: [1.8, 3.2] };
/** How many fireworks may be in the air or bursting at once (normal). */
const AT_ONCE: Record<Intensity, number> = { low: 1, medium: 2, high: 3 };
const FIRST_FIREWORK = 3.2; // after most of the confetti has fallen
const FINALE_SECONDS = 10;

function createScene(start: Size, intensity: Intensity, mobile: boolean) {
  const sprites = new Map<RGB, HTMLCanvasElement>(FIREWORK_COLOURS.map((c) => [c, glowSprite(c)]));
  const trailSprite = glowSprite([255, 220, 160]);
  const sprite = (c: RGB) => sprites.get(c)!;

  // --- confetti: all pieces start above the screen and fall once ---
  const confetti: Piece[] = Array.from({ length: particleCount(150, intensity, mobile) }, () => {
    const colour = Math.random() < 0.7 ? CONFETTI_GOLD[Math.floor(Math.random() * CONFETTI_GOLD.length)] : CONFETTI_WHITE[Math.floor(Math.random() * CONFETTI_WHITE.length)];
    const k = mobile ? 0.85 : 1;
    const strip = Math.random() < 0.25;
    return {
      x: rand(0, start.w),
      y: rand(-start.h * 0.4, -12),
      vy: start.h * rand(0.26, 0.38),
      w: (strip ? rand(3, 4) : rand(6, 10)) * k,
      h: (strip ? rand(10, 14) : rand(3.5, 6)) * k,
      rot: rand(0, Math.PI * 2),
      vr: rand(-3, 3),
      flip: rand(0, Math.PI * 2),
      vflip: rand(4, 9) * (Math.random() < 0.5 ? -1 : 1),
      sway: rand(1.5, 3.2),
      swayAmp: rand(20, 60),
      phase: rand(0, Math.PI * 2),
      front: colour,
      back: darken(colour, 0.68),
    };
  });

  // --- fireworks ---
  const rockets: Rocket[] = [];
  const particles: Particle[] = [];
  const flashes: Flash[] = [];
  const burstTimes: number[] = [];
  const scale = mobile ? 0.55 : 1;
  const burstSize = particleCount(90, intensity, false) * scale;
  const cap = { normal: mobile ? 350 : 900, finale: mobile ? 800 : 2200 };
  let nextLaunch = FIRST_FIREWORK;
  let trailDebt = 0;

  // --- midnight on 31 December ---
  let midnight: number | null = null;
  let finaleUntil = -1;
  let nextClockCheck = 0;

  const launch = (s: Size, big: boolean) => {
    const top = Math.min(navbarBottom() + 40, s.h * 0.3);
    const ty = rand(top, s.h * (big ? 0.5 : 0.42));
    const tx = rand(0.12, 0.88) * s.w;
    rockets.push({ x0: tx + rand(-0.06, 0.06) * s.w, y0: s.h * rand(0.88, 1.02), tx, ty, age: 0, dur: rand(1, 1.45) * (mobile ? 0.9 : 1), big });
  };

  const burst = (x: number, y: number, s: Size, big: boolean, t: number) => {
    burstTimes.push(t);
    const r = Math.min(s.w, s.h) * rand(0.3, 0.4) * (big ? 1.15 : 1) * (mobile ? 1.15 : 1);
    const roll = Math.random();
    const type = roll < 0.55 ? "peony" : roll < 0.72 ? "ring" : "willow";
    const c1 = type === "willow" ? GOLD : FIREWORK_COLOURS[Math.floor(Math.random() * FIREWORK_COLOURS.length)];
    const c2 = type === "peony" && Math.random() < 0.35 ? FIREWORK_COLOURS[Math.floor(Math.random() * FIREWORK_COLOURS.length)] : c1;
    const crackle = type !== "ring" && Math.random() < 0.35;
    const n = Math.round(burstSize * (big ? 1.2 : 1) * (type === "ring" ? 0.6 : 1));
    const room = (finaleUntil > t ? cap.finale : cap.normal) - particles.length;
    const tilt = rand(0, Math.PI);
    for (let i = 0; i < Math.min(n, room); i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.04, 0.04);
      // a sphere of sparks seen from the side: fewer near the middle, more at the edge
      const u = rand(-1, 1);
      const speed = type === "ring" ? r * rand(0.95, 1.02) : r * Math.sqrt(1 - u * u) * rand(0.9, 1.05);
      let vx = Math.cos(a) * speed;
      let vy = Math.sin(a) * speed;
      if (type === "ring") {
        // a tilted ring
        vy *= 0.45;
        [vx, vy] = [vx * Math.cos(tilt) - vy * Math.sin(tilt), vx * Math.sin(tilt) + vy * Math.cos(tilt)];
      }
      const rgb = i % 2 ? c2 : c1;
      const willow = type === "willow";
      particles.push({
        x,
        y,
        vx: vx * 1.8,
        vy: vy * 1.8,
        age: 0,
        life: willow ? rand(2.4, 3.1) : rand(1.3, 2),
        size: (willow ? rand(7, 10) : rand(9, 15)) * (mobile ? 0.8 : 1),
        sprite: sprite(rgb),
        rgb,
        drag: willow ? 1.5 : 1.8,
        g: willow ? 95 : 70,
        twinkle: willow || Math.random() < 0.5,
        crackle,
        streak: true,
      });
    }
    flashes.push({ x, y, age: 0, life: 0.6, r: r * 1.3, sprite: sprite(c1) });
  };

  return {
    frame(ctx: CanvasRenderingContext2D, dt: number, t: number, s: Size) {
      // --- the clock: arm the midnight burst on 31 December, fire it at midnight ---
      if (t >= nextClockCheck) {
        nextClockCheck = t + 0.5;
        const now = Date.now();
        if (midnight === null && finaleUntil < 0) {
          const clock = newYearClock(now);
          if (clock.countdown) midnight = clock.midnight;
        }
        if (midnight !== null && now >= midnight) {
          // skipped if the tab was hidden over midnight and opened much later
          if (now - midnight < 30_000) {
            finaleUntil = t + FINALE_SECONDS;
            nextLaunch = t;
          }
          midnight = null;
        }
      }
      const finale = finaleUntil > t;

      // --- launch new fireworks ---
      while (burstTimes.length && t - burstTimes[0] > 1.8) burstTimes.shift();
      if (t >= nextLaunch) {
        const busy = rockets.length + burstTimes.length;
        if (finale) {
          if (rockets.length < (mobile ? 4 : 8)) launch(s, true);
          nextLaunch = t + (mobile ? rand(0.45, 0.7) : rand(0.22, 0.4));
        } else {
          const max = mobile ? Math.max(1, AT_ONCE[intensity] - 1) : AT_ONCE[intensity];
          if (busy < max) {
            launch(s, false);
            // now and then two at once
            if (busy + 1 < max && Math.random() < 0.2) launch(s, false);
          }
          const [a, b] = GAP[intensity];
          nextLaunch = t + rand(a, b) * (mobile ? 1.35 : 1);
        }
      }

      ctx.globalCompositeOperation = "lighter";

      // --- rockets rising with a trail of sparks ---
      trailDebt += (mobile ? 35 : 60) * dt * rockets.length;
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.age += dt;
        const p = Math.min(1, r.age / r.dur);
        const e = 1 - (1 - p) ** 3; // slows down near the top
        const x = r.x0 + (r.tx - r.x0) * e;
        const y = r.y0 + (r.ty - r.y0) * e;
        if (p >= 1) {
          rockets.splice(i, 1);
          burst(x, y, s, r.big, t);
          continue;
        }
        while (trailDebt >= 1 && particles.length < cap.finale) {
          trailDebt -= 1;
          particles.push({ x: x + rand(-1, 1), y: y + rand(0, 4), vx: rand(-12, 12), vy: rand(10, 40), age: 0, life: rand(0.35, 0.65), size: rand(3, 5.5), sprite: trailSprite, rgb: GOLD, drag: 2, g: 40, twinkle: true, crackle: false, streak: false });
        }
        const fade = Math.min(1, r.age * 4) * (1 - p * 0.3);
        ctx.globalAlpha = 0.9 * fade;
        ctx.drawImage(trailSprite, x - 6, y - 6, 12, 12);
      }
      if (!rockets.length) trailDebt = 0;

      // --- soft glow where a firework bursts ---
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        f.age += dt;
        if (f.age >= f.life) {
          flashes.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = 0.28 * (1 - f.age / f.life) ** 2;
        const d = f.r * 2 * (0.6 + 0.4 * (f.age / f.life));
        ctx.drawImage(f.sprite, f.x - d / 2, f.y - d / 2, d, d);
      }

      // --- sparks: drag, gravity, fading and twinkling at the end ---
      ctx.lineCap = "round";
      for (let i = particles.length - 1; i >= 0; i--) {
        const q = particles[i];
        q.age += dt;
        if (q.age >= q.life) {
          // a few sparkles crackle where a spark burns out
          if (q.crackle && particles.length < cap.normal && Math.random() < 0.6) {
            for (let k = 0; k < 2; k++) particles.push({ x: q.x, y: q.y, vx: rand(-40, 40), vy: rand(-40, 40), age: 0, life: rand(0.15, 0.35), size: rand(4, 7), sprite: sprite(WHITE), rgb: WHITE, drag: 4, g: 20, twinkle: true, crackle: false, streak: false });
          }
          particles.splice(i, 1);
          continue;
        }
        const k = Math.exp(-q.drag * dt);
        q.vx *= k;
        q.vy = q.vy * k + q.g * dt;
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        const p = q.age / q.life;
        let a = (1 - p) ** 1.4;
        if (q.twinkle && p > 0.55) a *= Math.random() < 0.45 ? 0.25 : 1;
        if (a < 0.02) continue;
        if (q.streak) {
          // a short bright streak behind the spark while it moves fast
          ctx.globalAlpha = a * 0.55;
          ctx.strokeStyle = `rgb(${q.rgb[0]},${q.rgb[1]},${q.rgb[2]})`;
          ctx.lineWidth = q.size * 0.14;
          ctx.beginPath();
          ctx.moveTo(q.x - q.vx * 0.06, q.y - q.vy * 0.06);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
        ctx.globalAlpha = a * 0.9;
        const d = q.size * (0.55 + 0.45 * (1 - p));
        ctx.drawImage(q.sprite, q.x - d / 2, q.y - d / 2, d, d);
      }

      // --- confetti, tumbling and fluttering down ---
      ctx.globalCompositeOperation = "source-over";
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.flip += c.vflip * dt;
        c.rot += c.vr * dt;
        const face = Math.cos(c.flip);
        // edge-on pieces fall faster, flat ones float
        c.y += c.vy * (1.15 - 0.35 * Math.abs(face)) * dt;
        c.x += Math.sin(t * c.sway + c.phase) * c.swayAmp * dt;
        if (c.y > s.h + 20) {
          confetti.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = face >= 0 ? c.front : c.back;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(1, Math.max(0.08, Math.abs(face)));
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    },
  };
}
