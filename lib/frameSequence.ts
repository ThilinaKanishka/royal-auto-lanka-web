/**
 * Apple-style scroll video: draws pre-extracted WebP frames on a <canvas>.
 * Frames are produced by scripts/extract-frames.sh into /public/frames/<name>/.
 */

export type FrameManifest = {
  name: string;
  version?: string;
  frameCount: number;
  fps?: number;
  desktop: { width: number; height: number };
  mobile: { width: number; height: number };
};

export type FrameSet = "desktop" | "mobile";

export async function loadManifest(name: string): Promise<FrameManifest | null> {
  try {
    const res = await fetch(`/frames/${name}/manifest.json`, { cache: "no-cache" });
    if (!res.ok) return null;
    const m = (await res.json()) as FrameManifest;
    return m && m.frameCount > 0 ? m : null;
  } catch {
    return null;
  }
}

/** Phones (and data-saver mode) get the lighter, lower-resolution frames. */
export function pickFrameSet(): FrameSet {
  const small = window.matchMedia("(max-width: 767px)").matches;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return small || conn?.saveData ? "mobile" : "desktop";
}

export function frameUrl(m: FrameManifest, set: FrameSet, index: number) {
  const n = String(index + 1).padStart(4, "0");
  return `/frames/${m.name}/${set}/${n}.webp${m.version ? `?v=${m.version}` : ""}`;
}

type Options = {
  /** horizontal focus point when the frame is cropped to fill the screen (0-1) */
  focusX?: number;
  focusY?: number;
};

export class FrameSequence {
  private images: (HTMLImageElement | null)[];
  private ready: boolean[];
  private ctx: CanvasRenderingContext2D;
  private target = 0;
  private drawn = -1;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(
    private canvas: HTMLCanvasElement,
    private manifest: FrameManifest,
    private set: FrameSet,
    private options: Options = {},
  ) {
    this.images = new Array(manifest.frameCount).fill(null);
    this.ready = new Array(manifest.frameCount).fill(false);
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
  }

  get count() {
    return this.manifest.frameCount;
  }

  private load(index: number): Promise<void> {
    if (this.images[index]) return Promise.resolve();
    const img = new Image();
    img.decoding = "async";
    this.images[index] = img;
    return new Promise((resolve) => {
      img.onload = async () => {
        try {
          await img.decode();
        } catch {
          /* already decoded or not supported */
        }
        if (this.disposed) return resolve();
        this.ready[index] = true;
        // a better match for the current scroll position just arrived
        if (index === this.target || this.drawn < 0) this.render();
        resolve();
      };
      img.onerror = () => resolve();
      img.src = frameUrl(this.manifest, this.set, index);
    });
  }

  /** Load and draw the first frame (call before showing the canvas). */
  async loadFirst() {
    await this.load(0);
    this.render();
  }

  /**
   * Load every other frame in the background: first a coarse pass (every 6th
   * frame) so scrubbing works quickly, then fill in the gaps.
   */
  async loadAll(concurrency = 6) {
    const order: number[] = [];
    const seen = new Set<number>([0]);
    for (let i = 0; i < this.count; i += 6) if (!seen.has(i)) (order.push(i), seen.add(i));
    for (let i = 0; i < this.count; i++) if (!seen.has(i)) (order.push(i), seen.add(i));

    let cursor = 0;
    const worker = async () => {
      while (cursor < order.length && !this.disposed) {
        await this.load(order[cursor++]);
      }
    };
    await Promise.all(Array.from({ length: concurrency }, worker));
  }

  /** Show the frame for a scroll progress between 0 and 1. */
  setProgress(progress: number) {
    const p = Math.min(1, Math.max(0, progress));
    this.target = Math.round(p * (this.count - 1));
    this.render();
  }

  private nearestReady(index: number) {
    if (this.ready[index]) return index;
    for (let d = 1; d < this.count; d++) {
      if (this.ready[index - d]) return index - d;
      if (this.ready[index + d]) return index + d;
    }
    return -1;
  }

  private render() {
    if (this.disposed) return;
    const idx = this.nearestReady(this.target);
    if (idx < 0 || idx === this.drawn) return;
    const img = this.images[idx];
    if (!img) return;
    this.drawCover(img);
    this.drawn = idx;
  }

  private drawCover(img: HTMLImageElement) {
    const { width: cw, height: ch } = this.canvas;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!iw || !ih || !cw || !ch) return;
    const scale = Math.max(cw / iw, ch / ih);
    const w = iw * scale;
    const h = ih * scale;
    const fx = this.options.focusX ?? 0.5;
    const fy = this.options.focusY ?? 0.5;
    const x = (cw - w) * fx;
    const y = (ch - h) * fy;
    this.ctx.drawImage(img, x, y, w, h);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    this.ctx.imageSmoothingQuality = "high";
    this.drawn = -1;
    this.render();
  }

  dispose() {
    this.disposed = true;
    this.resizeObserver.disconnect();
    for (const img of this.images) if (img) img.onload = img.onerror = null;
    this.images = [];
  }
}
