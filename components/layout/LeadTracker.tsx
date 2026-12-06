"use client";

import { useEffect } from "react";
import { usePathname } from "@/i18n/navigation";

function send(url: string, data: unknown) {
  const body = JSON.stringify(data);
  if (!navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }))) {
    fetch(url, { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
  }
}

/**
 * Counts clicks on WhatsApp and phone links anywhere on the site (which page,
 * which vehicle; nothing about the visitor). A link can name its place with
 * data-lead="source"; otherwise the page decides.
 */
export default function LeadTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const href = a.getAttribute("href") ?? "";
      const kind = href.startsWith("tel:") ? "call" : /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(href) ? "whatsapp" : null;
      if (!kind) return;
      const path = location.pathname.replace(/^\/(en|si|ta)(?=\/|$)/, "") || "/";
      const slug = path.match(/^\/inventory\/([^/]+)/)?.[1];
      const source = a.closest("[data-lead]")?.getAttribute("data-lead") ?? (slug ? "vehicle_page" : path === "/" ? "home" : path.split("/")[1] || "home");
      send("/api/track", { kind, source, page: path, slug });
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}

/** Put on a vehicle page: records one view (the server ignores repeats that day). */
export function VehicleView({ slug }: { slug: string }) {
  const pathname = usePathname();
  useEffect(() => {
    send("/api/view", { slug });
  }, [slug, pathname]);
  return null;
}
