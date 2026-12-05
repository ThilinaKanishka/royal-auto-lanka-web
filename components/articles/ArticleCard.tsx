import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Calendar, ChevronRight } from "@/components/ui/icons";

/** Everything a card shows, already in the visitor's language. */
export type ArticleCardData = {
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  /** formatted date, e.g. "5 December 2026" */
  date: string;
  /** ISO time for <time dateTime> */
  dateTime: string;
  category: string;
  categorySlug: string;
};

export default function ArticleCard({ article: a, priority = false, reveal = false }: { article: ArticleCardData; priority?: boolean; reveal?: boolean }) {
  const t = useTranslations("articles");
  return (
    <article
      {...(reveal ? { "data-reveal": true } : {})}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-panel transition-[transform,border-color,box-shadow] duration-700 ease-lux hover:-translate-y-1.5 hover:border-gold/40 hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]"
    >
      <Link href={`/articles/${a.slug}`} className="flex h-full flex-col focus-visible:outline-none">
        <div className="relative aspect-[16/10] overflow-hidden bg-ink">
          {a.cover && (
            <Image
              src={a.cover}
              alt=""
              fill
              priority={priority}
              sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
              className="object-cover transition-transform duration-[1.6s] ease-lux group-hover:scale-[1.05]"
            />
          )}
          {a.category && (
            <span className="absolute top-4 left-4 rounded-full bg-ink/70 px-3 py-1 text-xs text-gold-light backdrop-blur">{a.category}</span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <p className="flex items-center gap-2 text-xs text-mist">
            <Calendar className="text-gold" />
            <time dateTime={a.dateTime}>{a.date}</time>
          </p>
          <h3 className="mt-3 font-display text-xl leading-snug text-cream transition-colors group-hover:text-gold-light sm:text-[1.35rem]">{a.title}</h3>
          <p className="mt-3 line-clamp-3 text-sm text-cream/70">{a.excerpt}</p>
          <span className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-semibold text-gold transition-colors group-hover:text-gold-light">
            <span className="btn-label">{t("readArticle")}</span>
            <ChevronRight width={16} height={16} className="transition-transform duration-500 group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    </article>
  );
}
