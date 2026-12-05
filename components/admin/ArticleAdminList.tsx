"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { deleteArticle } from "@/app/admin/actions/articles";
import { EmptyState, FilterChips, Notice } from "./ui";
import { IconCalendar, IconEdit, IconExternal, IconSearch, IconTrash } from "./icons";

export type AdminArticleItem = {
  id: string;
  slug: string;
  title: string;
  category: string;
  cover: string | null;
  state: "published" | "scheduled" | "draft";
  date: string;
  translated: { si: boolean; ta: boolean };
};

type Filter = "all" | "published" | "scheduled" | "draft";

const STATE_STYLE = {
  published: "bg-emerald-500/15 text-emerald-200",
  scheduled: "bg-sky-500/15 text-sky-200",
  draft: "bg-cream/10 text-cream/70",
};

export default function ArticleAdminList({ items }: { items: AdminArticleItem[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();
  const [list, removeOptimistic] = useOptimistic(items, (state, id: string) => state.filter((a) => a.id !== id));

  const visible = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return list.filter((a) => (filter === "all" || a.state === filter) && words.every((w) => `${a.title} ${a.category}`.toLowerCase().includes(w)));
  }, [list, q, filter]);

  function remove(a: AdminArticleItem) {
    if (!confirm(`Delete “${a.title}” and its images? This cannot be undone.`)) return;
    setError("");
    startTransition(async () => {
      removeOptimistic(a.id);
      const res = await deleteArticle(a.id);
      if (!res.ok) setError(res.message ?? "Could not delete");
    });
  }

  const count = (k: Filter) => (k === "all" ? list.length : list.filter((a) => a.state === k).length);

  return (
    <div>
      <div className="relative mb-3">
        <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mist" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles" aria-label="Search articles" className="field pl-11" />
      </div>
      <FilterChips
        value={filter}
        onChange={setFilter}
        options={(["all", "published", "scheduled", "draft"] as Filter[]).map((k) => ({ key: k, label: k[0].toUpperCase() + k.slice(1), count: count(k) }))}
      />
      {error && <Notice tone="error">{error}</Notice>}

      {visible.length === 0 ? (
        <EmptyState>No articles found.</EmptyState>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {visible.map((a) => (
            <li key={a.id} className="overflow-hidden rounded-2xl border border-line bg-panel">
              <Link href={`/admin/articles/${a.id}`} className="flex gap-3 p-3">
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-ink">
                  {a.cover && <Image src={a.cover} alt="" fill sizes="112px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm leading-snug font-medium">{a.title}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-mist">
                    <IconCalendar width={14} height={14} /> {a.date}
                    {a.category && <span>· {a.category}</span>}
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[0.7rem]">
                    <span className={`rounded-full px-2 py-0.5 ${STATE_STYLE[a.state]}`}>{a.state[0].toUpperCase() + a.state.slice(1)}</span>
                    <span className={`rounded-full px-2 py-0.5 ${a.translated.si ? "bg-gold/15 text-gold-light" : "bg-cream/5 text-mist"}`}>සිං {a.translated.si ? "✓" : "–"}</span>
                    <span className={`rounded-full px-2 py-0.5 ${a.translated.ta ? "bg-gold/15 text-gold-light" : "bg-cream/5 text-mist"}`}>தமிழ் {a.translated.ta ? "✓" : "–"}</span>
                  </div>
                </div>
              </Link>
              <div className="grid grid-cols-3 border-t border-line text-[0.7rem]">
                <Link href={`/admin/articles/${a.id}`} className="flex flex-col items-center gap-0.5 py-2.5 text-cream/70 hover:text-cream">
                  <IconEdit width={18} height={18} /> Edit
                </Link>
                {a.state === "published" ? (
                  <a href={`/en/articles/${a.slug}`} target="_blank" className="flex flex-col items-center gap-0.5 py-2.5 text-cream/70 hover:text-cream">
                    <IconExternal width={18} height={18} /> View
                  </a>
                ) : (
                  <span className="flex flex-col items-center gap-0.5 py-2.5 text-cream/30">
                    <IconExternal width={18} height={18} /> Not live
                  </span>
                )}
                <button type="button" onClick={() => remove(a)} className="flex flex-col items-center gap-0.5 py-2.5 text-red-300/80 hover:text-red-200">
                  <IconTrash width={18} height={18} /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
