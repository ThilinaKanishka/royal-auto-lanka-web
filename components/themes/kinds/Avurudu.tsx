"use client";

import { useEffect, useRef } from "react";
import { particleCount, rand, useCanvasScene, type AnimProps } from "../engine";
import { assetUrl, ThemeArt, useAssetImage } from "../assets";
import { KohaBird } from "../art/avurudu";
import "./avurudu.css";

/**
 * Sinhala and Tamil New Year: erabadu flowers drifting down and a koha bird
 * flying across every 20–30 seconds (optional call, off by default).
 * The nakath countdown and raban / kevum icons are in the banner.
 */
export default function Avurudu({ intensity, mobile, paused, soundOn }: AnimProps) {
  return (
    <>
      <Erabadu intensity={intensity} mobile={mobile} paused={paused} />
      <Koha mobile={mobile} paused={paused} soundOn={soundOn} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Erabadu (Indian coral tree) flowers: slow, tumbling, scarlet
// ---------------------------------------------------------------------------

/** One curved scarlet petal, drawn once and reused. */
function petalSprite() {
  const c = document.createElement("canvas");
  c.width = 40;
  c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 64, 0, 0);
  grad.addColorStop(0, "#7d1512");
  grad.addColorStop(0.35, "#c8261c");
  grad.addColorStop(1, "#ef4a2c");
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(20, 62);
  g.bezierCurveTo(6, 50, 4, 22, 14, 4);
  g.bezierCurveTo(20, 0, 30, 4, 32, 12);
  g.bezierCurveTo(34, 30, 30, 50, 20, 62);
  g.fill();
  g.strokeStyle = "rgba(255,190,150,0.35)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(20, 58);
  g.quadraticCurveTo(16, 30, 20, 8);
  g.stroke();
  return c;
}

/** A small cluster of petals, like a fallen erabadu flower. */
function flowerSprite(petal: HTMLCanvasElement) {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const g = c.getContext("2d")!;
  g.translate(48, 60);
  for (const [angle, scale] of [
    [-0.7, 0.75],
    [-0.25, 0.95],
    [0.25, 0.9],
    [0.7, 0.7],
  ]) {
    g.save();
    g.rotate(angle);
    g.drawImage(petal, -20 * scale, -64 * scale, 40 * scale, 64 * scale);
    g.restore();
  }
  g.fillStyle = "#5a3a1a";
  g.beginPath();
  g.arc(0, 2, 5, 0, Math.PI * 2);
  g.fill();
  return c;
}

type Petal = { x: number; y: number; size: number; vy: number; rot: number; vr: number; sway: number; phase: number; flower: boolean; tilt: number };

function Erabadu({ intensity, mobile, paused }: Pick<AnimProps, "intensity" | "mobile" | "paused">) {
  const image = useAssetImage("avurudu", "erabadu");
  const imageRef = useRef(image);
  useEffect(() => {
    imageRef.current = image;
  }, [image]);
  const count = particleCount(26, intensity, mobile);

  const ref = useCanvasScene(paused, mobile, (size) => {
    const petal = petalSprite();
    const flower = flowerSprite(petal);
    const make = (anywhere: boolean): Petal => {
      const isFlower = Math.random() < 0.3;
      return {
        x: rand(0, size.w),
        y: anywhere ? rand(-size.h, size.h) : rand(-80, -30),
        size: isFlower ? rand(26, 40) : rand(12, 20),
        vy: rand(22, 42),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.6, 0.6),
        sway: rand(0.3, 0.7),
        phase: rand(0, 6.3),
        flower: isFlower,
        tilt: rand(0, 6.3),
      };
    };
    const petals = Array.from({ length: count }, () => make(true));
    return {
      resize(s) {
        size = s;
      },
      frame(ctx, dt, t, s) {
        const img = imageRef.current;
        for (const p of petals) {
          p.y += p.vy * dt;
          p.x += Math.sin(t * p.sway + p.phase) * 22 * dt;
          p.rot += p.vr * dt;
          if (p.y > s.h + 50) Object.assign(p, make(false));
          // a gentle 3D tumble: squash one axis back and forth
          const flip = 0.55 + 0.45 * Math.abs(Math.cos(t * 0.8 + p.tilt));
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(flip, 1);
          ctx.globalAlpha = 0.92;
          const src = img ?? (p.flower ? flower : petal);
          const h = p.size;
          const w = img || p.flower ? h : h * 0.62;
          ctx.drawImage(src, -w / 2, -h / 2, w, h);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      },
    };
  });
  return <canvas ref={ref} />;
}

// ---------------------------------------------------------------------------
// Koha (Asian koel) flying across every 20–30 seconds
// ---------------------------------------------------------------------------

function Koha({ mobile, paused, soundOn }: { mobile: boolean; paused: boolean; soundOn: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const state = useRef({ paused, soundOn, mobile });
  useEffect(() => {
    state.current = { paused, soundOn, mobile };
  }, [paused, soundOn, mobile]);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const bird: HTMLDivElement = node;
    let timer = 0;
    let raf = 0;
    let flight = 0;

    const schedule = (ms: number) => {
      clearTimeout(timer);
      timer = window.setTimeout(fly, ms);
    };

    function fly() {
      // wait while the tab is hidden
      if (state.current.paused) return schedule(2000);
      const W = window.innerWidth;
      const H = window.innerHeight;
      const ltr = flight++ % 2 === 0;
      const birdW = state.current.mobile ? 88 : 130;
      const y0 = rand(H * 0.14, H * 0.42);
      const rise = rand(-H * 0.12, H * 0.08);
      const duration = (state.current.mobile ? 6 : 9) * 1000;
      bird.classList.toggle("koha-flip", !ltr);
      bird.style.visibility = "visible";
      if (state.current.soundOn) playCall();

      let elapsed = 0;
      let last = 0;
      const step = (now: number) => {
        if (state.current.paused) {
          last = 0;
          raf = requestAnimationFrame(step);
          return;
        }
        elapsed += last ? Math.min(now - last, 50) : 16;
        last = now;
        const p = Math.min(elapsed / duration, 1);
        const x = ltr ? -birdW + p * (W + birdW * 2) : W + birdW - p * (W + birdW * 2);
        // gentle up-and-down glide on a slight arc
        const y = y0 + rise * p + Math.sin(p * Math.PI * 5) * 10;
        bird.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        if (p < 1) raf = requestAnimationFrame(step);
        else {
          bird.style.visibility = "hidden";
          schedule(rand(20_000, 30_000));
        }
      };
      raf = requestAnimationFrame(step);
    }

    schedule(2500);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={el} className="koha" style={{ visibility: "hidden" }}>
      <ThemeArt theme="avurudu" name="koha" paused={paused} fallback={<KohaBird />} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// "Koo-ooh" call: /public/themes/avurudu/koha-call.mp3 if present, otherwise a
// soft synthesised two-note whistle. Only plays after the visitor turns it on.
// ---------------------------------------------------------------------------

let audioCtx: AudioContext | null = null;

function playCall() {
  const file = assetUrl("avurudu", "koha-call");
  if (file) {
    const a = new Audio(file);
    a.volume = 0.5;
    a.play().catch(() => {});
    return;
  }
  try {
    audioCtx ??= new AudioContext();
    const ctx = audioCtx;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const note = (start: number, from: number, to: number, length: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(from, start);
      osc.frequency.exponentialRampToValueAtTime(to, start + length * 0.8);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.07, start + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + length + 0.05);
    };
    const t = ctx.currentTime + 0.05;
    // "koo" (short) then "ooh" (longer, rising), twice
    for (const offset of [0, 1.1]) {
      note(t + offset, 560, 700, 0.28);
      note(t + offset + 0.36, 620, 900, 0.55);
    }
  } catch {
    // Web Audio not available: stay silent
  }
}
