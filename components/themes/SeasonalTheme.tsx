"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "@/i18n/navigation";
import { resolveActiveTheme, sriLankaToday, type PublicTheme } from "@/lib/themes";

// Everything that draws a theme is downloaded only when a theme is showing.
const ThemeRuntime = dynamic(() => import("./ThemeRuntime"), { ssr: false });

const PREVIEW_KEY = "ral-theme-preview";
const noop = () => () => {};

/**
 * Tiny always-loaded part of the seasonal themes. `themes` is usually empty.
 * Picks the theme for today (Sri Lanka time), or the theme an admin is
 * previewing (?theme-preview=<id>, checked by /api/theme-preview).
 */
export default function SeasonalTheme({ themes }: { themes: PublicTheme[] }) {
  const pathname = usePathname();
  // false while rendering on the server and hydrating: today's date is only read in the browser
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const [previewTheme, setPreviewTheme] = useState<PublicTheme | null>(null);

  useEffect(() => {
    let id: string | null = null;
    try {
      const url = new URL(window.location.href);
      id = url.searchParams.get("theme-preview");
      if (id) {
        sessionStorage.setItem(PREVIEW_KEY, id);
        url.searchParams.delete("theme-preview");
        window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
      } else id = sessionStorage.getItem(PREVIEW_KEY);
    } catch {
      // storage blocked: no preview
    }
    if (!id) return;
    let cancelled = false;
    fetch(`/api/theme-preview?id=${encodeURIComponent(id)}`, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<PublicTheme>) : null))
      .catch(() => null)
      .then((theme) => {
        if (cancelled) return;
        if (theme) setPreviewTheme(theme);
        else sessionStorage.removeItem(PREVIEW_KEY);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const active = mounted ? resolveActiveTheme(themes, sriLankaToday()) : null;
  const theme = previewTheme ?? active;
  if (!theme) return null;
  const preview = Boolean(previewTheme);
  const onPage = theme.placement === "all" || pathname === "/";
  if (!onPage && !preview) return null;

  return (
    <ThemeRuntime
      key={theme.id}
      theme={theme}
      hidden={!onPage}
      preview={preview}
      onExitPreview={() => {
        sessionStorage.removeItem(PREVIEW_KEY);
        setPreviewTheme(null);
      }}
    />
  );
}
