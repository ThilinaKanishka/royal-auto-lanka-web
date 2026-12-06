"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { publishGenerationAll, setSpecStatus } from "@/app/admin/actions/specs";
import type { ReviewItem } from "@/lib/admin/specs";
import { Notice } from "../ui";

/** Dashboard list of vehicle specs waiting for review, with one-click Publish. */
export default function NeedsReview({ items, models }: { items: ReviewItem[]; models: { id: string; title: string }[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showAll, setShowAll] = useState(false);

  const run = (key: string, fn: () => Promise<{ ok?: boolean; message?: string }>) => {
    setBusy(key);
    start(async () => {
      const res = await fn();
      setMsg({ ok: !!res.ok, text: res.message ?? (res.ok ? "Published." : "Could not publish") });
      setBusy(null);
      if (res.ok) router.refresh();
    });
  };

  if (!items.length && !models.length) return <p className="text-sm text-mist">Nothing waiting. Imported or new vehicle specs show here until you publish them.</p>;
  const list = showAll ? items : items.slice(0, 8);

  return (
    <div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      <ul className="divide-y divide-line">
        {list.map((it) => {
          const what = [it.modelPending && "model", it.generationPending && "generation", it.gradesPending && `${it.gradesPending} of ${it.grades} grades`].filter(Boolean).join(", ");
          return (
            <li key={it.generationId} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <Link href={`/admin/tools/generations/${it.generationId}`} className="text-sm hover:text-gold-light">
                  {it.title}
                </Link>
                <p className="text-xs text-amber-200/90">Needs review: {what}</p>
              </div>
              <Link href={`/admin/tools/generations/${it.generationId}`} className="btn btn-ghost min-h-9 px-4 py-1.5 text-xs">
                <span className="btn-label">Review</span>
              </Link>
              <button type="button" disabled={pending} onClick={() => run(it.generationId, () => publishGenerationAll(it.generationId))} className="btn btn-gold min-h-9 px-4 py-1.5 text-xs">
                <span className="btn-label">{busy === it.generationId ? "Publishing…" : "Publish"}</span>
              </button>
            </li>
          );
        })}
        {models.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <Link href={`/admin/tools/models/${m.id}`} className="text-sm hover:text-gold-light">
                {m.title}
              </Link>
              <p className="text-xs text-amber-200/90">Needs review: model (no generations yet)</p>
            </div>
            <button type="button" disabled={pending} onClick={() => run(m.id, () => setSpecStatus("model", m.id, "published"))} className="btn btn-gold min-h-9 px-4 py-1.5 text-xs">
              <span className="btn-label">{busy === m.id ? "Publishing…" : "Publish"}</span>
            </button>
          </li>
        ))}
      </ul>
      {items.length > 8 && (
        <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-2 text-sm text-gold hover:text-gold-light">
          {showAll ? "Show fewer" : `Show all ${items.length}`}
        </button>
      )}
      <p className="mt-3 text-xs text-mist">Publish puts the generation, all its grades (and its model, if needed) on the website. Check the data first.</p>
    </div>
  );
}
