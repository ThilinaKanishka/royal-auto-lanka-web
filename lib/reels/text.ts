import "server-only";
import en from "@/messages/en.json";
import si from "@/messages/si.json";
import ta from "@/messages/ta.json";
import { siteConfig } from "@/config/site";
import { formatNumber } from "@/lib/vehicles";
import type { VehicleRow } from "@/lib/data/vehicles";
import { REEL_LANGS, type ReelLang, type ReelText } from "./types";

const MESSAGES = { en, si, ta } as const;

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

/** "+94771234567" -> "+94 77 123 4567" */
function displayWhatsapp(digits: string) {
  const m = digits.match(/^94(\d{2})(\d{3})(\d{4})$/);
  return m ? `+94 ${m[1]} ${m[2]} ${m[3]}` : `+${digits}`;
}

function reelText(v: VehicleRow, lang: ReelLang): ReelText {
  const m = MESSAGES[lang];
  const vm = m.vehicle;
  const fuel = vm.fuel[v.fuel];
  const engine = v.engine_cc ? `${fill(vm.engineCc, { value: formatNumber(v.engine_cc) })} · ${fuel}` : fuel;
  const subtitle = v.registration_year
    ? `${vm.short.manufactureYear} ${v.manufacture_year} · ${vm.short.registrationYear} ${v.registration_year}`
    : `${vm.short.manufactureYear} ${v.manufacture_year}`;
  return {
    brandName: siteConfig.name,
    tagline: m.hero.line1,
    title: `${v.brand} ${v.model}`.trim(),
    year: String(v.manufacture_year),
    subtitle,
    specs: [
      { label: vm.labels.mileage, value: fill(vm.mileage, { value: formatNumber(v.mileage_km) }) },
      { label: v.engine_cc ? vm.labels.engine : vm.labels.fuel, value: engine },
      { label: vm.labels.transmission, value: vm.transmission[v.transmission] },
    ],
    priceLabel: vm.priceLabel,
    price: fill(vm.price, { amount: formatNumber(Number(v.price)) }),
    negotiable: v.negotiable ? vm.negotiable : null,
    certified: v.certified ? m.inspection.badge : null,
    outroHeading: m.hero.line3,
    callLabel: vm.call,
    phone: siteConfig.phoneDisplay,
    whatsappLabel: "WhatsApp",
    whatsapp: displayWhatsapp(siteConfig.whatsapp),
    website: siteConfig.url.replace(/^https?:\/\//, ""),
  };
}

/** The reel's text in every language, for the admin reel maker. */
export function reelTexts(v: VehicleRow): Record<ReelLang, ReelText> {
  return Object.fromEntries(REEL_LANGS.map((l) => [l, reelText(v, l)])) as Record<ReelLang, ReelText>;
}
