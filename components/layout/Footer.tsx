import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { siteConfig, whatsappLink } from "@/config/site";
import Logo from "./Logo";
import { Clock, Facebook, MapPin, Phone, WhatsApp } from "@/components/ui/icons";

export default function Footer() {
  const t = useTranslations("footer");
  const nav = useTranslations("nav");
  const wa = useTranslations("whatsapp");
  const locale = useLocale() as AppLocale;
  const year = new Date().getFullYear();

  const heading = "eyebrow mb-5 block";

  return (
    <footer id="contact" data-lead="footer" className="relative scroll-mt-24 border-t border-line bg-ink">
      <div className="hairline" />
      <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12 lg:gap-10">
        {/* Brand */}
        <div className="lg:col-span-3">
          <Logo size="lg" />
          <p className="mt-6 max-w-xs text-sm text-mist">{t("tagline")}</p>
          <div className="mt-6 flex gap-3">
            <a
              href={siteConfig.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("facebook")}
              className="grid h-11 w-11 place-items-center rounded-full border border-line text-cream/80 transition-colors duration-500 hover:border-gold hover:text-gold"
            >
              <Facebook />
            </a>
            <a
              href={whatsappLink(wa("general"))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("whatsapp")}
              className="grid h-11 w-11 place-items-center rounded-full border border-line text-cream/80 transition-colors duration-500 hover:border-gold hover:text-gold"
            >
              <WhatsApp width={20} height={20} />
            </a>
          </div>
        </div>

        {/* Explore */}
        <nav className="lg:col-span-2" aria-label={t("explore")}>
          <span className={heading}>{t("explore")}</span>
          <ul className="space-y-3 text-sm">
            <li><Link href="/" className="text-cream/80 transition-colors hover:text-gold">{nav("home")}</Link></li>
            <li><Link href="/inventory" className="text-cream/80 transition-colors hover:text-gold">{nav("inventory")}</Link></li>
            <li><Link href="/articles" className="text-cream/80 transition-colors hover:text-gold">{nav("articles")}</Link></li>
            <li><Link href="/tools" className="text-cream/80 transition-colors hover:text-gold">{nav("tools")}</Link></li>
            <li><Link href="/find-a-vehicle" className="text-cream/80 transition-colors hover:text-gold">{nav("findVehicle")}</Link></li>
            <li><Link href="/sell-your-vehicle" className="text-cream/80 transition-colors hover:text-gold">{nav("sellVehicle")}</Link></li>
            <li><Link href="/happy-customers" className="text-cream/80 transition-colors hover:text-gold">{nav("happyCustomers")}</Link></li>
            <li><Link href="/saved" className="text-cream/80 transition-colors hover:text-gold">{nav("saved")}</Link></li>
            <li><Link href="/#about" className="text-cream/80 transition-colors hover:text-gold">{nav("about")}</Link></li>
            <li><Link href="/#why-us" className="text-cream/80 transition-colors hover:text-gold">{nav("whyUs")}</Link></li>
          </ul>
        </nav>

        {/* Contact + hours */}
        <div className="space-y-10 sm:grid sm:grid-cols-2 sm:gap-10 sm:space-y-0 lg:col-span-3 lg:block lg:space-y-10">
          <div>
            <span className={heading}>{t("contact")}</span>
            <ul className="space-y-4 text-sm">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 shrink-0 text-gold" />
                <address className="not-italic text-cream/80">
                  {siteConfig.address[locale]}
                  <a href={siteConfig.mapLink} target="_blank" rel="noopener noreferrer" className="mt-1 block text-gold hover:text-gold-light">
                    {t("directions")} →
                  </a>
                </address>
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 shrink-0 text-gold" />
                <a href={`tel:${siteConfig.phoneLink}`} className="text-cream/80 hover:text-cream">
                  <span className="sr-only">{t("phone")}: </span>
                  {siteConfig.phoneDisplay}
                </a>
              </li>
              <li className="flex gap-3">
                <WhatsApp width={18} height={18} className="mt-0.5 shrink-0 text-gold" />
                <a href={whatsappLink(wa("general"))} target="_blank" rel="noopener noreferrer" className="text-cream/80 hover:text-cream">
                  {t("whatsapp")}
                </a>
              </li>
              <li className="flex gap-3">
                <Facebook width={18} height={18} className="mt-0.5 shrink-0 text-gold" />
                <a href={siteConfig.facebook} target="_blank" rel="noopener noreferrer" className="text-cream/80 hover:text-cream">
                  {t("facebook")}
                </a>
              </li>
            </ul>
          </div>
          <div>
            <span className={heading}>{t("hours")}</span>
            <ul className="space-y-3 text-sm">
              {siteConfig.openingHours.map((row) => (
                <li key={row.days.en} className="flex gap-3">
                  <Clock className="mt-0.5 shrink-0 text-gold" />
                  <span className="text-cream/80">
                    <span className="block text-cream">{row.days[locale]}</span>
                    {row.hours[locale]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Map */}
        <div className="lg:col-span-4">
          <span className={heading}>{t("visit")}</span>
          <div className="relative overflow-hidden rounded-2xl border border-line bg-panel">
            <iframe
              src={siteConfig.mapEmbedUrl}
              title={t("mapTitle")}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block h-72 w-full grayscale-[0.85] invert-[0.9] hue-rotate-180 contrast-[0.9] lg:h-80"
            />
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-5 py-6 pr-24 text-xs text-mist sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:pr-28">
          <p>{t("rights", { year })}</p>
          <Link href="/privacy" className="hover:text-gold">{t("privacy")}</Link>
        </div>
      </div>
    </footer>
  );
}
