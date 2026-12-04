"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useIntro } from "./IntroContext";

const FADE_MS = 800;
const START_TIMEOUT_MS = 2000;

/**
 * Full-screen logo intro shown once per browser session.
 * Whether it plays is decided before first paint by the inline script in the
 * layout (it sets <html data-splash="play">), so there is never a flash of
 * the page underneath.
 */
export default function Splash() {
  const t = useTranslations("splash");
  const { setIntroDone } = useIntro();
  const videoRef = useRef<HTMLVideoElement>(null);
  const finished = useRef(false);
  const [phase, setPhase] = useState<"show" | "leaving" | "gone">("show");

  const finish = useCallback(
    (instant: boolean) => {
      if (finished.current) return;
      finished.current = true;
      const end = () => {
        document.documentElement.setAttribute("data-splash", "done");
        setPhase("gone");
        setIntroDone(true);
      };
      if (instant) {
        end();
      } else {
        setPhase("leaving");
        window.setTimeout(end, FADE_MS);
      }
    },
    [setIntroDone],
  );

  useEffect(() => {
    const html = document.documentElement;
    if (html.getAttribute("data-splash") !== "play" || finished.current) {
      finished.current = true;
      setPhase("gone");
      setIntroDone(true);
      return;
    }

    const video = videoRef.current;
    if (!video) return finish(true);

    let started = false;
    // Skip immediately if playback has not started within 2 seconds
    const timeout = window.setTimeout(() => {
      if (!started) finish(true);
    }, START_TIMEOUT_MS);

    const onPlaying = () => {
      started = true;
      window.clearTimeout(timeout);
    };
    const onEnded = () => finish(false);
    const onError = () => finish(true);

    video.addEventListener("playing", onPlaying);
    video.addEventListener("ended", onEnded);
    video.addEventListener("error", onError);

    // Load the video only now (never for visitors who skip the intro)
    video.muted = true;
    const webm = video.canPlayType('video/webm; codecs="vp9"');
    video.src = webm ? "/videos/logo-intro-web.webm" : "/videos/logo-intro-web.mp4";
    video.play().catch(() => finish(true));

    return () => {
      window.clearTimeout(timeout);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", onError);
    };
  }, [finish, setIntroDone]);

  if (phase === "gone") return null;

  return (
    <div
      className={`splash fixed inset-0 z-[90] items-center justify-center overflow-hidden bg-splash transition-opacity ease-in-out ${
        phase === "leaving" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      <video
        ref={videoRef}
        className="splash-video"
        muted
        playsInline
        autoPlay
        preload="auto"
        disablePictureInPicture
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={() => finish(false)}
        className="absolute right-5 bottom-5 rounded-full border border-ink/20 px-5 py-2 text-sm font-medium text-ink/70 transition-colors duration-500 hover:border-ink/50 hover:text-ink sm:right-8 sm:bottom-8"
      >
        <span className="btn-label">{t("skip")}</span>
      </button>
    </div>
  );
}
