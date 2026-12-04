"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { lockScroll, scrollToTarget } from "@/lib/scroll";
import Logo from "./Logo";
import LanguageSwitcher from "./LanguageSwitcher";
import { ArrowRight, Close, Menu } from "@/components/ui/icons";

type NavItem = { key: "inventory" | "about" | "whyUs" | "contact"; href: string; section?: string };

const NAV: NavItem[] = [
  { key: "inventory", href: "/inventory" },
  { key: "about", href: "/#about", section: "about" },
  { key: "whyUs", href: "/#why-us", section: "why-us" },
  { key: "contact", href: "#contact", section: "contact" },
];

export default function Navbar() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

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

  // Close the menu after navigating
  useEffect(() => setOpen(false), [pathname]);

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

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-700 ease-lux ${
          scrolled || open
            ? "border-b border-line bg-ink/85 backdrop-blur-xl"
            : "border-b border-transparent bg-gradient-to-b from-ink/70 to-transparent"
        }`}
      >
        <nav className="mx-auto flex h-[4.5rem] max-w-[1400px] items-center justify-between gap-4 px-5 sm:h-20 sm:px-8">
          <Logo withWordmark />

          <ul className="hidden items-center gap-8 lg:flex">
            {NAV.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  onClick={onSectionClick(item)}
                  className={`${linkClass} ${item.key === "inventory" && pathname.startsWith("/inventory") ? "text-gold" : ""}`}
                >
                  <span className="btn-label">{t(item.key)}</span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-3 sm:gap-5">
            <LanguageSwitcher className="hidden sm:flex" />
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
        className={`fixed inset-0 z-40 bg-ink/97 backdrop-blur-xl transition-[opacity,visibility] duration-700 ease-lux lg:hidden ${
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
