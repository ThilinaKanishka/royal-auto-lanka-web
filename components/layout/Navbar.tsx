"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { lockScroll, scrollToTarget } from "@/lib/scroll";
import { TOOLS } from "@/lib/tools";
import Logo from "./Logo";
import LanguageSwitcher from "./LanguageSwitcher";
import ToolIcon from "@/components/tools/ToolIcon";
import { useSavedList } from "@/lib/local-list";
import { ArrowRight, ChevronDown, Close, Menu, Heart, Search, Upload } from "@/components/ui/icons";

type NavItem = { key: "inventory" | "articles" | "tools" | "about" | "whyUs" | "contact"; href: string; section?: string };

const NAV: NavItem[] = [
  { key: "inventory", href: "/inventory" },
  { key: "articles", href: "/articles" },
  { key: "tools", href: "/tools" },
  { key: "about", href: "/#about", section: "about" },
  { key: "whyUs", href: "/#why-us", section: "why-us" },
  { key: "contact", href: "#contact", section: "contact" },
];

/** Services listed under "Tools" (they are forms, not tools). */
const SERVICES = [
  { key: "findVehicle" as const, href: "/find-a-vehicle", Icon: Search },
  { key: "sellVehicle" as const, href: "/sell-your-vehicle", Icon: Upload },
];

/** Heart with the number of saved vehicles. */
function SavedLink({ label }: { label: string }) {
  const { list } = useSavedList();
  return (
    <Link href="/saved" aria-label={list.length ? `${label} (${list.length})` : label} title={label} className="relative grid h-11 w-11 place-items-center rounded-full border border-line text-cream transition-colors hover:border-gold hover:text-gold">
      <Heart filled={list.length > 0} width={19} height={19} className={list.length ? "text-gold" : ""} />
      {list.length > 0 && (
        <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[0.68rem] font-semibold text-ink">{list.length}</span>
      )}
    </Link>
  );
}

export default function Navbar() {
  const t = useTranslations("nav");
  const tt = useTranslations("tools");
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [mobileTools, setMobileTools] = useState(false);
  const toolsRef = useRef<HTMLLIElement>(null);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    // close menus after navigating
    setLastPath(pathname);
    setToolsOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const wasOpen = useRef(false);
  useEffect(() => {
    // only touch scrolling when the menu actually opens/closes
    if (open !== wasOpen.current) lockScroll(open);
    wasOpen.current = open;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Desktop "Tools" dropdown: close on outside click or Escape
  useEffect(() => {
    if (!toolsOpen) return;
    const onDown = (e: PointerEvent) => !toolsRef.current?.contains(e.target as Node) && setToolsOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setToolsOpen(false);
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [toolsOpen]);

  /** Section links scroll smoothly when the section is on the current page */
  const onSectionClick = (item: NavItem) => (e: MouseEvent) => {
    if (!item.section) return;
    const onPage = document.getElementById(item.section);
    if (onPage) {
      e.preventDefault();
      setOpen(false);
      // wait for the mobile menu to release scrolling
      requestAnimationFrame(() => scrollToTarget(item.section!));
    }
  };

  const linkClass =
    "relative py-2 text-[0.82rem] text-cream/80 transition-colors duration-500 hover:text-cream after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-700 after:ease-lux hover:after:scale-x-100";
  const isCurrent = (item: NavItem) => !item.section && pathname.startsWith(item.href);

  return (
    <>
      <header
        data-season-anchor="navbar"
        className={`fixed inset-x-0 top-[var(--theme-banner-h,0px)] z-50 transition-[background-color,border-color,backdrop-filter] duration-700 ease-lux ${
          scrolled || open || toolsOpen
            ? "border-b border-line bg-ink/85 backdrop-blur-xl"
            : "border-b border-transparent bg-linear-to-b from-ink/70 to-transparent bg-no-repeat"
        }`}
      >
        <nav className="mx-auto flex h-[4.5rem] max-w-[1400px] items-center justify-between gap-4 px-5 sm:h-20 sm:px-8">
          {/* anchor for seasonal decorations (e.g. the Christmas hat) */}
          <div data-season-anchor="logo" className="relative shrink-0">
            <Logo withWordmark />
          </div>

          <ul className="hidden items-center gap-6 lg:flex xl:gap-8">
            {NAV.map((item) =>
              item.key === "tools" ? (
                <li key={item.key} ref={toolsRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setToolsOpen((o) => !o)}
                    aria-expanded={toolsOpen}
                    aria-controls="tools-menu"
                    className={`${linkClass} inline-flex items-center gap-1.5 ${pathname.startsWith("/tools") ? "text-gold" : ""}`}
                  >
                    <span className="btn-label">{t("tools")}</span>
                    <ChevronDown className={`transition-transform duration-300 ${toolsOpen ? "rotate-180" : ""}`} />
                  </button>
                  <div
                    id="tools-menu"
                    className={`absolute top-full left-1/2 mt-4 w-[34rem] -translate-x-1/2 rounded-2xl border border-line bg-ink/95 p-3 shadow-2xl backdrop-blur-xl transition-[opacity,visibility,transform] duration-300 ${
                      toolsOpen ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0"
                    }`}
                  >
                    <div className="grid grid-cols-2 gap-1">
                      {TOOLS.map((tool) => (
                        <Link
                          key={tool.key}
                          href={tool.path}
                          tabIndex={toolsOpen ? 0 : -1}
                          className={`flex gap-3 rounded-xl p-3 transition-colors hover:bg-cream/5 ${pathname === tool.path ? "bg-gold/10" : ""}`}
                        >
                          <ToolIcon tool={tool.key} className="mt-0.5 shrink-0 text-gold" />
                          <span>
                            <span className="block text-sm text-cream">{tt(`items.${tool.key}.title`)}</span>
                            <span className="mt-0.5 block text-xs leading-snug text-mist">{tt(`items.${tool.key}.short`)}</span>
                          </span>
                        </Link>
                      ))}
                    </div>
                    <div className="mt-1 grid grid-cols-2 gap-1 border-t border-line pt-1">
                      {SERVICES.map((sv) => (
                        <Link key={sv.key} href={sv.href} tabIndex={toolsOpen ? 0 : -1} className={`flex items-center gap-3 rounded-xl p-3 text-sm text-cream transition-colors hover:bg-cream/5 ${pathname === sv.href ? "bg-gold/10" : ""}`}>
                          <sv.Icon className="shrink-0 text-gold" />
                          {t(sv.key)}
                        </Link>
                      ))}
                    </div>
                    <Link href="/tools" tabIndex={toolsOpen ? 0 : -1} className="mt-1 flex items-center justify-center gap-2 rounded-xl border-t border-line p-3 text-sm text-gold hover:text-gold-light">
                      {tt("all")} <ArrowRight />
                    </Link>
                  </div>
                </li>
              ) : (
                <li key={item.key} className={item.key === "whyUs" ? "hidden xl:block" : undefined}>
                  <Link href={item.href} onClick={onSectionClick(item)} className={`${linkClass} ${isCurrent(item) ? "text-gold" : ""}`}>
                    <span className="btn-label">{t(item.key)}</span>
                  </Link>
                </li>
              ),
            )}
          </ul>

          <div className="flex items-center gap-3 sm:gap-5">
            <LanguageSwitcher className="hidden sm:flex" />
            <SavedLink label={t("saved")} />
            <Link href="/inventory" className="btn btn-gold hidden min-h-0 px-5 py-2.5 md:inline-flex">
              <span className="btn-label whitespace-nowrap">{t("browse")}</span>
            </Link>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? t("closeMenu") : t("openMenu")}
              className="grid h-11 w-11 place-items-center rounded-full border border-line text-cream transition-colors hover:border-gold lg:hidden"
            >
              {open ? <Close /> : <Menu />}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        className={`fixed inset-0 z-[45] bg-ink/97 backdrop-blur-xl transition-[opacity,visibility] duration-700 ease-lux lg:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
        aria-hidden={!open}
        data-lenis-prevent
      >
        <div className="flex h-full flex-col overflow-y-auto px-6 pt-28 pb-10 sm:px-10">
          <ul className="flex flex-col gap-1">
            {[{ key: "home" as const, href: "/" }, ...NAV].map((item, i) => (
              <li
                key={item.key}
                className={`transition-all duration-700 ease-lux ${open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}
                style={{ transitionDelay: open ? `${120 + i * 70}ms` : "0ms" }}
              >
                {item.key === "tools" ? (
                  <>
                    <button
                      type="button"
                      tabIndex={open ? 0 : -1}
                      onClick={() => setMobileTools((o) => !o)}
                      aria-expanded={mobileTools}
                      className="flex w-full items-center justify-between border-b border-line py-4 font-display text-2xl text-cream sm:text-3xl"
                    >
                      <span className="caps">{t("tools")}</span>
                      <ChevronDown width={22} height={22} className={`text-gold transition-transform duration-300 ${mobileTools ? "rotate-180" : ""}`} />
                    </button>
                    {mobileTools && (
                      <ul className="border-b border-line py-2">
                        {TOOLS.map((tool) => (
                          <li key={tool.key}>
                            <Link href={tool.path} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className="flex items-center gap-3 py-3 pl-1 text-base text-cream/85">
                              <ToolIcon tool={tool.key} className="shrink-0 text-gold" />
                              {tt(`items.${tool.key}.title`)}
                            </Link>
                          </li>
                        ))}
                        {SERVICES.map((sv) => (
                          <li key={sv.key}>
                            <Link href={sv.href} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className="flex items-center gap-3 py-3 pl-1 text-base text-cream/85">
                              <sv.Icon className="shrink-0 text-gold" />
                              {t(sv.key)}
                            </Link>
                          </li>
                        ))}
                        <li>
                          <Link href="/tools" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className="flex items-center gap-2 py-3 pl-1 text-sm text-gold">
                            {tt("all")} <ArrowRight />
                          </Link>
                        </li>
                      </ul>
                    )}
                  </>
                ) : (
                  <Link
                    href={item.href}
                    tabIndex={open ? 0 : -1}
                    onClick={(e) => {
                      if ("section" in item) onSectionClick(item as NavItem)(e);
                      setOpen(false);
                    }}
                    className="flex items-center justify-between border-b border-line py-4 font-display text-2xl text-cream sm:text-3xl"
                  >
                    <span className="caps">{t(item.key)}</span>
                    <ArrowRight className="text-gold" />
                  </Link>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex flex-col gap-6 pt-10">
            <LanguageSwitcher className="text-base sm:hidden" onSwitch={() => setOpen(false)} />
            <Link href="/inventory" tabIndex={open ? 0 : -1} className="btn btn-gold w-full">
              <span className="btn-label">{t("browse")}</span>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
