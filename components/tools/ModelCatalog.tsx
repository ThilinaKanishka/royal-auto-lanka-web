"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowRight, Search } from "@/components/ui/icons";

export type CatalogCard = { name: string; slug: string; tagline: string; cover: string | null; info: string; search: string };
export type CatalogGroup = { brand: string; slug: string; models: CatalogCard[] };

const norm = (s: string) => s.toLowerCase().replace(/[\s\-_]+/g, "");

/** All models as cards, grouped by brand, with a search box (model, brand, chassis code). */
export default function ModelCatalog({ groups }: { groups: CatalogGroup[] }) {
  const t = useTranslations("tools.grade");
  const [q, setQ] = useState("");
  const needle = norm(q);
  const shown = groups
    .map((g) => ({ ...g, models: needle ? g.models.filter((m) => norm(m.search).includes(needle)) : g.models }))
    .filter((g) => g.models.length > 0);

  return (
    <div>
      <label className="relative mb-10 block max-w-xl">
        <span className="sr-only">{t("search")}</span>
        <Search width={20} height={20} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-mist" aria-hidden />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPlaceholder")} className="field pl-12" />
      </label>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-12 text-center text-mist" role="status">
          {t("noMatch")}
        </p>
      ) : (
        <div className="space-y-12">
          {shown.map((group) => (
            <section key={group.slug} aria-labelledby={`brand-${group.slug}`}>
              <h2 id={`brand-${group.slug}`} className="eyebrow mb-5">
                {group.brand}
              </h2>
              <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {group.models.map((m) => (
                  <li key={m.slug}>
                    <Link href={`/tools/grade-comparison/${m.slug}`} className="group block h-full overflow-hidden rounded-2xl border border-line bg-panel transition-colors hover:border-gold/40">
                      <div className="relative aspect-[16/10] bg-ink">
                        {m.cover && (
                          <Image
                            src={m.cover}
                            alt=""
                            fill
                            sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw"
                            className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                          />
                        )}
                      </div>
                      <div className="flex items-end justify-between gap-3 p-5">
                        <div className="min-w-0">
                          <p className="font-display text-xl text-cream group-hover:text-gold-light">
                            {group.brand} {m.name}
                          </p>
                          {m.tagline && <p className="mt-1 text-sm text-cream/75">{m.tagline}</p>}
                          <p className="mt-1 text-xs text-mist">{m.info}</p>
                        </div>
                        <ArrowRight width={20} height={20} className="mb-1 shrink-0 text-gold transition-transform duration-500 group-hover:translate-x-1" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
