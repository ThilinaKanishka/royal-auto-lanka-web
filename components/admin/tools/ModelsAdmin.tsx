"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { deleteBrand, deleteModel, saveBrand } from "@/app/admin/actions/tools";
import type { AdminBrand } from "@/lib/admin/tools";
import { EmptyState, Notice } from "../ui";
import { IconEdit, IconPlus, IconTrash } from "../icons";

export default function ModelsAdmin({ brands }: { brands: AdminBrand[] }) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [newBrand, setNewBrand] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);

  function run(fn: () => Promise<{ ok?: boolean; message?: string }>, after?: () => void) {
    setError("");
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) setError(res.message ?? "Could not save");
      else after?.();
    });
  }

  return (
    <div className="space-y-6">
      {error && <Notice tone="error">{error}</Notice>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveBrand(null, newBrand), () => setNewBrand(""));
        }}
        className="flex gap-2"
      >
        <input value={newBrand} onChange={(e) => setNewBrand(e.target.value)} placeholder="New brand, e.g. Kia" aria-label="New brand name" className="field max-w-xs" />
        <button type="submit" disabled={pending || !newBrand.trim()} className="btn btn-ghost min-h-11 px-5 disabled:opacity-50">
          <IconPlus /> <span className="btn-label">Add brand</span>
        </button>
      </form>

      {brands.map((b) => (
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
                <button className="btn btn-gold min-h-10 px-4"><span className="btn-label">Save</span></button>
                <button type="button" onClick={() => setRenaming(null)} className="btn btn-ghost min-h-10 px-4"><span className="btn-label">Cancel</span></button>
              </form>
            ) : (
              <h2 className="font-display text-lg tracking-[0.08em] uppercase">{b.name}</h2>
            )}
            <div className="flex items-center gap-1">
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
                onClick={() => confirm(`Delete ${b.name} and its ${b.models.length} model(s), grades and specs?`) && run(() => deleteBrand(b.id))}
                className="grid h-9 w-9 place-items-center rounded-full text-red-300/80 hover:bg-red-500/10"
              >
                <IconTrash width={17} height={17} />
              </button>
            </div>
          </div>
          {b.models.length === 0 ? (
            <p className="text-sm text-mist">No models yet.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {b.models.map((m) => {
                const specs = [m.price_min, m.fuel_economy_kmpl, m.seats, m.boot_litres].filter((x) => x !== null).length;
                return (
                  <li key={m.id} className={`flex items-center gap-3 rounded-xl border bg-panel p-2.5 ${m.published ? "border-line" : "border-dashed border-cream/25"}`}>
                    <Link href={`/admin/tools/models/${m.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-ink">
                        {m.image && <Image src={m.image} alt="" fill sizes="64px" className="object-cover" />}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{m.name}</p>
                        <p className="text-xs text-mist">
                          {m.grades} grades · {m.features} features · specs {specs}/4{!m.published && <span className="text-amber-300"> · hidden</span>}
                        </p>
                      </div>
                    </Link>
                    <button
                      type="button"
                      aria-label={`Delete ${m.name}`}
                      disabled={pending}
                      onClick={() => confirm(`Delete ${b.name} ${m.name} with its grades, grid and specs?`) && run(() => deleteModel(m.id))}
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-red-300/80 hover:bg-red-500/10"
                    >
                      <IconTrash width={16} height={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
      {brands.length === 0 && <EmptyState>Add a brand to start.</EmptyState>}
    </div>
  );
}
