import { getTranslations } from "next-intl/server";
import { whatsappLink } from "@/config/site";
import PageHero from "@/components/ui/PageHero";
import { WhatsApp } from "@/components/ui/icons";

/** Layout of the Find / Sell pages: title, the form, and "how it works" beside it. */
export default async function FormPage({
  namespace,
  children,
}: {
  namespace: "findVehicle" | "sell";
  children: React.ReactNode;
}) {
  const t = await getTranslations(namespace);
  const steps = [1, 2, 3] as const;
  return (
    <>
      <PageHero eyebrow={t("eyebrow")} heading={t("heading")} intro={<p>{t("intro")}</p>} />
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-14">
        <div>{children}</div>
        <aside className="lg:pt-2">
          <h2 className="eyebrow mb-6">{t("howTitle")}</h2>
          <ol className="space-y-6">
            {steps.map((n) => (
              <li key={n} className="flex gap-4">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold/50 font-display text-gold">{n}</span>
                <div>
                  <p className="text-cream">{t(`how.${n}.title`)}</p>
                  <p className="mt-1 text-sm text-mist">{t(`how.${n}.text`)}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-10 rounded-2xl border border-line bg-panel p-5">
            <p className="text-sm text-cream/80">{t("preferWhatsApp")}</p>
            <a href={whatsappLink(t("waGeneral"))} target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp mt-4 w-full">
              <WhatsApp width={20} height={20} />
              <span className="btn-label">{t("chat")}</span>
            </a>
          </div>
        </aside>
      </div>
    </>
  );
}
