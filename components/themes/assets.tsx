"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import manifest from "./asset-manifest.json";

/**
 * Replaceable theme assets. Files in /public/themes/<theme>/<name>.(json|webp|png|svg)
 * are listed in asset-manifest.json by scripts/theme-assets.mjs. When a file
 * exists it is used; otherwise the built-in SVG drawing is shown.
 */
const files = manifest as Record<string, Record<string, string>>;

export function assetUrl(theme: string, name: string): string | null {
  return files[theme]?.[name] ?? null;
}
const isLottie = (url: string) => /\.json(\?|$)/i.test(url);

/** Loads a raster/SVG asset for drawing on a canvas (null until loaded, or if there is none / it is Lottie). */
export function useAssetImage(theme: string, name: string): HTMLImageElement | null {
  const url = assetUrl(theme, name);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!url || isLottie(url)) return;
    const i = new Image();
    i.decoding = "async";
    i.onload = () => setImg(i);
    i.src = url;
    return () => {
      i.onload = null;
    };
  }, [url]);
  return img;
}

/**
 * For canvas drawing: the owner's file if there is one (and it loads),
 * otherwise the built-in SVG drawing. Returned as a ref so a running
 * animation picks up the better image as soon as it arrives.
 */
export function useAssetImageOr(theme: string, name: string, fallbackSvg: string) {
  const ref = useRef<HTMLImageElement | null>(null);
  const url = assetUrl(theme, name);
  useEffect(() => {
    let cancelled = false;
    const fallback = new Image();
    fallback.onload = () => {
      if (!cancelled && !ref.current) ref.current = fallback;
    };
    fallback.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(fallbackSvg)}`;
    if (url && !isLottie(url)) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (!cancelled) ref.current = img;
      };
      img.src = url;
    }
    return () => {
      cancelled = true;
    };
  }, [url, fallbackSvg]);
  return ref;
}

type ArtProps = {
  theme: string;
  name: string;
  /** drawn when there is no file */
  fallback: ReactNode;
  className?: string;
  style?: CSSProperties;
  paused?: boolean;
  loop?: boolean;
};

/** An asset as an element: Lottie animation, image, or the SVG fallback. */
export function ThemeArt({ theme, name, fallback, className, style, paused = false, loop = true }: ArtProps) {
  const url = assetUrl(theme, name);
  if (!url) return <>{fallback}</>;
  if (isLottie(url)) return <LottieArt url={url} className={className} style={style} paused={paused} loop={loop} />;
  // eslint-disable-next-line @next/next/no-img-element -- decorative, already sized by the theme
  return <img src={url} alt="" aria-hidden draggable={false} className={className} style={{ objectFit: "contain", ...style }} />;
}

type LottieAnim = { play(): void; pause(): void; destroy(): void };

function LottieArt({ url, className, style, paused, loop }: { url: string; className?: string; style?: CSSProperties; paused: boolean; loop: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const anim = useRef<LottieAnim | null>(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    let cancelled = false;
    // lottie (≈150 KB) is only downloaded when a theme actually uses a Lottie file
    import("lottie-web/build/player/lottie_light").then(({ default: lottie }) => {
      if (cancelled || !box.current) return;
      anim.current = lottie.loadAnimation({ container: box.current, renderer: "svg", loop, autoplay: !pausedRef.current, path: url });
    });
    return () => {
      cancelled = true;
      anim.current?.destroy();
      anim.current = null;
    };
  }, [url, loop]);

  useEffect(() => {
    pausedRef.current = paused;
    if (paused) anim.current?.pause();
    else anim.current?.play();
  }, [paused]);

  return <div ref={box} aria-hidden className={className} style={style} />;
}
