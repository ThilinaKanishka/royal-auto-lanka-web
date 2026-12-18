import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCustomerStories } from "@/lib/data/stories";
import StoryCard from "@/components/stories/StoryCard";
import StorySlider from "@/components/stories/StorySlider";
import Reveal from "@/components/ui/Reveal";
import { ArrowRight } from "@/components/ui/icons";

/** Home page slider of happy customers (hidden until the first story is published). */
export default async function HappyCustomers() {
  const locale = await getLocale();
  const t = await getTranslations("stories");
  const stories = (await getCustomerStories().catch(() => [])).slice(0, 10);
  if (stories.length === 0) return null;

  return (
    <Reveal as="section" id="happy-customers" className="relative mx-auto max-w-[1400px] scroll-mt-24 px-5 py-24 sm:px-8 sm:py-32">
      <div className="mb-12 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p data-reveal className="eyebrow mb-4">{t("eyebrow")}</p>
          <h2 data-reveal className="display-lg caps">{t("heading")}</h2>
        </div>
        <Link data-reveal href="/happy-customers" className="btn btn-ghost group self-start md:self-auto">
          <span className="btn-label">{t("viewAll")}</span>
          <ArrowRight className="transition-transform duration-500 group-hover:translate-x-1" />
        </Link>
      </div>
      <StorySlider>
        {stories.map((s) => (
          <div key={s.id} data-slide className="w-[85%] shrink-0 snap-start sm:w-[calc(50%-12px)] lg:w-[calc(33.333%-16px)]">
            <StoryCard story={s} locale={locale} />
          </div>
        ))}
      </StorySlider>
    </Reveal>
  );
}
