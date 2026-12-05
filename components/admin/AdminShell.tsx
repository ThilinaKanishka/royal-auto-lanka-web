"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/admin/actions/auth";
import { NAV_ITEMS, type NavItem } from "./nav";
import { IconCar, IconDashboard, IconExternal, IconLogout, IconPlus } from "./icons";

const ICONS = { dashboard: IconDashboard, car: IconCar, plus: IconPlus };

function isActive(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || (pathname.startsWith(item.href + "/") && !pathname.endsWith("/new"));
}

export default function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[240px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh flex-col border-r border-line bg-panel/60 p-5 lg:flex">
        <Link href="/admin" className="mb-8 flex items-center gap-3">
          <Image src="/logo.png" alt="" width={34} height={44} style={{ height: 44, width: "auto" }} />
          <span className="font-display text-sm leading-tight tracking-[0.15em] uppercase">
            Royal Auto
            <br />
            <span className="text-gold">Admin</span>
          </span>
        </Link>
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = ICONS[item.icon];
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  active ? "bg-gold/15 text-gold-light" : "text-cream/80 hover:bg-cream/5 hover:text-cream"
                }`}
              >
                <Icon />
                {item.label}
              </Link>
            );
          })}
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

      {/* Mobile bottom tabs */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        style={{ gridTemplateColumns: `repeat(${NAV_ITEMS.length}, minmax(0, 1fr))` }}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-2.5 text-[0.7rem] ${active ? "text-gold-light" : "text-cream/60"}`}
            >
              {item.icon === "plus" ? (
                <span className="grid h-7 w-7 place-items-center rounded-full bg-gold text-ink">
                  <Icon width={18} height={18} />
                </span>
              ) : (
                <Icon />
              )}
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
