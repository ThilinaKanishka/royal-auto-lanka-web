/**
 * Auto reels in the browser: loads the assets, plays the reel on a canvas and
 * records it with MediaRecorder (MP4 where the browser can, otherwise WebM).
 * No server and no outside service.
 */
import { REEL_DURATION, REEL_FPS, REEL_MAX_PHOTOS, drawReelFrame, preparePhoto, type ReelAssets, type ReelFonts } from "./render";
import type { ReelStyleId, ReelText } from "./types";

/* ----------------------------------------------------------------- assets */

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    // Without CORS the canvas becomes "tainted" and can't be recorded
    if (!src.startsWith("/")) img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** The admin layout's next/font families (CSS variables on <html>). */
function cssFamily(variable: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return v || fallback;
}

export function reelFonts(): ReelFonts {
  const si = cssFamily("--font-sans-si", "'Noto Sans Sinhala'");
  const ta = cssFamily("--font-sans-ta", "'Noto Sans Tamil'");
  return {
    display: `${cssFamily("--font-cinzel", "Georgia")}, ${si}, ${ta}, serif`,
    sans: `${cssFamily("--font-inter", "Arial")}, ${si}, ${ta}, sans-serif`,
  };
}

/** Makes sure every font face the text needs is downloaded before drawing. */
export async function loadReelFonts(fonts: ReelFonts, texts: ReelText[]) {
  const sample = texts.flatMap((t) => [t.title, t.tagline, t.outroHeading, t.priceLabel, t.callLabel, t.subtitle, ...t.specs.flatMap((s) => [s.label, s.value])]).join(" ");
  const loads: Promise<unknown>[] = [];
  for (const w of [500, 600, 700, 800]) {
    loads.push(document.fonts.load(`${w} 40px ${fonts.sans}`, sample));
    loads.push(document.fonts.load(`${w} 40px ${fonts.display}`, sample));
  }
  await Promise.allSettled(loads);
}

export type LoadedPhotos = { photos: ReelAssets["photos"]; failed: number };

export async function loadReelPhotos(urls: string[]): Promise<LoadedPhotos> {
  const picked = urls.slice(0, REEL_MAX_PHOTOS);
  const imgs = await Promise.all(picked.map(loadImage));
  const photos = imgs.filter((i): i is HTMLImageElement => i !== null).map(preparePhoto);
  return { photos, failed: picked.length - photos.length };
}

export const loadReelLogo = () => loadImage("/logo.png");

/* ------------------------------------------------------------------ music */

const decoded = new Map<string, AudioBuffer>();

export async function loadMusic(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  const hit = decoded.get(url);
  if (hit) return hit;
  const res = await fetch(url, { mode: "cors" });
  if (!res.ok) throw new Error(`Could not download the music (${res.status})`);
  const buf = await ctx.decodeAudioData(await res.arrayBuffer());
  decoded.set(url, buf);
  return buf;
}

/** Starts the track now with a short fade-in and a fade-out at the end of the reel. */
function startMusic(ctx: AudioContext, buffer: AudioBuffer, outputs: AudioNode[]) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = buffer.duration < REEL_DURATION;
  const gain = ctx.createGain();
  const t0 = ctx.currentTime;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(0.9, t0 + 0.6);
  gain.gain.setValueAtTime(0.9, t0 + REEL_DURATION - 1.8);
  gain.gain.linearRampToValueAtTime(0, t0 + REEL_DURATION - 0.1);
  src.connect(gain);
  for (const o of outputs) gain.connect(o);
  src.start(t0);
  return () => {
    try {
      src.stop();
    } catch {}
    gain.disconnect();
  };
}

/* --------------------------------------------------------------- playback */

export type ReelJob = {
  canvas: HTMLCanvasElement;
  assets: ReelAssets;
  text: ReelText;
  style: ReelStyleId;
  audio?: { ctx: AudioContext; buffer: AudioBuffer } | null;
  onProgress?: (seconds: number) => void;
  signal?: AbortSignal;
};

/** Plays the reel once on the canvas (preview), with the music on the speakers. */
export function playReel(job: ReelJob): Promise<void> {
  const ctx2d = job.canvas.getContext("2d")!;
  const stopMusic = job.audio ? startMusic(job.audio.ctx, job.audio.buffer, [job.audio.ctx.destination]) : null;
  return runTimeline(ctx2d, job).finally(() => stopMusic?.());
}

function runTimeline(ctx2d: CanvasRenderingContext2D, job: ReelJob): Promise<void> {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const tick = () => {
      try {
        if (job.signal?.aborted) return reject(job.signal.reason ?? new DOMException("Stopped", "AbortError"));
        const t = Math.min(REEL_DURATION, (performance.now() - start) / 1000);
        drawReelFrame(ctx2d, job.assets, job.text, job.style, t);
        job.onProgress?.(t);
        if (t >= REEL_DURATION) resolve();
        else requestAnimationFrame(tick);
      } catch (e) {
        reject(e);
      }
    };
    tick();
  });
}

/* -------------------------------------------------------------- recording */

const MIME_TYPES = [
  "video/mp4;codecs=avc1.640028,mp4a.40.2",
  "video/mp4;codecs=avc1.4d0028,mp4a.40.2",
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
];

/** Best format this browser can record, or null when it can't record a canvas at all. */
export function recordingFormat(): { mimeType: string; ext: "mp4" | "webm" } | null {
  if (typeof MediaRecorder === "undefined" || typeof HTMLCanvasElement.prototype.captureStream !== "function") return null;
  const mimeType = MIME_TYPES.find((m) => MediaRecorder.isTypeSupported(m));
  if (!mimeType) return null;
  return { mimeType, ext: mimeType.startsWith("video/mp4") ? "mp4" : "webm" };
}

export type ReelVideo = { blob: Blob; ext: "mp4" | "webm" };

/** Records the reel in real time (about 15 s). The tab must stay visible. */
export async function recordReel(job: ReelJob): Promise<ReelVideo> {
  const format = recordingFormat();
  if (!format) throw new Error("This browser can't record video. Please use a recent Chrome, Edge or Safari.");
  const ctx2d = job.canvas.getContext("2d")!;
  // Draw the first frame before the stream starts, so the video doesn't begin blank
  drawReelFrame(ctx2d, job.assets, job.text, job.style, 0);

  let stream: MediaStream;
  try {
    stream = job.canvas.captureStream(REEL_FPS);
  } catch {
    throw new Error("The browser blocked recording because a photo could not be loaded safely (CORS). Try again, or re-upload the photos.");
  }

  let dest: MediaStreamAudioDestinationNode | null = null;
  if (job.audio) {
    dest = job.audio.ctx.createMediaStreamDestination();
    for (const track of dest.stream.getAudioTracks()) stream.addTrack(track);
  }

  const recorder = new MediaRecorder(stream, { mimeType: format.mimeType, videoBitsPerSecond: 10_000_000, audioBitsPerSecond: 192_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const stopped = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));
  const failed = new Promise<never>((_, reject) => (recorder.onerror = () => reject(new Error("Recording failed in the browser."))));

  // Animation frames pause in a hidden tab, which would freeze the video: stop instead
  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort(job.signal?.reason);
  job.signal?.addEventListener("abort", onAbort);
  const onVisibility = () => {
    if (document.hidden) ctrl.abort(new Error("The tab was hidden, so recording stopped. Keep this tab on screen while the reel records."));
  };
  document.addEventListener("visibilitychange", onVisibility);
  const aborted = new Promise<never>((_, reject) => ctrl.signal.addEventListener("abort", () => reject(ctrl.signal.reason)));

  // Handled through the race below; these keep late rejections from being reported as unhandled
  failed.catch(() => {});
  aborted.catch(() => {});

  let stopMusic: (() => void) | null = null;
  try {
    recorder.start(500);
    if (job.audio && dest) stopMusic = startMusic(job.audio.ctx, job.audio.buffer, [dest, job.audio.ctx.destination]);
    await Promise.race([runTimeline(ctx2d, { ...job, signal: ctrl.signal }), failed, aborted]);
    // Hold the last frame a moment so the encoder writes it
    await new Promise((r) => setTimeout(r, 150));
  } finally {
    document.removeEventListener("visibilitychange", onVisibility);
    job.signal?.removeEventListener("abort", onAbort);
    ctrl.abort();
    stopMusic?.();
    if (recorder.state !== "inactive") recorder.stop();
    stream.getTracks().forEach((t) => t.stop());
  }
  await stopped;
  if (chunks.length === 0) throw new Error("The browser produced an empty video. Please try again.");
  return { blob: new Blob(chunks, { type: format.mimeType.split(";")[0] }), ext: format.ext };
}
