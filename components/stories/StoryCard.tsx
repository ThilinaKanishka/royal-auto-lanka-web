import Image from "next/image";
import { useTranslations } from "next-intl";
import type { CustomerStory } from "@/lib/stories";

/** Formats YYYY-MM-DD as month and year in the visitor's language. */
function monthYear(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : `${locale}-LK`, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

export function Stars({ rating, label }: { rating: number; label: string }) {
  return (
    <span className="inline-flex gap-0.5 text-gold" role="img" aria-label={label}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" className={i < rating ? "fill-current" : "fill-cream/15"}>
          <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z" />
        </svg>
      ))}
    </span>
  );
}

export default function StoryCard({ story, locale, priority = false }: { story: CustomerStory; locale: string; priority?: boolean }) {
  const t = useTranslations("stories");
  return (
    <figure className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-panel">
      <div className="relative aspect-[4/3] bg-ink">
        <Image src={story.photo} alt={t("photoAlt", { name: story.firstName })} fill priority={priority} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" className="object-cover" />
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <Stars rating={story.rating} label={t("rating", { rating: story.rating })} />
        <blockquote lang={story.reviewLang} className="mt-3 flex-1 text-cream/90 leading-relaxed">
          <p>“{story.review}”</p>
        </blockquote>
        <figcaption className="mt-5 border-t border-line pt-4 text-sm">
          <span className="font-medium text-cream">{story.firstName}</span>
          {story.town && <span className="text-mist"> · {story.town}</span>}
          <span className="mt-0.5 block text-xs text-mist">
            {[story.vehicle, monthYear(story.deliveredOn, locale)].filter(Boolean).join(" · ")}
          </span>
        </figcaption>
      </div>
    </figure>
  );
}
