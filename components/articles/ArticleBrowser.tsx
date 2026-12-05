"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import ArticleCard, { type ArticleCardData } from "./ArticleCard";
import { Search } from "@/components/ui/icons";

export default function ArticleBrowser({ articles, categories }: { articles: ArticleCardData[]; categories: { slug: string; name: string }[] }) {
  const t = useTranslations("articles");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");

  // ?category=news links (from an article page) open with that filter
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("category");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the URL after hydration
    if (c) setCategory(c);
  }, []);

  function choose(slug: string) {
    setCategory(slug);
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("category", slug);
    else url.searchParams.delete("category");
    window.history.replaceState(null, "", url);
  }

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return articles.filter(
      (a) => (!category || a.categorySlug === category) && words.every((w) => `${a.title} ${a.excerpt} ${a.category}`.toLowerCase().includes(w)),
    );
  }, [articles, q, category]);

  const used = categories.filter((c) => articles.some((a) => a.categorySlug === c.slug));

  return (
    <div>
      <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label={t("filterLabel")} className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ slug: "", name: t("all") }, ...used].map((c) => (
            <button
              key={c.slug || "all"}
              type="button"
              onClick={() => choose(c.slug)}
              aria-pressed={category === c.slug}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm transition-colors duration-500 ${
                category === c.slug ? "border-gold bg-gold text-ink" : "border-line text-cream/80 hover:border-gold/60 hover:text-cream"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
        <label className="relative block lg:w-80">
          <span className="sr-only">{t("searchLabel")}</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-mist" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} className="field rounded-full pl-11" />
        </label>
      </div>

      {results.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-12 text-center text-mist">{articles.length ? t("empty") : t("none")}</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {results.map((a, i) => (
            <ArticleCard key={a.slug} article={a} priority={i < 3} />
          ))}
        </div>
      )}
    </div>
  );
}
