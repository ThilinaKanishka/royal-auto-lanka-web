"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { brandPublishCount, deleteBrand, publishBrandAll, saveBrand } from "@/app/admin/actions/specs";
import type { AdminSpecBrand } from "@/lib/admin/specs";
import { EmptyState, Notice } from "../ui";
import { IconEdit, IconPlus, IconSearch, IconTrash } from "../icons";
import { StatusBadge } from "./SpecControls";

export default function SpecTreeAdmin({ brands }: { brands: AdminSpecBrand[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [pending, start] = useTransition();
  const [newBrand, setNewBrand] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [q, setQ] = useState("");
  const [onlyReview, setOnlyReview] = useState(false);

  function run(fn: () => Promise<{ ok?: boolean; message?: string }>, after?: () => void) {
    setError("");
    start(async () => {
      const res = await fn();
      if (!res.ok) setError(res.message ?? "Could not save");
      else {
        after?.();
        router.refresh();
      }
    });
  }

  /** Counts what is not published yet, asks, then publishes the whole brand. */
  function publishAll(id: string, name: string) {
    setError("");
    setOk("");
    start(async () => {
      const c = await brandPublishCount(id);
      if (!c.ok) return setError(c.message ?? "Could not count the items");
      const total = (c.models ?? 0) + (c.generations ?? 0) + (c.grades ?? 0);
      if (!total) return setOk(`Everything in ${name} is already published.`);
      if (!confirm(`Publish all of ${name}?\n\n${total} item(s) will be published:\n${c.models} model(s), ${c.generations} generation(s), ${c.grades} grade(s).\n\nThey will appear on the website.`)) return;
      const res = await publishBrandAll(id);
      if (!res.ok) return setError(res.message ?? "Could not publish");
      setOk(`${name}: ${total} item(s) published.`);
      router.refresh();
    });
  }

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = brands.map((b) => ({
    ...b,
    models: b.models.filter((m) => (!onlyReview || m.needsReview > 0) && words.every((w) => `${b.name} ${m.name}`.toLowerCase().includes(w))),
  }));
  const pendingTotal = brands.reduce((n, b) => n + b.models.reduce((k, m) => k + m.needsReview, 0), 0);

  return (
    <div className="space-y-6">
      {error && <Notice tone="error">{error}</Notice>}
      {ok && <Notice tone="ok">{ok}</Notice>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mist" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search brand or model" aria-label="Search models" className="field pl-11" />
        </div>
        <button
          type="button"
          aria-pressed={onlyReview}
          onClick={() => setOnlyReview((v) => !v)}
          className={`shrink-0 rounded-full border px-3.5 py-2 text-sm transition-colors ${onlyReview ? "border-amber-300/60 bg-amber-400/10 text-amber-200" : "border-line text-cream/70 hover:text-cream"}`}
        >
          Needs review <span className="text-mist">{pendingTotal}</span>
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveBrand(null, newBrand), () => setNewBrand(""));
        }}
        className="flex gap-2"
      >
        <input value={newBrand} onChange={(e) => setNewBrand(e.target.value)} placeholder="New brand, e.g. Isuzu" aria-label="New brand name" className="field max-w-xs" />
        <button type="submit" disabled={pending || !newBrand.trim()} className="btn btn-ghost min-h-11 px-5 disabled:opacity-50">
          <IconPlus /> <span className="btn-label">Add brand</span>
        </button>
      </form>

      {shown.map((b) => (
        <section key={b.id} className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            {renaming?.id === b.id ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(() => saveBrand(b.id, renaming.name), () => setRenaming(null));
                }}
                className="flex gap-2"
              >
                <input value={renaming.name} onChange={(e) => setRenaming({ id: b.id, name: e.target.value })} className="field min-h-10" autoFocus aria-label="Brand name" />
                <button className="btn btn-gold min-h-10 px-4">
                  <span className="btn-label">Save</span>
                </button>
                <button type="button" onClick={() => setRenaming(null)} className="btn btn-ghost min-h-10 px-4">
                  <span className="btn-label">Cancel</span>
                </button>
              </form>
            ) : (
              <h2 className="font-display text-lg tracking-[0.08em] uppercase">{b.name}</h2>
            )}
            <div className="flex items-center gap-1">
              <button type="button" disabled={pending} onClick={() => publishAll(b.id, b.name)} className="btn btn-gold min-h-9 px-3.5 py-1.5 text-xs">
                <span className="btn-label">Publish all</span>
              </button>
              <Link href={`/admin/tools/models/new?brand=${b.id}`} className="btn btn-ghost min-h-9 px-3.5 py-1.5 text-xs">
                <IconPlus width={16} height={16} /> Model
              </Link>
              <button type="button" aria-label={`Rename ${b.name}`} onClick={() => setRenaming({ id: b.id, name: b.name })} className="grid h-9 w-9 place-items-center rounded-full text-cream/70 hover:bg-cream/10">
                <IconEdit width={17} height={17} />
              </button>
              <button
                type="button"
                aria-label={`Delete ${b.name}`}
                disabled={pending}
                onClick={() => confirm(`Delete ${b.name} with all its models, generations, grades and photos? This cannot be undone.`) && run(() => deleteBrand(b.id))}
                className="grid h-9 w-9 place-items-center rounded-full text-red-300/80 hover:bg-red-500/10"
              >
                <IconTrash width={17} height={17} />
              </button>
            </div>
          </div>
          {b.models.length === 0 ? (
            <p className="text-sm text-mist">{q || onlyReview ? "No matching models." : "No models yet."}</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {b.models.map((m) => (
                <li key={m.id}>
                  <Link href={`/admin/tools/models/${m.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-panel p-3 transition-colors hover:border-gold/40">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{m.name}</p>
                      <p className="text-xs text-mist">
                        {m.generations} generations · {m.grades} grades
                        {m.needsReview > 0 && <span className="text-amber-200"> · {m.needsReview} to review</span>}
                      </p>
                    </div>
                    <StatusBadge status={m.data_status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {brands.length === 0 && <EmptyState>Add a brand to start.</EmptyState>}
    </div>
  );
}
