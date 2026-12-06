"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "next-intl";

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let scriptPromise: Promise<Turnstile | undefined> | null = null;
function loadTurnstile() {
  scriptPromise ??= new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve(window.turnstile);
    s.onerror = () => {
      scriptPromise = null;
      resolve(undefined);
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

/**
 * Hidden anti-spam fields for every public form, plus the Cloudflare Turnstile
 * check when NEXT_PUBLIC_TURNSTILE_SITE_KEY is set. Change `resetKey` after a
 * failed submission to get a fresh Turnstile token (each token works once).
 */
export default function FormGuard({ resetKey }: { resetKey?: unknown }) {
  const locale = useLocale();
  const started = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (started.current) started.current.value = String(Date.now());
  }, []);

  useEffect(() => {
    if (!SITE_KEY || !box.current) return;
    const el = box.current;
    let id: string | null = null;
    let cancelled = false;
    loadTurnstile().then((ts) => {
      if (!ts || cancelled) return;
      id = ts.render(el, { sitekey: SITE_KEY, theme: "dark", language: locale === "en" ? "en" : "auto", size: "flexible" });
    });
    return () => {
      cancelled = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [locale, resetKey]);

  return (
    <>
      {/* Bots fill in every field; people never see this one */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <input ref={started} type="hidden" name="_started" defaultValue="" />
      {SITE_KEY && <div ref={box} className="min-h-[65px]" />}
    </>
  );
}
