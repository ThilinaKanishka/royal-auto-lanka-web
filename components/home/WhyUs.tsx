import { useTranslations } from "next-intl";
import Reveal from "@/components/ui/Reveal";
import { Document, Scale, ShieldCheck, SteeringWheel } from "@/components/ui/icons";

const ITEMS = [
  { key: "inspected", Icon: ShieldCheck },
  { key: "genuine", Icon: Document },
  { key: "pricing", Icon: Scale },
  { key: "testDrive", Icon: SteeringWheel },
] as const;

export default function WhyUs() {
  const t = useTranslations("why");
  return (
    <Reveal as="section" id="why-us" className="relative mx-auto max-w-[1400px] scroll-mt-20 px-5 py-24 sm:px-8 sm:py-36" stagger={0.15}>
      <div className="mb-14 max-w-3xl sm:mb-20">
        <p data-reveal className="eyebrow mb-5">{t("eyebrow")}</p>
        <h2 data-reveal className="display-lg caps">{t("heading")}</h2>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {ITEMS.map(({ key, Icon }, i) => (
          <li
            key={key}
            data-reveal
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-panel p-7 transition-[border-color,transform] duration-700 ease-lux hover:-translate-y-1.5 hover:border-gold/40 sm:p-8"
          >
            <span className="absolute top-6 right-7 font-[family-name:var(--font-cinzel)] text-sm tracking-[0.2em] text-cream/20">
              0{i + 1}
            </span>
            <Icon className="text-gold transition-transform duration-700 ease-lux group-hover:scale-110" />
            <h3 className="mt-8 font-display text-xl leading-snug text-cream">{t(`items.${key}.title`)}</h3>
            <p className="mt-4 text-sm text-mist">{t(`items.${key}.text`)}</p>
            <span className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-gold transition-transform duration-700 ease-lux group-hover:scale-x-100" />
          </li>
        ))}
      </ul>
    </Reveal>
  );
}
