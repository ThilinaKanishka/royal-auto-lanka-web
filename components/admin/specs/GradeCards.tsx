"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addGrade, setSpecStatus } from "@/app/admin/actions/specs";
import type { AdminGradeCard } from "@/lib/admin/specs";
import { StatusBadge } from "./SpecControls";
import { Notice } from "../ui";
import { IconPlus } from "../icons";

/** The grades of a generation as cards, with quick Publish and "Add grade". */
export default function GradeCards({ generationId, grades }: { generationId: string; grades: AdminGradeCard[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const toggle = (g: AdminGradeCard) => {
    setBusy(g.id);
    start(async () => {
      const res = await setSpecStatus("grade", g.id, g.data_status === "published" ? "needs_review" : "published");
      setBusy(null);
      if (!res.ok) setMsg({ ok: false, text: res.message ?? "Could not save" });
      router.refresh();
    });
  };

  const add = () =>
    start(async () => {
      const res = await addGrade(generationId, name);
      if (!res.ok || !res.id) return setMsg({ ok: false, text: res.message ?? "Could not add" });
      router.push(`/admin/tools/grades/${res.id}`);
    });

  return (
    <div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      {grades.length === 0 ? (
        <p className="mb-3 text-sm text-mist">No grades yet. Add every grade the maker sold, packages included, e.g. A15, A15 G Package, A18.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {grades.map((g) => (
            <li key={g.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-panel">
              <Link href={`/admin/tools/grades/${g.id}`} className="group block">
                <div className="relative aspect-[16/9] bg-ink">
                  {g.photo ? (
                    <Image src={g.photo} alt="" fill sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />
                  ) : (
                    <span className="absolute inset-0 grid place-items-center text-xs text-mist">No photo</span>
                  )}
                </div>
                <div className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium group-hover:text-gold-light">{g.name}</p>
                    <StatusBadge status={g.data_status} />
                  </div>
                  <p className={`mt-1 line-clamp-2 text-xs ${g.description.en ? "text-cream/75" : "text-amber-200/80"}`}>{g.description.en || "No description yet"}</p>
                  <p className="mt-1 text-xs text-mist">
                    {g.variants} {g.variants === 1 ? "variant" : "variants"}
                  </p>
                </div>
              </Link>
              <div className="mt-auto flex gap-2 border-t border-line p-2.5">
                <Link href={`/admin/tools/grades/${g.id}`} className="btn btn-ghost min-h-9 flex-1 px-3 py-1.5 text-xs">
                  <span className="btn-label">Edit</span>
                </Link>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => toggle(g)}
                  className={`btn min-h-9 flex-1 px-3 py-1.5 text-xs ${g.data_status === "published" ? "btn-ghost" : "btn-gold"}`}
                >
                  <span className="btn-label">{busy === g.id ? "Saving…" : g.data_status === "published" ? "Unpublish" : "Publish"}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form
        className="mt-3 flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New grade, e.g. Hybrid Z" aria-label="New grade name" maxLength={80} className="field min-h-10 max-w-xs flex-1 py-2 text-sm" />
        <button type="submit" disabled={pending || !name.trim()} className="btn btn-ghost min-h-10 px-4 py-2 text-sm">
          <IconPlus width={16} height={16} />
          <span className="btn-label">Add grade</span>
        </button>
      </form>
    </div>
  );
}
