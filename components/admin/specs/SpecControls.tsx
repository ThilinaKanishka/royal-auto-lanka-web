"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteGeneration, deleteGrade, deleteModel, duplicateGrade, publishGenerationAll, publishModelAll, setSpecStatus } from "@/app/admin/actions/specs";
import { STATUS_LABEL, type DataStatus } from "@/lib/specs";
import { Notice } from "../ui";
import { IconTrash } from "../icons";

export function StatusBadge({ status }: { status: DataStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs ${
        status === "published" ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200" : "border-amber-300/40 bg-amber-400/10 text-amber-200"
      }`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

/** "Publish" / "Back to needs review" for a model, generation or grade. */
export function StatusControl({ kind, id, status, withGrades }: { kind: "model" | "generation" | "grade"; id: string; status: DataStatus; withGrades?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<{ ok?: boolean; message?: string }>) =>
    start(async () => {
      const res = await fn();
      setMsg({ ok: !!res.ok, text: res.message ?? (res.ok ? "Saved." : "Could not save") });
      if (res.ok) router.refresh();
    });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={status} />
        {status === "needs_review" ? (
          <button type="button" disabled={pending} onClick={() => run(() => setSpecStatus(kind, id, "published"))} className="btn btn-gold min-h-9 px-4 py-1.5 text-xs">
            <span className="btn-label">Publish</span>
          </button>
        ) : (
          <button type="button" disabled={pending} onClick={() => run(() => setSpecStatus(kind, id, "needs_review"))} className="btn btn-ghost min-h-9 px-4 py-1.5 text-xs">
            <span className="btn-label">Back to needs review</span>
          </button>
        )}
        {withGrades && kind === "generation" && (
          <button type="button" disabled={pending} onClick={() => run(() => publishGenerationAll(id))} className="btn btn-ghost min-h-9 px-4 py-1.5 text-xs">
            <span className="btn-label">Publish generation with all grades</span>
          </button>
        )}
        {withGrades && kind === "model" && (
          <button type="button" disabled={pending} onClick={() => run(() => publishModelAll(id))} className="btn btn-ghost min-h-9 px-4 py-1.5 text-xs">
            <span className="btn-label">Publish whole model</span>
          </button>
        )}
      </div>
      {msg && (
        <div className="mt-3">
          <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>
        </div>
      )}
    </div>
  );
}

/** Delete a model, generation or grade (with everything under it), then go to `after`. */
export function DeleteSpecButton({ kind, id, label, after }: { kind: "model" | "generation" | "grade"; id: string; label: string; after: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const what = { model: "this model with all its generations, grades and photos", generation: "this generation with all its grades and photos", grade: "this grade and its photos" }[kind];
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Delete ${label}?\n\nThis deletes ${what}. It cannot be undone.`)) return;
          start(async () => {
            const fn = kind === "model" ? deleteModel : kind === "generation" ? deleteGeneration : deleteGrade;
            const res = await fn(id);
            if (!res.ok) setError(res.message ?? "Could not delete");
            else router.push(after);
          });
        }}
        className="inline-flex items-center gap-1.5 text-sm text-red-300 hover:text-red-200"
      >
        <IconTrash width={16} height={16} /> {pending ? "Deleting…" : `Delete ${kind}`}
      </button>
      {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
    </div>
  );
}

export function DuplicateGradeButton({ id, className = "" }: { id: string; className?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await duplicateGrade(id);
          if (!res.ok) alert(res.message ?? "Could not copy");
          else if (res.id) router.push(`/admin/tools/grades/${res.id}?copied=1`);
        })
      }
      className={className || "btn btn-ghost min-h-9 px-4 py-1.5 text-xs"}
    >
      <span className="btn-label">{pending ? "Copying…" : "Duplicate grade"}</span>
    </button>
  );
}
