/**
 * Auto reels: draws one frame of the 1080×1920 reel at time t (seconds).
 * Pure canvas drawing; runs in the browser only. Timeline (15 s):
 *
 *   0.0 – 2.2   logo intro (fades out over the first photo from 1.6)
 *   1.6 – 12.6  photos, each with a slow zoom and pan; transitions per style
 *   2.4 – 12.0  model and year
 *   4.2 – 8.4   3 key specs, one after another
 *   8.4 – 12.0  price (+ negotiable); the certified badge shows from 3.0
 *  12.0 – 15.0  final card: phone, WhatsApp, website
 */
import type { ReelStyleId, ReelText } from "./types";

export const REEL_W = 1080;
export const REEL_H = 1920;
export const REEL_DURATION = 15;
export const REEL_FPS = 30;
export const REEL_MAX_PHOTOS = 7;

const PHOTOS_START = 1.6;
const PHOTOS_END = 12.6;
const OUTRO = 12;
const PAD = 72;

export type ReelFonts = { display: string; sans: string };

/** A photo prepared once: a blurred backdrop and the photo scaled for the frame. */
export type ReelPhoto = { backdrop: HTMLCanvasElement; photo: HTMLCanvasElement };

export type ReelAssets = { logo: HTMLImageElement | null; photos: ReelPhoto[]; fonts: ReelFonts };

type Palette = {
  bgTop: string;
  bgBottom: string;
  accent: string;
  onAccent: string;
  text: string;
  muted: string;
  /** Lower-third: text straight on a dark scrim, or on a white card */
  panel: "scrim" | "card" | "tag";
  cardBg: string;
  cardText: string;
  cardMuted: string;
  headingFont: "display" | "sans";
  upper: boolean;
  transition: "fade" | "slide" | "punch";
};

const STYLES: Record<ReelStyleId, Palette> = {
  classic: {
    bgTop: "#0b0f12",
    bgBottom: "#1a2126",
    accent: "#b59a6e",
    onAccent: "#111619",
    text: "#ece8dc",
    muted: "#d2bc94",
    panel: "scrim",
    cardBg: "",
    cardText: "#ece8dc",
    cardMuted: "#a7a9a3",
    headingFont: "display",
    upper: false,
    transition: "fade",
  },
  modern: {
    bgTop: "#ffffff",
    bgBottom: "#ece8dc",
    accent: "#b59a6e",
    onAccent: "#ffffff",
    text: "#111619",
    muted: "#5d6468",
    panel: "card",
    cardBg: "#ffffff",
    cardText: "#111619",
    cardMuted: "#5d6468",
    headingFont: "sans",
    upper: false,
    transition: "slide",
  },
  vivid: {
    bgTop: "#0d0d0f",
    bgBottom: "#3a0b12",
    accent: "#ffd000",
    onAccent: "#0d0d0f",
    text: "#ffffff",
    muted: "#ffe680",
    panel: "tag",
    cardBg: "",
    cardText: "#ffffff",
    cardMuted: "#d9d9d9",
    headingFont: "sans",
    upper: true,
    transition: "punch",
  },
};

/* ---------------------------------------------------------------- helpers */

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** 0→1 progress of t through [start, start+dur] */
const prog = (t: number, start: number, dur: number) => clamp((t - start) / dur);
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeBack = (x: number) => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
/** Visible between `start` and `end`, fading in and out over `fade` seconds. */
const window_ = (t: number, start: number, end: number, fade = 0.4) => Math.min(prog(t, start, fade), 1 - prog(t, end - fade, fade));

function font(fonts: ReelFonts, kind: "display" | "sans", weight: number, size: number) {
  return `${weight} ${Math.round(size)}px ${kind === "display" ? fonts.display : fonts.sans}`;
}

function spacing(ctx: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

/** Breaks text into at most `maxLines` lines that fit `maxWidth` (the last line is shortened with …). */
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth || !line) line = test;
    else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = lines.slice(maxLines - 1).join(" ");
    while (last.length > 1 && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
    kept[maxLines - 1] = last + "…";
    return kept;
  }
  return lines;
}

/** Largest size (from `max` down to `min`) at which `text` fits in `maxLines` lines. */
function fit(ctx: CanvasRenderingContext2D, text: string, make: (size: number) => string, max: number, min: number, maxWidth: number, maxLines: number) {
  for (let size = max; size > min; size -= 4) {
    ctx.font = make(size);
    const lines = wrap(ctx, text, maxWidth, 99);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxWidth)) return { size, lines };
  }
  ctx.font = make(min);
  return { size: min, lines: wrap(ctx, text, maxWidth, maxLines) };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function background(ctx: CanvasRenderingContext2D, p: Palette) {
  const g = ctx.createLinearGradient(0, 0, 0, REEL_H);
  g.addColorStop(0, p.bgTop);
  g.addColorStop(1, p.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, REEL_W, REEL_H);
}

/** Decorative texture behind the intro / outro, different per style. */
function decoration(ctx: CanvasRenderingContext2D, p: Palette, style: ReelStyleId, t: number) {
  ctx.save();
  if (style === "classic") {
    // Soft gold glow and two thin frame lines
    const glow = ctx.createRadialGradient(REEL_W / 2, REEL_H * 0.36, 0, REEL_W / 2, REEL_H * 0.36, REEL_W * 0.9);
    glow.addColorStop(0, "rgba(181,154,110,0.22)");
    glow.addColorStop(1, "rgba(181,154,110,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, REEL_W, REEL_H);
    ctx.strokeStyle = "rgba(181,154,110,0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, REEL_W - 80, REEL_H - 80);
    ctx.strokeRect(52, 52, REEL_W - 104, REEL_H - 104);
  } else if (style === "modern") {
    // Big pale circle drifting slowly
    ctx.fillStyle = "rgba(181,154,110,0.12)";
    ctx.beginPath();
    ctx.arc(REEL_W * 0.85 - t * 6, REEL_H * 0.15, 420, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(REEL_W * 0.1 + t * 4, REEL_H * 0.92, 300, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Moving diagonal stripes
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = p.accent;
    const off = (t * 60) % 160;
    ctx.translate(REEL_W / 2, REEL_H / 2);
    ctx.rotate(-Math.PI / 5);
    for (let x = -2000 + off; x < 2000; x += 160) ctx.fillRect(x, -2000, 46, 4000);
  }
  ctx.restore();
}

/* -------------------------------------------------------------- the photos */

/** Prepares one image: blurred cover backdrop (tiny, scaled up) + the photo sized for the frame. */
export function preparePhoto(img: HTMLImageElement): ReelPhoto {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  // Backdrop: shrink to 36×64 then up to 270×480; smoothing turns it into a blur
  const tiny = document.createElement("canvas");
  tiny.width = 36;
  tiny.height = 64;
  const tc = tiny.getContext("2d")!;
  const cover = Math.max(36 / iw, 64 / ih);
  tc.drawImage(img, (36 - iw * cover) / 2, (64 - ih * cover) / 2, iw * cover, ih * cover);
  const backdrop = document.createElement("canvas");
  backdrop.width = 270;
  backdrop.height = 480;
  const bc = backdrop.getContext("2d")!;
  bc.imageSmoothingQuality = "high";
  bc.drawImage(tiny, 0, 0, 270, 480);

  // Photo: landscape photos a little wider than the frame (sides cropped, panned
  // across); tall photos fill the frame.
  let w = REEL_W * 1.3;
  let h = (w * ih) / iw;
  if (h > REEL_H * 0.8) {
    const s = Math.max(REEL_W / iw, REEL_H / ih) * 1.04;
    w = iw * s;
    h = ih * s;
  }
  const photo = document.createElement("canvas");
  photo.width = Math.round(w);
  photo.height = Math.round(h);
  const pc = photo.getContext("2d")!;
  pc.imageSmoothingQuality = "high";
  pc.drawImage(img, 0, 0, photo.width, photo.height);
  return { backdrop, photo };
}

function drawPhoto(ctx: CanvasRenderingContext2D, ph: ReelPhoto, local: number, index: number, extraZoom: number) {
  // Backdrop
  ctx.drawImage(ph.backdrop, 0, 0, REEL_W, REEL_H);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(0, 0, REEL_W, REEL_H);

  // Slow zoom (Ken Burns) and a pan, alternating direction
  const zoom = (1 + 0.1 * local) * extraZoom;
  const w = ph.photo.width * zoom;
  const h = ph.photo.height * zoom;
  const fills = h >= REEL_H;
  const range = Math.max(0, (w - REEL_W) / 2);
  const dir = index % 2 === 0 ? 1 : -1;
  const x = (REEL_W - w) / 2 + dir * range * (0.5 - local) * 0.9;
  const cy = fills ? REEL_H / 2 : REEL_H * 0.4;
  const y = fills ? clamp(cy - h / 2, REEL_H - h, 0) : cy - h / 2;
  ctx.save();
  if (!fills) {
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 40;
  }
  ctx.drawImage(ph.photo, x, y, w, h);
  ctx.restore();
}

function drawPhotos(ctx: CanvasRenderingContext2D, assets: ReelAssets, p: Palette, t: number) {
  const photos = assets.photos;
  if (photos.length === 0 || t < PHOTOS_START || t > PHOTOS_END) return;
  const X = 0.6; // transition length
  const slot = (PHOTOS_END - PHOTOS_START) / photos.length;
  photos.forEach((ph, i) => {
    const s = PHOTOS_START + i * slot;
    const e = s + slot + (i < photos.length - 1 ? X : 0);
    if (t < s || t > e) return;
    const local = (t - s) / (e - s);
    const a = i === 0 ? 1 : easeInOut(prog(t, s, X));
    if (a <= 0) return;
    ctx.save();
    let zoom = 1;
    if (p.transition === "fade") ctx.globalAlpha = a;
    else if (p.transition === "slide") {
      const edge = REEL_W * (1 - a);
      ctx.beginPath();
      ctx.rect(edge, 0, REEL_W - edge, REEL_H);
      ctx.clip();
      ctx.translate(edge * 0.35, 0);
    } else {
      ctx.globalAlpha = a;
      zoom = 1 + 0.22 * (1 - easeOut(prog(t, s, X)));
    }
    drawPhoto(ctx, ph, local, i, zoom);
    ctx.restore();

    // Punch: short white flash at the change of photo
    if (p.transition === "punch" && i > 0) {
      const f = prog(t, s, X);
      const flash = 0.45 * (1 - Math.abs(2 * f - 1));
      if (flash > 0.01) {
        ctx.fillStyle = `rgba(255,255,255,${flash})`;
        ctx.fillRect(0, 0, REEL_W, REEL_H);
      }
    }
  });
}

/* ------------------------------------------------------------- the overlays */

function scrim(ctx: CanvasRenderingContext2D, alpha: number) {
  const g = ctx.createLinearGradient(0, REEL_H * 0.5, 0, REEL_H);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.45, `rgba(0,0,0,${0.6 * alpha})`);
  g.addColorStop(1, `rgba(0,0,0,${0.88 * alpha})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, REEL_H * 0.5, REEL_W, REEL_H * 0.5);
  const top = ctx.createLinearGradient(0, 0, 0, 320);
  top.addColorStop(0, `rgba(0,0,0,${0.5 * alpha})`);
  top.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, REEL_W, 320);
}

/** Small logo top-left during the photos. */
function watermark(ctx: CanvasRenderingContext2D, assets: ReelAssets, p: Palette, text: ReelText, a: number) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  let x = PAD;
  if (assets.logo) {
    const h = 110;
    const w = (assets.logo.naturalWidth / assets.logo.naturalHeight) * h;
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 16;
    ctx.drawImage(assets.logo, PAD, 70, w, h);
    x += w + 22;
  }
  const onPhoto = assets.photos.length > 0;
  ctx.shadowColor = onPhoto ? "rgba(0,0,0,0.6)" : "transparent";
  ctx.shadowBlur = 12;
  ctx.font = font(assets.fonts, "display", 700, 34);
  spacing(ctx, 3);
  ctx.fillStyle = onPhoto ? "#ffffff" : p.text;
  ctx.textBaseline = "middle";
  ctx.fillText(text.brandName.toUpperCase(), x, 125);
  ctx.restore();
}

/** "Royal Certified" badge, top-right. */
function certifiedBadge(ctx: CanvasRenderingContext2D, assets: ReelAssets, p: Palette, label: string, t: number, a: number) {
  if (a <= 0) return;
  ctx.save();
  ctx.font = font(assets.fonts, "sans", 800, 32);
  spacing(ctx, 2);
  const tw = ctx.measureText(label.toUpperCase()).width;
  const w = tw + 70 + 44;
  const h = 76;
  const x = REEL_W - PAD - w;
  const y = 230;
  const pop = 0.7 + 0.3 * easeBack(prog(t, 3, 0.5));
  // A gentle pulse while the price is showing
  const pulse = t > 8.6 && t < 12 ? 1 + 0.04 * Math.sin((t - 8.6) * Math.PI * 2) : 1;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(pop * pulse, pop * pulse);
  ctx.translate(-w / 2, -h / 2);
  ctx.globalAlpha = a;
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = 20;
  roundRect(ctx, 0, 0, w, h, h / 2);
  ctx.fillStyle = p.panel === "tag" ? p.accent : "#b59a6e";
  ctx.fill();
  ctx.shadowBlur = 0;
  // Check-mark seal
  ctx.fillStyle = p.panel === "tag" ? p.onAccent : "#111619";
  ctx.beginPath();
  ctx.arc(46, h / 2, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.panel === "tag" ? p.accent : "#b59a6e";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(35, h / 2 + 1);
  ctx.lineTo(43, h / 2 + 9);
  ctx.lineTo(58, h / 2 - 8);
  ctx.stroke();
  ctx.fillStyle = p.panel === "tag" ? p.onAccent : "#111619";
  ctx.textBaseline = "middle";
  ctx.fillText(label.toUpperCase(), 84, h / 2 + 2);
  ctx.restore();
}

/** The lower third: model + year, then the specs, then the price. */
function lowerThird(ctx: CanvasRenderingContext2D, assets: ReelAssets, p: Palette, text: ReelText, t: number) {
  const fonts = assets.fonts;
  const titleA = window_(t, 2.4, OUTRO + 0.3, 0.5);
  if (titleA <= 0) return;
  const maxW = REEL_W - PAD * 2 - (p.panel === "card" ? 80 : 0);
  const titleText = p.upper ? text.title.toUpperCase() : text.title;
  const titleFit = fit(ctx, titleText, (s) => font(fonts, p.headingFont, p.headingFont === "display" ? 700 : 800, s), 96, 52, maxW, 2);
  const lineH = titleFit.size * 1.12;
  const titleH = titleFit.lines.length * lineH;

  // Fixed area for the changing part (specs / price)
  const bodyH = 330;
  const blockH = titleH + 24 + 60 + 40 + bodyH;
  const bottom = REEL_H - 150;
  const top = bottom - blockH;
  const slideIn = (1 - easeOut(prog(t, 2.4, 0.7))) * 60;

  ctx.save();
  ctx.globalAlpha = titleA;
  ctx.translate(0, slideIn);
  let x = PAD;
  if (p.panel === "card") {
    // White card rising from below
    const cardTop = top - 50;
    ctx.shadowColor = "rgba(0,0,0,0.3)";
    ctx.shadowBlur = 50;
    roundRect(ctx, PAD - 20, cardTop, REEL_W - PAD * 2 + 40, bottom - cardTop + 60, 44);
    ctx.fillStyle = p.cardBg;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = p.accent;
    ctx.fillRect(PAD + 20, cardTop + 34, 90, 8);
    x = PAD + 20;
  }

  const textColor = p.panel === "card" ? p.cardText : "#ffffff";
  const mutedColor = p.panel === "card" ? p.cardMuted : p.muted;
  if (p.panel !== "card") {
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 18;
  }

  // Year chip + subtitle
  let y = top;
  ctx.font = font(fonts, "sans", 800, 38);
  spacing(ctx, 2);
  const yearW = ctx.measureText(text.year).width + 44;
  roundRect(ctx, x, y, yearW, 60, p.panel === "tag" ? 6 : 30);
  ctx.fillStyle = p.accent;
  ctx.fill();
  ctx.fillStyle = p.onAccent;
  ctx.textBaseline = "middle";
  ctx.fillText(text.year, x + 22, y + 32);
  ctx.font = font(fonts, "sans", 500, 30);
  spacing(ctx, 0);
  ctx.fillStyle = mutedColor;
  const sub = wrap(ctx, text.subtitle, maxW - yearW - 24, 1)[0] ?? "";
  ctx.fillText(sub, x + yearW + 22, y + 32);

  // Title
  y += 60 + 28;
  ctx.font = font(fonts, p.headingFont, p.headingFont === "display" ? 700 : 800, titleFit.size);
  spacing(ctx, p.upper ? 1 : 0);
  ctx.fillStyle = textColor;
  ctx.textBaseline = "top";
  titleFit.lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
  y += titleH + 36;

  if (p.panel === "scrim") {
    // Thin gold rule under the title
    const ruleW = (maxW * 0.5) * easeOut(prog(t, 2.8, 0.8));
    ctx.fillStyle = p.accent;
    ctx.fillRect(x, y - 18, ruleW, 3);
  }

  // Specs (4.2 – 8.4), one after another
  const specsA = window_(t, 4.2, 8.4, 0.35);
  if (specsA > 0) {
    text.specs.slice(0, 3).forEach((s, i) => {
      const a = Math.min(specsA, prog(t, 4.2 + i * 0.35, 0.4));
      if (a <= 0) return;
      const rowY = y + i * 108 + (1 - easeOut(a)) * 30;
      ctx.save();
      ctx.globalAlpha = titleA * a;
      // Marker
      ctx.fillStyle = p.accent;
      if (p.panel === "tag") ctx.fillRect(x, rowY + 8, 14, 72);
      else {
        ctx.beginPath();
        ctx.arc(x + 9, rowY + 44, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.textBaseline = "top";
      ctx.font = font(fonts, "sans", 500, 28);
      spacing(ctx, 1);
      ctx.fillStyle = mutedColor;
      ctx.fillText(p.upper ? s.label.toUpperCase() : s.label, x + 40, rowY + 2);
      ctx.font = font(fonts, "sans", 700, 44);
      spacing(ctx, 0);
      ctx.fillStyle = textColor;
      ctx.fillText(wrap(ctx, s.value, maxW - 40, 1)[0] ?? "", x + 40, rowY + 40);
      ctx.restore();
    });
  }

  // Price (8.4 – 12)
  const priceA = window_(t, 8.4, OUTRO + 0.3, 0.4);
  if (priceA > 0) {
    ctx.save();
    ctx.globalAlpha = titleA * priceA;
    const rise = (1 - easeOut(priceA)) * 40;
    ctx.textBaseline = "top";
    ctx.font = font(fonts, "sans", 600, 32);
    spacing(ctx, 3);
    ctx.fillStyle = mutedColor;
    ctx.fillText(text.priceLabel.toUpperCase(), x, y + rise);
    const priceFit = fit(ctx, text.price, (s) => font(fonts, "sans", 800, s), 112, 60, maxW - (p.panel === "tag" ? 60 : 0), 1);
    ctx.font = font(fonts, "sans", 800, priceFit.size);
    spacing(ctx, 0);
    const py = y + 54 + rise;
    if (p.panel === "tag") {
      // Yellow tilted price tag
      const pw = ctx.measureText(text.price).width + 60;
      const ph = priceFit.size * 1.3;
      const scale = 0.8 + 0.2 * easeBack(priceA);
      ctx.save();
      ctx.translate(x + pw / 2, py + ph / 2);
      ctx.rotate(-0.04);
      ctx.scale(scale, scale);
      ctx.shadowColor = "rgba(0,0,0,0.5)";
      ctx.shadowBlur = 30;
      ctx.fillStyle = p.accent;
      roundRect(ctx, -pw / 2, -ph / 2, pw, ph, 10);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = p.onAccent;
      ctx.textBaseline = "middle";
      ctx.fillText(text.price, -pw / 2 + 30, 4);
      ctx.restore();
    } else {
      ctx.fillStyle = p.panel === "card" ? p.cardText : p.accent === "#b59a6e" ? "#d2bc94" : p.accent;
      ctx.fillText(text.price, x, py);
    }
    if (text.negotiable) {
      ctx.font = font(fonts, "sans", 600, 32);
      spacing(ctx, 1);
      ctx.fillStyle = textColor;
      ctx.textBaseline = "top";
      ctx.fillText(text.negotiable, x, py + priceFit.size * (p.panel === "tag" ? 1.5 : 1.35) + 20);
    }
    ctx.restore();
  }
  ctx.restore();
}

/* ------------------------------------------------------- intro and outro */

function drawLogo(ctx: CanvasRenderingContext2D, assets: ReelAssets, cx: number, cy: number, h: number) {
  if (!assets.logo) return;
  const w = (assets.logo.naturalWidth / assets.logo.naturalHeight) * h;
  ctx.drawImage(assets.logo, cx - w / 2, cy - h / 2, w, h);
}

function intro(ctx: CanvasRenderingContext2D, assets: ReelAssets, p: Palette, style: ReelStyleId, text: ReelText, t: number) {
  const a = 1 - prog(t, 1.6, 0.6);
  if (a <= 0) return;
  const fonts = assets.fonts;
  ctx.save();
  ctx.globalAlpha = a;
  background(ctx, p);
  decoration(ctx, p, style, t);

  const la = prog(t, 0, 0.6);
  const scale = style === "vivid" ? 0.6 + 0.4 * easeBack(la) : 0.88 + 0.12 * easeOut(la);
  ctx.save();
  ctx.globalAlpha = a * la;
  ctx.translate(REEL_W / 2, REEL_H * 0.4);
  ctx.scale(scale, scale);
  drawLogo(ctx, assets, 0, 0, 440);
  ctx.restore();

  // Line growing from the centre
  const lw = 520 * easeInOut(prog(t, 0.35, 0.6));
  ctx.fillStyle = p.accent;
  ctx.fillRect(REEL_W / 2 - lw / 2, REEL_H * 0.4 + 270, lw, 4);

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  const na = prog(t, 0.45, 0.5);
  ctx.globalAlpha = a * na;
  ctx.font = font(fonts, "display", 700, 64);
  spacing(ctx, 8);
  ctx.fillStyle = p.text;
  ctx.fillText(text.brandName.toUpperCase(), REEL_W / 2, REEL_H * 0.4 + 310 + (1 - easeOut(na)) * 20);

  const ta = prog(t, 0.75, 0.5);
  ctx.globalAlpha = a * ta;
  const tag = fit(ctx, text.tagline, (s) => font(fonts, "sans", 500, s), 40, 28, REEL_W - PAD * 2, 2);
  ctx.font = font(fonts, "sans", 500, tag.size);
  spacing(ctx, 1);
  ctx.fillStyle = p.muted;
  tag.lines.forEach((l, i) => ctx.fillText(l, REEL_W / 2, REEL_H * 0.4 + 410 + i * tag.size * 1.4 + (1 - easeOut(ta)) * 20));
  ctx.restore();
}

/** Material "call" glyph on a 24×24 grid. */
const PHONE_PATH =
  "M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24 11.4 11.4 0 0 0 3.57.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2z";

function contactIcon(ctx: CanvasRenderingContext2D, kind: "phone" | "whatsapp", x: number, y: number, size: number, bg: string, fg: string) {
  ctx.save();
  ctx.fillStyle = kind === "whatsapp" ? "#25D366" : bg;
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(x + size * 0.22, y + size * 0.22);
  const s = (size * 0.56) / 24;
  if (kind === "whatsapp") {
    // Speech bubble with a phone inside
    ctx.strokeStyle = "#ffffff";
    ctx.save();
    ctx.scale(s, s);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(12, 12, 10, Math.PI * 0.72, Math.PI * 2.62);
    ctx.lineTo(2.2, 22);
    ctx.closePath();
    ctx.stroke();
    ctx.translate(6, 6);
    ctx.scale(0.5, 0.5);
    ctx.fillStyle = "#ffffff";
    ctx.fill(new Path2D(PHONE_PATH));
    ctx.restore();
  } else {
    ctx.scale(s, s);
    ctx.fillStyle = fg;
    ctx.fill(new Path2D(PHONE_PATH));
  }
  ctx.restore();
}

function outro(ctx: CanvasRenderingContext2D, assets: ReelAssets, p: Palette, style: ReelStyleId, text: ReelText, t: number) {
  const a = prog(t, OUTRO, 0.6);
  if (a <= 0) return;
  const fonts = assets.fonts;
  ctx.save();
  ctx.globalAlpha = a;
  if (p.transition === "slide") {
    const edge = REEL_H * (1 - easeInOut(a));
    ctx.translate(0, edge);
    ctx.globalAlpha = 1;
  }
  background(ctx, p);
  decoration(ctx, p, style, t);

  const la = prog(t, OUTRO + 0.2, 0.6);
  ctx.save();
  ctx.globalAlpha *= la;
  const sc = style === "vivid" ? 0.6 + 0.4 * easeBack(la) : 0.9 + 0.1 * easeOut(la);
  ctx.translate(REEL_W / 2, 440);
  ctx.scale(sc, sc);
  drawLogo(ctx, assets, 0, 0, 340);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.font = font(fonts, "display", 700, 52);
  spacing(ctx, 6);
  ctx.fillStyle = p.text;
  ctx.fillText(text.brandName.toUpperCase(), REEL_W / 2, 650);
  ctx.fillStyle = p.accent;
  ctx.fillRect(REEL_W / 2 - 160, 735, 320, 4);

  const ha = prog(t, OUTRO + 0.4, 0.5);
  ctx.globalAlpha = (p.transition === "slide" ? 1 : a) * ha;
  const head = fit(ctx, text.outroHeading, (s) => font(fonts, p.headingFont, 700, s), 50, 32, REEL_W - PAD * 2, 2);
  ctx.font = font(fonts, p.headingFont, 700, head.size);
  spacing(ctx, 0);
  ctx.fillStyle = p.text;
  head.lines.forEach((l, i) => ctx.fillText(l, REEL_W / 2, 790 + i * head.size * 1.35));

  // Contact rows
  const rows: { kind: "phone" | "whatsapp"; label: string; value: string }[] = [
    { kind: "phone", label: text.callLabel, value: text.phone },
    { kind: "whatsapp", label: text.whatsappLabel, value: text.whatsapp },
  ];
  ctx.textAlign = "left";
  rows.forEach((r, i) => {
    const ra = prog(t, OUTRO + 0.6 + i * 0.25, 0.45);
    if (ra <= 0) return;
    const y = 1010 + i * 230 + (1 - easeOut(ra)) * 40;
    const boxX = PAD;
    const boxW = REEL_W - PAD * 2;
    ctx.save();
    ctx.globalAlpha = (p.transition === "slide" ? 1 : a) * ra;
    roundRect(ctx, boxX, y, boxW, 190, style === "vivid" ? 12 : 36);
    ctx.fillStyle = style === "modern" ? "#ffffff" : "rgba(255,255,255,0.07)";
    ctx.fill();
    ctx.strokeStyle = style === "vivid" ? p.accent : "rgba(181,154,110,0.55)";
    ctx.lineWidth = style === "vivid" ? 4 : 2;
    ctx.stroke();
    contactIcon(ctx, r.kind, boxX + 36, y + 45, 100, p.accent, p.onAccent);
    ctx.textBaseline = "top";
    ctx.font = font(fonts, "sans", 600, 32);
    spacing(ctx, 2);
    ctx.fillStyle = p.muted;
    ctx.fillText(r.label.toUpperCase(), boxX + 170, y + 38);
    const vf = fit(ctx, r.value, (s) => font(fonts, "sans", 800, s), 64, 40, boxW - 200, 1);
    ctx.font = font(fonts, "sans", 800, vf.size);
    spacing(ctx, 0);
    ctx.fillStyle = p.text;
    ctx.fillText(r.value, boxX + 170, y + 86);
    ctx.restore();
  });

  const wa = prog(t, OUTRO + 1.2, 0.5);
  ctx.globalAlpha = (p.transition === "slide" ? 1 : a) * wa;
  ctx.textAlign = "center";
  ctx.font = font(fonts, "sans", 600, 38);
  spacing(ctx, 2);
  ctx.fillStyle = style === "modern" ? "#7a6136" : style === "classic" ? "#d2bc94" : p.accent;
  ctx.fillText(text.website, REEL_W / 2, 1540);
  ctx.restore();
}

/* ------------------------------------------------------------------ frame */

export function drawReelFrame(ctx: CanvasRenderingContext2D, assets: ReelAssets, text: ReelText, style: ReelStyleId, t: number) {
  const p = STYLES[style];
  ctx.save();
  ctx.textAlign = "left";
  ctx.globalAlpha = 1;
  background(ctx, p);
  if (assets.photos.length === 0) decoration(ctx, p, style, t);
  drawPhotos(ctx, assets, p, t);

  const midA = window_(t, 2.0, OUTRO + 0.4, 0.5);
  if (midA > 0) {
    if (assets.photos.length > 0) scrim(ctx, midA);
    watermark(ctx, assets, p, text, window_(t, 2.2, OUTRO + 0.3, 0.5));
    if (text.certified) certifiedBadge(ctx, assets, p, text.certified, t, window_(t, 3, OUTRO + 0.3, 0.4));
    lowerThird(ctx, assets, p, text, t);
  }
  intro(ctx, assets, p, style, text, t);
  outro(ctx, assets, p, style, text, t);
  ctx.restore();
}
