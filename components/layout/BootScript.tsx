"use client";

import { useEffect, useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * Inline <head> script that runs before the first paint. It decides whether
 * the logo splash plays, and turns on the "hide before animating" styles.
 *
 * React only executes scripts that come from the server HTML. If it creates
 * one in the browser (for example after a client-side language switch) it
 * logs a warning and never runs it. So the tag is rendered for the server
 * HTML and hydration only, and never created in the browser.
 */
export default function BootScript({ code }: { code: string }) {
  // Server and hydration: true (the snapshot comes from the server). Any later mount: false.
  const fromServer = useSyncExternalStore(noop, () => false, () => true);

  // React may reset <html> attributes when the layout remounts on the client:
  // put back what the script set, if it is missing.
  useEffect(() => {
    const d = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) d.classList.add("js-motion");
    if (!d.dataset.splash) d.dataset.splash = "skip";
  }, []);

  return fromServer ? <script dangerouslySetInnerHTML={{ __html: code }} /> : null;
}
