"use client";

import { useEffect, useState, type ComponentType } from "react";
import dynamic from "next/dynamic";
import { useLocale, useTranslations } from "next-intl";
import type { AppLocale } from "@/i18n/routing";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { isReligious, type PublicTheme, type ThemeKind } from "@/lib/themes";
import { useIsMobile, usePageVisible, type AnimProps } from "./engine";
import Banner from "./Banner";
import "./themes.css";

// Each festival's drawings are a separate download.
const ANIMATIONS: Partial<Record<ThemeKind, ComponentType<AnimProps>>> = {
  christmas: dynamic(() => import("./kinds/Christmas"), { ssr: false }),
  newyear: dynamic(() => import("./kinds/NewYear"), { ssr: false }),
  avurudu: dynamic(() => import("./kinds/Avurudu"), { ssr: false }),
  vesak: dynamic(() => import("./kinds/Vesak"), { ssr: false }),
  poson: dynamic(() => import("./kinds/Poson"), { ssr: false }),
};

/** Only the New Year bird has a sound (never Vesak or Poson). */
const HAS_SOUND: Partial<Record<ThemeKind, boolean>> = { avurudu: true };

function readFlag(storage: "local" | "session", key: string) {
  try {
    return (storage === "local" ? localStorage : sessionStorage).getItem(key) === "1";
  } catch {
    return false;
  }
}
function writeFlag(storage: "local" | "session", key: string, on: boolean) {
  try {
    const s = storage === "local" ? localStorage : sessionStorage;
    if (on) s.setItem(key, "1");
    else s.removeItem(key);
  } catch {
    // storage blocked: the choice lasts until the page reloads
  }
}

type Props = { theme: PublicTheme; hidden: boolean; preview: boolean; onExitPreview: () => void };

export default function ThemeRuntime({ theme, hidden, preview, onExitPreview }: Props) {
  const t = useTranslations("season");
  const locale = useLocale() as AppLocale;
  const reduced = useReducedMotion();
  const visible = usePageVisible();
  const mobile = useIsMobile();

  const animKey = `ral-theme-anim-off:${theme.id}`;
  const soundKey = `ral-theme-sound:${theme.id}`;
  const bannerKey = `ral-theme-banner-closed:${theme.id}`;
  const [animOff, setAnimOff] = useState(() => readFlag("local", animKey));
  const [soundOn, setSoundOn] = useState(() => readFlag("local", soundKey));
  const [bannerClosed, setBannerClosed] = useState(() => readFlag("session", bannerKey));

  // Colour accents for the navbar etc. (see themes.css)
  useEffect(() => {
    if (hidden) return;
    const html = document.documentElement;
    html.dataset.season = theme.kind;
    return () => {
      delete html.dataset.season;
    };
  }, [theme.kind, hidden]);

  // Decorations outside the layer (e.g. navbar lights) pause with the tab too
  useEffect(() => {
    const html = document.documentElement;
    if (visible) delete html.dataset.seasonPaused;
    else html.dataset.seasonPaused = "";
    return () => {
      delete html.dataset.seasonPaused;
    };
  }, [visible]);

  const Animation = ANIMATIONS[theme.kind];
  const canAnimate = Boolean(Animation) && !reduced;
  const animate = canAnimate && !animOff && !hidden;
  const sound = HAS_SOUND[theme.kind] && !isReligious(theme.kind);

  return (
    <>
      {!hidden && !bannerClosed && (
        <Banner
          theme={theme}
          locale={locale}
          onClose={() => {
            setBannerClosed(true);
            writeFlag("session", bannerKey, true);
          }}
        />
      )}

      {animate && Animation && (
        <div className="season-layer" data-paused={visible ? undefined : ""} aria-hidden>
          <Animation theme={theme} locale={locale} intensity={theme.intensity} mobile={mobile} paused={!visible} soundOn={Boolean(sound && soundOn)} />
        </div>
      )}

      {canAnimate && !hidden && (
        <div className="season-controls">
          {sound && animate && (
            <button
              type="button"
              onClick={() => {
                setSoundOn(!soundOn);
                writeFlag("local", soundKey, !soundOn);
              }}
              aria-pressed={soundOn}
              aria-label={soundOn ? t("soundOff") : t("soundOn")}
              title={soundOn ? t("soundOff") : t("soundOn")}
              className="season-btn"
            >
              {soundOn ? <SpeakerOn /> : <SpeakerOff />}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setAnimOff(!animOff);
              writeFlag("local", animKey, !animOff);
            }}
            aria-pressed={!animOff}
            aria-label={animOff ? t("animOn") : t("animOff")}
            title={animOff ? t("animOn") : t("animOff")}
            className="season-btn"
          >
            <Sparkle off={animOff} />
          </button>
        </div>
      )}

      {preview && (
        <div className="season-preview" lang="en">
          <span>
            Theme preview (only you can see this){hidden ? ". This theme shows on the home page only." : ""}
            {reduced ? " Animations are hidden because your device asks for reduced motion." : ""}
          </span>
          <button type="button" onClick={onExitPreview}>Exit preview</button>
        </div>
      )}
    </>
  );
}

const svg = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
function Sparkle({ off }: { off: boolean }) {
  return (
    <svg {...svg}>
      <path d="M12 3c.5 4.2 2.8 6.5 7 7-4.2.5-6.5 2.8-7 7-.5-4.2-2.8-6.5-7-7 4.2-.5 6.5-2.8 7-7Z" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}
function SpeakerOn() {
  return (
    <svg {...svg}>
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </svg>
  );
}
function SpeakerOff() {
  return (
    <svg {...svg}>
      <path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" />
      <path d="m16 10 4 4m0-4-4 4" />
    </svg>
  );
}
