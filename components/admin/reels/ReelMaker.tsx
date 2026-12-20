"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { REEL_DURATION, REEL_H, REEL_MAX_PHOTOS, REEL_W, drawReelFrame, type ReelAssets } from "@/lib/reels/render";
import { loadMusic, loadReelFonts, loadReelLogo, loadReelPhotos, playReel, recordReel, recordingFormat, reelFonts, type ReelVideo } from "@/lib/reels/record";
import { REEL_LANGS, REEL_LANG_NAMES, REEL_STYLES, type ReelLang, type ReelStyleId, type ReelText } from "@/lib/reels/types";
import type { ReelMusic } from "@/lib/reels/music";

type Props = {
  slug: string;
  photos: string[];
  texts: Record<ReelLang, ReelText>;
  music: ReelMusic[];
  musicError?: string;
};

type Busy = null | "loading" | "preview" | "recording";

const SWATCHES: Record<ReelStyleId, string[]> = {
  classic: ["#111619", "#b59a6e", "#ece8dc"],
  modern: ["#ffffff", "#111619", "#b59a6e"],
  vivid: ["#0d0d0f", "#ffd000", "#3a0b12"],
};

export default function ReelMaker({ slug, photos, texts, music, musicError }: Props) {
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<ReelLang>("en");
  const [style, setStyle] = useState<ReelStyleId>("classic");
  const [musicId, setMusicId] = useState<string>("");
  const [assets, setAssets] = useState<ReelAssets | null>(null);
  const [failedPhotos, setFailedPhotos] = useState(0);
  const [busy, setBusy] = useState<Busy>(null);
  const [time, setTime] = useState(6);
  const [error, setError] = useState<string | null>(null);
  const [video, setVideo] = useState<(ReelVideo & { url: string; name: string }) | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const format = typeof window === "undefined" ? null : recordingFormat();

  // Load the photos, logo and fonts when the panel is opened
  async function openPanel() {
    setOpen(true);
    if (assets) return;
    setBusy("loading");
    try {
      const fonts = reelFonts();
      const [logo, loaded] = await Promise.all([loadReelLogo(), loadReelPhotos(photos), loadReelFonts(fonts, Object.values(texts))]);
      setAssets({ logo, photos: loaded.photos, fonts });
      setFailedPhotos(loaded.failed);
    } catch (e) {
      setError((e as Error).message || "Could not load the photos.");
    } finally {
      setBusy(null);
    }
  }

  // Still frame for the chosen moment while nothing is playing
  useEffect(() => {
    if (!assets || busy) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) drawReelFrame(ctx, assets, texts[lang], style, time);
  }, [assets, busy, texts, lang, style, time]);

  // Free the last video when leaving the page
  useEffect(() => () => {
    abortRef.current?.abort();
  }, []);
  useEffect(() => () => {
    if (video) URL.revokeObjectURL(video.url);
  }, [video]);

  const audioFor = useCallback(async () => {
    const track = music.find((m) => m.id === musicId);
    if (!track) return null;
    const ctx = (audioRef.current ??= new AudioContext());
    if (ctx.state === "suspended") await ctx.resume();
    return { ctx, buffer: await loadMusic(ctx, track.url) };
  }, [music, musicId]);

  async function run(kind: "preview" | "recording") {
    if (!assets || !canvasRef.current) return;
    setError(null);
    setBusy(kind);
    setTime(0);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      let audio = null;
      try {
        audio = await audioFor();
      } catch (e) {
        throw new Error(`Music: ${(e as Error).message || "could not be loaded"}. Choose another track or “No music”.`);
      }
      const job = { canvas: canvasRef.current, assets, text: texts[lang], style, audio, signal: ctrl.signal, onProgress: (t: number) => setTime(t) };
      if (kind === "preview") {
        await playReel(job);
      } else {
        const result = await recordReel(job);
        const name = `${slug}-reel-${lang}.${result.ext}`;
        setVideo({ ...result, url: URL.createObjectURL(result.blob), name });
      }
    } catch (e) {
      const err = e as Error;
      if (err.name !== "AbortError") setError(err.message || "Something went wrong.");
    } finally {
      abortRef.current = null;
      setBusy(null);
      setTime((t) => (t >= REEL_DURATION ? 6 : t));
    }
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={openPanel} disabled={photos.length === 0} className="btn btn-gold min-h-11 px-6 disabled:opacity-60">
          <span className="btn-label">Create reel</span>
        </button>
        <p className="text-sm text-mist">
          {photos.length === 0 ? "Add photos to the vehicle first." : `A 15-second 9:16 video (1080×1920) for Instagram, TikTok and Facebook, made in this browser.`}
        </p>
      </div>
    );
  }

  const disabled = busy !== null;
  const photoCount = Math.min(photos.length, REEL_MAX_PHOTOS);

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_300px]">
      <div className="space-y-5">
        <fieldset>
          <legend className="mb-2 text-sm text-mist">Language</legend>
          <div className="flex flex-wrap gap-2">
            {REEL_LANGS.map((l) => (
              <button
                key={l}
                type="button"
                disabled={disabled}
                aria-pressed={lang === l}
                onClick={() => setLang(l)}
                className={`rounded-full border px-4 py-2 text-sm transition disabled:opacity-60 ${lang === l ? "border-gold bg-gold/15 text-gold-light" : "border-line text-cream hover:border-gold/60"}`}
              >
                {REEL_LANG_NAMES[l]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm text-mist">Style</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {REEL_STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={disabled}
                aria-pressed={style === s.id}
                onClick={() => setStyle(s.id)}
                className={`rounded-xl border p-3 text-left transition disabled:opacity-60 ${style === s.id ? "border-gold bg-gold/10" : "border-line hover:border-gold/60"}`}
              >
                <span className="mb-2 flex gap-1">
                  {SWATCHES[s.id].map((c) => (
                    <span key={c} className="size-5 rounded-full border border-white/20" style={{ background: c }} />
                  ))}
                </span>
                <span className="block font-medium">{s.name}</span>
                <span className="block text-xs text-mist">{s.description}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="reel-music" className="mb-2 block text-sm text-mist">
            Background music
          </label>
          <select id="reel-music" value={musicId} disabled={disabled} onChange={(e) => setMusicId(e.target.value)} className="field">
            <option value="">No music</option>
            {music.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-mist">
            {musicError ? "The music list could not be loaded. " : music.length === 0 ? "No tracks yet. " : ""}
            <Link href="/admin/reel-music" className="text-gold underline-offset-2 hover:underline">
              Upload or manage music
            </Link>
          </p>
        </div>

        <div className="rounded-xl border border-line bg-ink/40 p-3 text-xs text-mist">
          Uses the first {photoCount} photo{photoCount === 1 ? "" : "s"} in the vehicle&apos;s order. Text: model and year, mileage, engine and fuel, gearbox, price
          {texts.en.certified ? ", the Royal Certified badge" : ""} and the phone and WhatsApp numbers from the site settings.
          {failedPhotos > 0 && <span className="mt-1 block text-amber-300">{failedPhotos} photo(s) could not be loaded and are left out.</span>}
        </div>

        {error && (
          <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          {busy === "preview" || busy === "recording" ? (
            <button type="button" onClick={() => abortRef.current?.abort()} className="btn btn-ghost min-h-11 px-6">
              <span className="btn-label">{busy === "recording" ? "Cancel recording" : "Stop preview"}</span>
            </button>
          ) : (
            <>
              <button type="button" disabled={disabled || !assets || !format} onClick={() => run("recording")} className="btn btn-gold min-h-11 px-6 disabled:opacity-60">
                <span className="btn-label">{busy === "loading" ? "Loading photos…" : "Create reel"}</span>
              </button>
              <button type="button" disabled={disabled || !assets} onClick={() => run("preview")} className="btn btn-ghost min-h-11 px-6 disabled:opacity-60">
                <span className="btn-label">Play preview</span>
              </button>
            </>
          )}
        </div>

        {busy === "recording" && (
          <div>
            <div className="h-2 overflow-hidden rounded-full bg-line">
              <div className="h-full bg-gold transition-[width] duration-200" style={{ width: `${(time / REEL_DURATION) * 100}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-mist">
              Recording… {Math.floor(time)} / {REEL_DURATION} s. Keep this tab on screen until it finishes.
            </p>
          </div>
        )}

        {!format && (
          <p className="text-sm text-amber-300">This browser can&apos;t record video. Please use a recent Chrome, Edge or Safari on a computer.</p>
        )}

        {video && !busy && (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4">
            <p className="mb-3 text-sm text-emerald-100">
              Your reel is ready ({video.ext.toUpperCase()}, {(video.blob.size / 1024 / 1024).toFixed(1)} MB).
              {video.ext === "webm" && " This browser can’t make MP4, so it is WebM: fine for Facebook and TikTok; for Instagram, make it in Chrome 130+ or Safari to get MP4."}
            </p>
            <div className="flex flex-wrap items-start gap-4">
              <video src={video.url} controls playsInline className="w-40 rounded-lg border border-line bg-black" />
              <a href={video.url} download={video.name} className="btn btn-gold min-h-11 px-6">
                <span className="btn-label">Download {video.ext.toUpperCase()}</span>
              </a>
            </div>
          </div>
        )}
      </div>

      <div>
        <canvas
          ref={canvasRef}
          width={REEL_W}
          height={REEL_H}
          className="mx-auto block aspect-[9/16] w-full max-w-[300px] rounded-2xl border border-line bg-black"
          aria-label="Reel preview"
        />
        <label className="mt-3 block text-xs text-mist">
          <span className="mb-1 flex justify-between">
            <span>Moment</span>
            <span>{time.toFixed(1)} s</span>
          </span>
          <input
            type="range"
            min={0}
            max={REEL_DURATION}
            step={0.1}
            value={time}
            disabled={disabled || !assets}
            onChange={(e) => setTime(Number(e.target.value))}
            className="w-full accent-[#b59a6e]"
          />
        </label>
      </div>
    </div>
  );
}
