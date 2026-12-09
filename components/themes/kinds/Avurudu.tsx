"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Intensity } from "@/lib/themes";
import { particleCount, rand, useCanvasScene, type AnimProps } from "../engine";
import { assetUrl, ThemeArt, useAssetImage } from "../assets";
import { KiriPot, KohaBird, OnchillaArt } from "../art/avurudu";
import "./avurudu.css";

/**
 * Sinhala and Tamil New Year: the koha flies across every 20–30 s (its call
 * plays mid-screen if the visitor turned sound on), erabadu flowers fall in
 * three depth layers, a milk pot boils over in the bottom-left corner, an
 * onchilla swings in the bottom-right corner, and a gokkola strip hangs under
 * the navbar. The raban, kevum, kevili and nakath countdown are in the banner.
 * Order on opening: the koha flies in first, then the flowers start falling.
 */
export default function Avurudu({ intensity, mobile, paused, soundOn }: AnimProps) {
  // Turns on the banner extras in avurudu.css (raban beat) only while animating
  useEffect(() => {
    const html = document.documentElement;
    html.dataset.avuDeco = "";
    return () => {
      delete html.dataset.avuDeco;
    };
  }, []);

  return (
    <>
      {!mobile && <KiriIthiruma />}
      {!mobile && <Onchilla />}
      <div className="avu-in" style={{ ["--in" as string]: "1.6s", ["--in-dur" as string]: "2.4s" }}>
        <Erabadu intensity={intensity} mobile={mobile} paused={paused} />
      </div>
      <Koha mobile={mobile} paused={paused} soundOn={soundOn} />
      <Gokkola mobile={mobile} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Erabadu (Indian coral tree) flowers in three depth layers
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

type Layer = { share: number; size: [number, number]; speed: [number, number]; alpha: number; blur: number; wind: number; spin: number };
/** far: small, faded, soft · mid · near: larger and sharper, a little faster */
const LAYERS: Layer[] = [
  { share: 0.45, size: [14, 22], speed: [12, 20], alpha: 0.42, blur: 1.6, wind: 0.45, spin: 0.35 },
  { share: 0.35, size: [24, 34], speed: [20, 30], alpha: 0.72, blur: 0.6, wind: 0.75, spin: 0.5 },
  { share: 0.2, size: [38, 54], speed: [30, 44], alpha: 0.95, blur: 0, wind: 1, spin: 0.65 },
];

type Flower = { layer: number; src: number; x: number; y: number; size: number; vy: number; rot: number; vr: number; sway: number; phase: number; tilt: number };

/**
 * The source drawn into a small canvas once per layer, already blurred for the
 * far layers (blurring every frame would be too slow). Browsers without canvas
 * filters (older Safari) simply get sharp far flowers.
 */
function layerSprite(src: CanvasImageSource, w: number, h: number, height: number, blur: number) {
  const scale = (height * 2) / h; // 2× for sharp phone screens
  const pad = Math.ceil(blur * 4);
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * scale) + pad * 2;
  c.height = Math.ceil(h * scale) + pad * 2;
  const g = c.getContext("2d")!;
  if (blur > 0) g.filter = `blur(${blur * 2}px)`;
  g.drawImage(src, pad, pad, w * scale, h * scale);
  // pad and content height in sprite pixels, to scale the blur margin when drawing
  return { canvas: c, aspect: w / h, pad, contentH: h * scale };
}

/** Gentle wind that slowly changes strength and direction (px/s). */
const wind = (t: number) => 9 * Math.sin(t * 0.11) + 5 * Math.sin(t * 0.29 + 1) + 4;

function Erabadu({ intensity, mobile, paused }: { intensity: Intensity; mobile: boolean; paused: boolean }) {
  const image = useAssetImage("avurudu", "erabadu");
  const imageRef = useRef(image);
  useEffect(() => {
    imageRef.current = image;
  }, [image]);
  const count = particleCount(30, intensity, mobile);

  const ref = useCanvasScene(paused, mobile, (size) => {
    const petal = petalSprite();
    const cluster = flowerSprite(petal);
    type Sprite = ReturnType<typeof layerSprite>;
    let builtFor: HTMLImageElement | null | undefined;
    let sprites: Sprite[][] = []; // [source][layer]

    const build = (img: HTMLImageElement | null) => {
      builtFor = img;
      const sources: [CanvasImageSource, number, number][] = img ? [[img, img.naturalWidth, img.naturalHeight]] : [[cluster, 96, 96], [petal, 40, 64]];
      sprites = sources.map(([src, w, h]) => LAYERS.map((l) => layerSprite(src, w, h, l.size[1], l.blur)));
    };

    const make = (layer: number, start: boolean): Flower => {
      const l = LAYERS[layer];
      const vy = rand(l.speed[0], l.speed[1]) * (mobile ? 0.85 : 1);
      return {
        layer,
        src: Math.random() < 0.4 ? 1 : 0,
        x: rand(-40, size.w + 40),
        // on opening they all start just above the screen and enter one by
        // one over the first seconds, after the koha has flown in
        y: start ? -30 - vy * rand(0.5, 7) : rand(-90, -30),
        size: rand(l.size[0], l.size[1]) * (mobile ? 0.8 : 1),
        vy,
        rot: rand(0, Math.PI * 2),
        vr: rand(-1, 1) * l.spin,
        sway: rand(0.25, 0.6),
        phase: rand(0, 6.3),
        tilt: rand(0, 6.3),
      };
    };
    // far flowers first so near ones are drawn on top
    const flowers: Flower[] = [];
    LAYERS.forEach((l, i) => {
      const n = Math.max(1, Math.round(count * l.share));
      for (let k = 0; k < n; k++) flowers.push(make(i, true));
    });

    return {
      resize(s) {
        size = s;
      },
      frame(ctx, dt, t, s) {
        const img = imageRef.current;
        if (builtFor === undefined || img !== builtFor) build(img);
        const w = wind(t);
        for (const f of flowers) {
          const l = LAYERS[f.layer];
          f.y += f.vy * dt;
          f.x += (Math.sin(t * f.sway + f.phase) * 18 + w) * l.wind * dt;
          f.rot += f.vr * dt;
          if (f.y > s.h + 60 || f.x > s.w + 80 || f.x < -80) Object.assign(f, make(f.layer, false));
          const sp = sprites[Math.min(f.src, sprites.length - 1)][f.layer];
          const h = img ? f.size : f.src === 1 ? f.size * 0.55 : f.size * 0.85;
          const wd = h * sp.aspect;
          // a gentle 3D tumble: squash one axis back and forth
          const flip = 0.55 + 0.45 * Math.abs(Math.cos(t * 0.7 + f.tilt));
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.rot);
          ctx.scale(flip, 1);
          ctx.globalAlpha = l.alpha;
          const pad = (sp.pad * h) / sp.contentH;
          ctx.drawImage(sp.canvas, -wd / 2 - pad, -h / 2 - pad, wd + pad * 2, h + pad * 2);
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      },
    };
  });
  return <canvas ref={ref} />;
}

// ---------------------------------------------------------------------------
// Koha (Asian koel) across the upper part of the screen every 20–30 seconds
// ---------------------------------------------------------------------------

function navbarBottom() {
  return document.querySelector('[data-season-anchor="navbar"]')?.getBoundingClientRect().bottom ?? 80;
}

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
      const m = state.current.mobile;
      const birdW = m ? 88 : 130;
      const top = navbarBottom() + 20;
      const y0 = rand(top, Math.max(top + 10, H * 0.32));
      const amp = m ? 14 : 22;
      const waves = 1.5;
      const duration = (m ? 7 : 10) * 1000;
      const span = W + birdW * 2;
      let called = false;
      bird.style.visibility = "visible";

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
        const x = ltr ? -birdW + p * span : W + birdW - p * span;
        const k = Math.PI * 2 * waves;
        const y = y0 + Math.sin(p * k) * amp;
        // tilt follows the path: nose up when rising
        const slope = (Math.cos(p * k) * k * amp) / span;
        const tilt = (Math.atan(slope) * 0.9 * 180) / Math.PI;
        // wing-beat bob, plus a soft breathing scale
        const beat = (elapsed / 1000) * Math.PI * 2 * 2.6;
        const bob = Math.sin(beat) * (m ? 3 : 4.5);
        const s = 1 + 0.035 * Math.sin(beat + 0.8);
        const squash = 1 - 0.03 * Math.sin(beat);
        bird.style.transform = `translate3d(${x.toFixed(1)}px, ${(y + bob).toFixed(1)}px, 0) rotate(${(ltr ? tilt : -tilt).toFixed(2)}deg) scale(${((ltr ? 1 : -1) * s).toFixed(3)}, ${(s * squash).toFixed(3)})`;
        // the call, when it is in the middle of the screen
        if (!called && p >= 0.5) {
          called = true;
          if (state.current.soundOn) playCall();
        }
        if (p < 1) raf = requestAnimationFrame(step);
        else {
          bird.style.visibility = "hidden";
          schedule(rand(20_000, 30_000));
        }
      };
      raf = requestAnimationFrame(step);
    }

    // the koha flies in first, before the flowers start falling
    schedule(700);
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
// Kiri ithiruma: milk pot boiling over, bottom-left (desktop only)
// ---------------------------------------------------------------------------

const STEAM = [
  { dx: "-14px", delay: "0s", dur: "4.4s" },
  { dx: "10px", delay: "0.9s", dur: "4.8s" },
  { dx: "-6px", delay: "1.8s", dur: "4.2s" },
  { dx: "16px", delay: "2.7s", dur: "5s" },
  { dx: "-18px", delay: "3.6s", dur: "4.6s" },
];

function KiriIthiruma() {
  return (
    <div className="avu-in avu-kiri" style={{ ["--in" as string]: "0.9s" }}>
      <span className="avu-fire-ambient" />
      <ThemeArt theme="avurudu" name="kiri-ithiruma" fallback={<KiriPot />} />
      <span className="avu-fire" />
      {STEAM.map((w, i) => (
        <span key={i} className="avu-steam" style={{ ["--dx" as string]: w.dx, animationDelay: w.delay, animationDuration: w.dur }} />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Onchilla: a swing hanging from a branch, bottom-right (desktop only).
// The same picture is drawn twice: the branch (top 17%) stays still and only
// the ropes and seat swing, from where they are tied to the branch.
// ---------------------------------------------------------------------------

function Onchilla() {
  const art = <ThemeArt theme="avurudu" name="onchilla" fallback={<OnchillaArt />} />;
  return (
    <div className="avu-in avu-swing" style={{ ["--in" as string]: "1.1s" }}>
      <div className="avu-swing-seat">{art}</div>
      <div className="avu-swing-branch">{art}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Gokkola (young coconut leaf) decoration hanging under the navbar
// ---------------------------------------------------------------------------

function Gokkola({ mobile }: { mobile: boolean }) {
  const [anchor] = useState(() => document.querySelector<HTMLElement>('[data-season-anchor="navbar"]'));
  const [width, setWidth] = useState(() => anchor?.clientWidth ?? 0);
  useEffect(() => {
    if (!anchor) return;
    const ro = new ResizeObserver(() => setWidth(anchor.clientWidth));
    ro.observe(anchor);
    return () => ro.disconnect();
  }, [anchor]);
  if (!anchor || width < 100) return null;

  const gap = mobile ? 30 : 24;
  const n = Math.floor(width / gap);
  const step = width / n;

  return createPortal(
    <div className="season-deco avu-in avu-gokkola" style={{ ["--in" as string]: "0.4s" }} aria-hidden>
      <svg width={width} height="22" viewBox={`0 0 ${width} 22`}>
        <rect x="0" y="0" width={width} height="3" fill="#e9dc8f" />
        <rect x="0" y="3" width={width} height="1" fill="#b9a64e" opacity=".6" />
        {Array.from({ length: n }, (_, i) => {
          const x = i * step + step / 2;
          return (
            // position on the outer group: the sway animation's transform would replace it
            <g key={i} transform={`translate(${x.toFixed(1)} 3)`}>
            <g className="avu-flap" style={{ ["--d" as string]: `${(-(i * 0.37) % 3.2).toFixed(2)}s` }}>
              {i % 2 === 0 ? (
                // a woven pennant, cut into a point
                <>
                  <path d="M-6 0H6L0 15Z" fill="#efe3a0" />
                  <path d="M-3 0 0 9 3 0" stroke="#c9b65a" strokeWidth=".9" fill="none" />
                </>
              ) : (
                // a fringe of thin leaf strips
                <path d="M-4 0c-.6 6-1.2 11-2.2 16M0 0v18M4 0c.6 6 1.2 11 2.2 16" stroke="#e6d684" strokeWidth="1.5" strokeLinecap="round" fill="none" />
              )}
            </g>
            </g>
          );
        })}
      </svg>
    </div>,
    anchor,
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
