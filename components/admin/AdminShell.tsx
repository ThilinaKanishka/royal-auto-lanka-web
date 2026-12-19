"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/admin/actions/auth";
import { NAV_GROUPS, NAV_ITEMS, type NavIcon, type NavItem } from "./nav";
import {
  IconArticle,
  IconCalendar,
  IconCar,
  IconChart,
  IconChat,
  IconClose,
  IconDashboard,
  IconExternal,
  IconGauge,
  IconInbox,
  IconLogout,
  IconMore,
  IconPlus,
  IconSettings,
  IconShip,
  IconSparkle,
  IconTag,
  IconTools,
} from "./icons";

const ICONS: Record<NavIcon, typeof IconCar> = {
  dashboard: IconDashboard,
  car: IconCar,
  plus: IconPlus,
  article: IconArticle,
  inbox: IconInbox,
  tools: IconTools,
  settings: IconSettings,
  ship: IconShip,
  calendar: IconCalendar,
  chart: IconChart,
  gauge: IconGauge,
  tag: IconTag,
  sparkle: IconSparkle,
  chat: IconChat,
};

function isActive(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(item.href + "/");
}

export default function AdminShell({ email, badges = {}, children }: { email: string; badges?: Record<string, number>; children: ReactNode }) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    // close the "More" sheet after navigating
    setLastPath(pathname);
    setMoreOpen(false);
  }

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [moreOpen]);

  const primary = NAV_ITEMS.filter((i) => i.primary);
  const secondary = NAV_ITEMS.filter((i) => !i.primary);
  const moreActive = secondary.some((i) => isActive(pathname, i));

  const Badge = ({ href }: { href: string }) =>
    badges[href] ? (
      <span className="ml-auto min-w-5 rounded-full bg-gold px-1.5 text-center text-[0.68rem] leading-5 font-semibold text-ink">{badges[href]}</span>
    ) : null;

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[248px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh flex-col overflow-y-auto border-r border-line bg-panel/60 p-5 lg:flex">
        <Link href="/admin" className="mb-7 flex items-center gap-3">
          <Image src="/logo.png" alt="" width={34} height={44} style={{ height: 44, width: "auto" }} />
          <span className="font-display text-sm leading-tight tracking-[0.15em] uppercase">
            Royal Auto
            <br />
            <span className="text-gold">Admin</span>
          </span>
        </Link>
        <nav className="flex flex-col gap-5">
          {NAV_GROUPS.map((group, gi) => (
            <div key={gi}>
              {group.title && <p className="mb-1.5 px-3 text-[0.68rem] font-semibold tracking-[0.18em] text-mist uppercase">{group.title}</p>}
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const Icon = ICONS[item.icon];
                  const active = isActive(pathname, item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
                        active ? "bg-gold/15 text-gold-light" : "text-cream/80 hover:bg-cream/5 hover:text-cream"
                      }`}
                    >
                      <Icon />
                      {item.label}
                      <Badge href={item.href} />
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-line pt-4 text-sm">
          <a href="/en" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-cream/70 hover:text-cream">
            <IconExternal /> View website
          </a>
          <form action={signOut}>
            <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-cream/70 hover:text-cream">
              <IconLogout /> Log out
            </button>
          </form>
          <p className="truncate px-3 pt-2 text-xs text-mist" title={email}>{email}</p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-ink/90 px-4 py-2.5 backdrop-blur lg:hidden">
        <Link href="/admin" className="flex items-center gap-2.5">
          <Image src="/logo.png" alt="" width={25} height={32} style={{ height: 32, width: "auto" }} />
          <span className="font-display text-xs tracking-[0.15em] uppercase">
            Royal Auto <span className="text-gold">Admin</span>
          </span>
        </Link>
        <div className="flex items-center gap-1">
          <a href="/en" target="_blank" className="grid h-10 w-10 place-items-center rounded-full text-cream/70" aria-label="View website">
            <IconExternal />
          </a>
          <form action={signOut}>
            <button className="grid h-10 w-10 place-items-center rounded-full text-cream/70" aria-label="Log out">
              <IconLogout />
            </button>
          </form>
        </div>
      </header>

      <main className="min-w-0 px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:py-10">{children}</main>

      {/* Mobile "More" sheet */}
      {secondary.length > 0 && (
        <div className={`fixed inset-0 z-40 lg:hidden ${moreOpen ? "" : "pointer-events-none"}`} aria-hidden={!moreOpen}>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close menu"
            onClick={() => setMoreOpen(false)}
            className={`absolute inset-0 bg-black/60 transition-opacity ${moreOpen ? "opacity-100" : "opacity-0"}`}
          />
          <div
            id="admin-more"
            className={`absolute inset-x-0 bottom-0 max-h-[80svh] overflow-y-auto rounded-t-3xl border-t border-line bg-panel px-4 pt-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] transition-transform duration-300 ${
              moreOpen ? "translate-y-0" : "translate-y-full"
            }`}
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-sm tracking-[0.15em] uppercase">More</p>
              <button type="button" onClick={() => setMoreOpen(false)} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full text-cream/70">
                <IconClose />
              </button>
            </div>
            {NAV_GROUPS.map((group, gi) => {
              const items = group.items.filter((i) => !i.primary);
              if (!items.length) return null;
              return (
                <div key={gi} className="mb-4">
                  {group.title && <p className="mb-1.5 text-[0.68rem] font-semibold tracking-[0.18em] text-mist uppercase">{group.title}</p>}
                  <div className="grid grid-cols-2 gap-2">
                    {items.map((item) => {
                      const Icon = ICONS[item.icon];
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          tabIndex={moreOpen ? 0 : -1}
                          className={`flex items-center gap-2.5 rounded-xl border px-3 py-3 text-sm ${
                            isActive(pathname, item) ? "border-gold/50 bg-gold/10 text-gold-light" : "border-line text-cream/85"
                          }`}
                        >
                          <Icon width={18} height={18} />
                          {item.label}
                          <Badge href={item.href} />
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile bottom tabs */}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 grid border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        style={{ gridTemplateColumns: `repeat(${primary.length + (secondary.length ? 1 : 0)}, minmax(0, 1fr))` }}
      >
        {primary.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(pathname, item) && !moreOpen;
          return (
            <Link key={item.href} href={item.href} className={`relative flex flex-col items-center gap-1 py-2.5 text-[0.7rem] ${active ? "text-gold-light" : "text-cream/60"}`}>
              <Icon />
              {item.label}
              {badges[item.href] ? <span className="absolute top-1.5 left-1/2 ml-2 h-2 w-2 rounded-full bg-gold" /> : null}
            </Link>
          );
        })}
        {secondary.length > 0 && (
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            aria-expanded={moreOpen}
            aria-controls="admin-more"
            className={`flex flex-col items-center gap-1 py-2.5 text-[0.7rem] ${moreOpen || moreActive ? "text-gold-light" : "text-cream/60"}`}
          >
            <IconMore />
            More
          </button>
        )}
      </nav>
    </div>
  );
}
