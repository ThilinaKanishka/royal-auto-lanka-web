import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { formatNumber, vehicleName, type Vehicle } from "@/lib/vehicles";
import { ArrowRight } from "@/components/ui/icons";
import CardActions from "./CardActions";
import CertifiedBadge from "./CertifiedBadge";

type Props = {
  vehicle: Vehicle;
  /** load the photo eagerly (first cards on screen) */
  priority?: boolean;
  reveal?: boolean;
};

export default function VehicleCard({ vehicle: v, priority = false, reveal = false }: Props) {
  const t = useTranslations("vehicle");
  const name = vehicleName(v);

  const specs: { label: string; value: string }[] = [
    { label: t("short.manufactureYear"), value: String(v.manufactureYear) },
    { label: t("short.registrationYear"), value: v.registrationYear ? String(v.registrationYear) : t("unregistered") },
    { label: t("labels.mileage"), value: t("mileage", { value: formatNumber(v.mileageKm) }) },
    { label: t("labels.fuel"), value: t(`fuel.${v.fuel}`) },
    { label: t("labels.transmission"), value: t(`transmission.${v.transmission}`) },
    { label: t("labels.owners"), value: String(v.owners) },
  ];

  return (
    <article
      {...(reveal ? { "data-reveal": true } : {})}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-panel transition-[transform,border-color,box-shadow] duration-700 ease-lux hover:-translate-y-2 hover:border-gold/40 hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]"
    >
      <Link href={`/inventory/${v.slug}`} className="flex h-full flex-col focus-visible:outline-none">
        <div className="relative aspect-[16/10] overflow-hidden bg-ink">
          {v.images[0] && (
            <Image
              src={v.images[0]}
              alt={name}
              fill
              priority={priority}
              sizes="(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 100vw"
              className={`object-cover transition-transform duration-[1.6s] ease-lux group-hover:scale-[1.06] ${v.sold ? "grayscale-[0.7]" : ""}`}
            />
          )}
          <div className="absolute inset-0 bg-linear-to-t from-panel/80 via-transparent to-transparent" />
          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            {v.sold && (
              <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold text-ink">
                <span className="btn-label">{t("sold")}</span>
              </span>
            )}
            {v.featured && !v.sold && (
              <span className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink">
                <span className="btn-label">{t("featured")}</span>
              </span>
            )}
            {v.certified && <CertifiedBadge />}
          </div>
          {!v.sold && v.negotiable && (
            <span className="absolute top-4 right-4 rounded-full border border-gold/60 bg-ink/60 px-3 py-1 text-xs text-gold-light backdrop-blur">
              {t("negotiable")}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <p className="eyebrow mb-1">{v.brand}</p>
          <h3 className="font-display text-xl leading-snug text-cream sm:text-2xl">{v.model}</h3>

          <dl className="spec-grid mt-5 grid grid-cols-3 gap-x-3 gap-y-4 border-t border-line pt-5">
            {specs.map((s) => (
              <div key={s.label} className="min-w-0">
                <dt className="text-[0.7rem] leading-tight [overflow-wrap:break-word] text-mist">{s.label}</dt>
                <dd className="mt-1 text-sm leading-snug [overflow-wrap:break-word] text-cream">{s.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-auto flex items-end justify-between gap-3 pt-6">
            <p className={`font-display text-xl sm:text-2xl ${v.sold ? "text-mist line-through decoration-1" : "text-gold-light"}`}>
              {t("price", { amount: formatNumber(v.price) })}
            </p>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-cream transition-all duration-500 group-hover:border-gold group-hover:bg-gold group-hover:text-ink">
              <ArrowRight />
              <span className="sr-only">{t("viewDetails")}</span>
            </span>
          </div>
        </div>
      </Link>
      <CardActions slug={v.slug} />
    </article>
  );
}
