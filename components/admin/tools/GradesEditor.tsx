"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveGrades } from "@/app/admin/actions/tools";
import ImageField from "../ImageField";
import { Notice } from "../ui";
import { IconArrowDown, IconArrowUp, IconPlus, IconTrash } from "../icons";

type Grade = { id: string; name: string; image: string | null };

export default function GradesEditor({ modelId, initial }: { modelId: string; initial: Grade[] }) {
  const [grades, setGrades] = useState<Grade[]>(initial);
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const busy = busyIds.length;
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const update = (id: string, patch: Partial<Grade>) => setGrades((gs) => gs.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  const move = (i: number, d: -1 | 1) =>
    setGrades((gs) => {
      const j = i + d;
      if (j < 0 || j >= gs.length) return gs;
      const next = [...gs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  function save() {
    setMsg(null);
    startTransition(async () => {
      const res = await saveGrades(modelId, grades);
      setMsg({ ok: !!res.ok, text: res.message ?? (res.ok ? "Saved." : "Could not save") });
      // reload so the feature grid gets the new grade columns
      if (res.ok) router.refresh();
    });
  }

  return (
    <div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {grades.map((g, i) => (
          <li key={g.id} className="rounded-xl border border-line bg-panel p-3">
            <div className="mb-3 flex items-center gap-1">
              <input
                value={g.name}
                onChange={(e) => update(g.id, { name: e.target.value })}
                placeholder="Grade name, e.g. e:HEV Z"
                aria-label="Grade name"
                className="field min-h-10 flex-1"
              />
              <button type="button" aria-label="Move left" onClick={() => move(i, -1)} disabled={i === 0} className="grid h-9 w-9 place-items-center rounded-full text-cream/70 disabled:opacity-30">
                <IconArrowUp width={17} height={17} />
              </button>
              <button type="button" aria-label="Move right" onClick={() => move(i, 1)} disabled={i === grades.length - 1} className="grid h-9 w-9 place-items-center rounded-full text-cream/70 disabled:opacity-30">
                <IconArrowDown width={17} height={17} />
              </button>
              <button
                type="button"
                aria-label="Remove grade"
                onClick={() => confirm(`Remove the grade “${g.name || "new"}” and its column in the grid?`) && setGrades((gs) => gs.filter((x) => x.id !== g.id))}
                className="grid h-9 w-9 place-items-center rounded-full text-red-300/80"
              >
                <IconTrash width={16} height={16} />
              </button>
            </div>
            <GradeImage grade={g} modelId={modelId} onChange={(image) => update(g.id, { image })} onBusy={(b) => setBusyIds((ids) => (b ? (ids.includes(g.id) ? ids : [...ids, g.id]) : ids.includes(g.id) ? ids.filter((x) => x !== g.id) : ids))} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => setGrades((gs) => [...gs, { id: crypto.randomUUID(), name: "", image: null }])} className="btn btn-ghost min-h-11 px-5">
          <IconPlus /> <span className="btn-label">Add grade</span>
        </button>
        <button type="button" onClick={save} disabled={pending || busy > 0} className="btn btn-gold min-h-11 px-6 disabled:opacity-60">
          <span className="btn-label">{pending ? "Saving…" : busy > 0 ? "Uploading…" : "Save grades"}</span>
        </button>
      </div>
      <p className="mt-2 text-xs text-mist">Save grades before filling the grid for a new grade.</p>
    </div>
  );
}

function GradeImage({ grade, modelId, onChange, onBusy }: { grade: Grade; modelId: string; onChange: (url: string | null) => void; onBusy: (busy: boolean) => void }) {
  return (
    <ImageField
      name={`grade-${grade.id}`}
      label="Photo"
      folder={`models/${modelId}/grades`}
      defaultValue={grade.image}
      aspect="aspect-[16/10]"
      onBusyChange={onBusy}
      onChange={(url) => onChange(url || null)}
    />
  );
}
