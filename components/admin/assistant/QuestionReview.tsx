"use client";

import { Fragment, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Notice } from "@/components/admin/ui";
import type { FormState } from "@/lib/admin/forms";
import type { AdminExample, AdminQuestion } from "@/lib/admin/assistant";
import { INTENTS, type Intent } from "@/lib/assistant/synonyms";
import { deleteExample, reviewQuestion } from "@/app/admin/actions/assistant";
import { INTENT_LABEL } from "./AssistantAdmin";

export type ReviewModel = { slug: string; label: string; generations: { slug: string; label: string }[] };
export type ReviewRow = AdminQuestion & { when: string };

const RESULT_LABEL: Record<string, string> = {
  answer: "Answered",
  compare: "Compared",
  stock: "Showed stock",
  nostock: "Not in stock",
  chassis: "Chassis year",
  faq: "FAQ",
  small_talk: "Greeting",
  clarify: "Asked which one",
  missing: "No data yet",
  nomatch: "Not understood",
  error: "Error",
};
const LANG_LABEL: Record<string, string> = { en: "EN", si: "සිං", ta: "தமிழ்", singlish: "Singlish" };
const BY_LABEL: Record<string, string> = {
  rules: "rules",
  classifier: "learned",
  context: "follow-up",
  ask: "asked back",
  none: "not understood",
};
const SOURCE_LABEL: Record<string, string> = { correction: "Corrected", confirmed: "Marked correct", admin: "Added", seed: "Starting example" };

const intentLabel = (i: string | null | undefined) => (i ? (INTENT_LABEL[i as Intent] ?? i.replace(/_/g, " ")) : "—");

function useRun() {
  const router = useRouter();
  const [state, setState] = useState<FormState | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<FormState>, after?: (s: FormState) => void) =>
    start(async () => {
      const s = await fn();
      setState(s);
      if (s.ok) router.refresh();
      after?.(s);
    });
  return { state, pending, run };
}

/**
 * Logged questions with what the assistant understood, and the admin's review:
 * "Mark as correct" confirms it, "Correct this" chooses the right question type
 * and vehicle. Both add the question to the training examples.
 */
export function QuestionReviewTable({ rows, models }: { rows: ReviewRow[]; models: ReviewModel[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const { state, pending, run } = useRun();
  const modelLabel = (slug: string | null) => (slug ? (models.find((m) => m.slug === slug)?.label ?? slug) : null);
  const genLabel = (model: string | null, gen: string | null) =>
    gen ? (models.find((m) => m.slug === model)?.generations.find((g) => g.slug === gen)?.label ?? gen) : null;

  return (
    <div className="space-y-3">
      {state?.message && <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>}
      <div className="overflow-x-auto rounded-xl border border-line">
        <table className="w-full min-w-[860px] text-sm">
          <thead className="bg-ink/50 text-left text-xs tracking-wide text-mist uppercase">
            <tr>
              <th className="px-3 py-2 font-medium">When</th>
              <th className="px-3 py-2 font-medium">Question</th>
              <th className="px-3 py-2 font-medium">Lang</th>
              <th className="px-3 py-2 font-medium">Understood</th>
              <th className="px-3 py-2 font-medium">Answered</th>
              <th className="px-3 py-2 font-medium">Teach</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <Fragment key={r.id}>
                <tr className={`border-t border-line align-top ${r.answered ? "" : "bg-red-500/10"}`}>
                  <td className="px-3 py-2 whitespace-nowrap text-mist">{r.when}</td>
                  <td className="px-3 py-2 text-cream">
                    {!r.answered && <span className="sr-only">Not answered: </span>}
                    {r.question}
                  </td>
                  <td className="px-3 py-2 text-mist">{LANG_LABEL[r.lang] ?? r.lang}</td>
                  <td className="px-3 py-2">
                    <p className="text-cream">{intentLabel(r.intent)}</p>
                    <p className="text-xs text-mist">{r.model ?? modelLabel(r.modelSlug) ?? "No vehicle"}</p>
                    {r.understoodBy && (
                      <p className="text-xs text-mist">
                        by {BY_LABEL[r.understoodBy] ?? r.understoodBy}
                        {r.confidence !== null && r.understoodBy !== "none" ? ` · ${Math.round(r.confidence * 100)}% sure` : ""}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${r.answered ? "bg-emerald-500/15 text-emerald-200" : "bg-red-500/20 text-red-200"}`}>
                      {r.answered ? "Yes" : "No"} · {RESULT_LABEL[r.result] ?? r.result}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    {r.review === "correct" && <p className="mb-1.5 text-xs text-emerald-200">✓ Marked correct</p>}
                    {r.review === "corrected" && (
                      <p className="mb-1.5 text-xs text-gold-light">
                        Corrected: {intentLabel(r.correctIntent)}
                        {r.correctModel ? ` · ${modelLabel(r.correctModel)}` : ""}
                        {r.correctGeneration ? ` ${genLabel(r.correctModel, r.correctGeneration)}` : ""}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-1.5">
                      {r.intent && r.review !== "correct" && (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => run(() => reviewQuestion({ id: r.id, review: "correct" }))}
                          className="btn btn-ghost min-h-9 px-3 text-xs"
                        >
                          <span className="btn-label">Mark as correct</span>
                        </button>
                      )}
                      <button
                        type="button"
                        aria-expanded={open === r.id}
                        onClick={() => setOpen(open === r.id ? null : r.id)}
                        className="btn btn-ghost min-h-9 px-3 text-xs"
                      >
                        <span className="btn-label">{open === r.id ? "Close" : "Correct this"}</span>
                      </button>
                    </div>
                  </td>
                </tr>
                {open === r.id && (
                  <tr className="border-t border-line bg-ink/40">
                    <td colSpan={6} className="px-3 py-3">
                      <CorrectForm row={r} models={models} pending={pending} onSave={(input) => run(() => reviewQuestion(input), (s) => s.ok && setOpen(null))} />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CorrectForm({
  row,
  models,
  pending,
  onSave,
}: {
  row: ReviewRow;
  models: ReviewModel[];
  pending: boolean;
  onSave: (input: Parameters<typeof reviewQuestion>[0]) => void;
}) {
  const [intent, setIntent] = useState<string>(row.correctIntent ?? row.intent ?? "");
  const [model, setModel] = useState<string>(row.correctModel ?? row.modelSlug ?? "");
  const [generation, setGeneration] = useState<string>(row.correctGeneration ?? row.generationSlug ?? "");
  const gens = models.find((m) => m.slug === model)?.generations ?? [];
  const id = `fix-${row.id}`;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!intent) return;
        onSave({ id: row.id, review: "corrected", intent: intent as Intent, model, generation });
      }}
      className="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
    >
      <label className="text-sm text-cream" htmlFor={`${id}-intent`}>
        <span className="mb-1 block">The question asks about</span>
        <select id={`${id}-intent`} value={intent} onChange={(e) => setIntent(e.target.value)} className="field" required>
          <option value="">Choose…</option>
          {INTENTS.map((i) => (
            <option key={i} value={i}>
              {INTENT_LABEL[i]}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-cream" htmlFor={`${id}-model`}>
        <span className="mb-1 block">Vehicle</span>
        <select
          id={`${id}-model`}
          value={model}
          onChange={(e) => {
            setModel(e.target.value);
            setGeneration("");
          }}
          className="field"
        >
          <option value="">No vehicle / not about one</option>
          {models.map((m) => (
            <option key={m.slug} value={m.slug}>
              {m.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm text-cream" htmlFor={`${id}-gen`}>
        <span className="mb-1 block">Generation</span>
        <select id={`${id}-gen`} value={generation} onChange={(e) => setGeneration(e.target.value)} className="field" disabled={!gens.length}>
          <option value="">Not sure / any</option>
          {gens.map((g) => (
            <option key={g.slug} value={g.slug}>
              {g.label}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={pending || !intent} className="btn btn-gold min-h-11 px-5">
        <span className="btn-label">Save and teach</span>
      </button>
    </form>
  );
}

/** Examples taught in the admin (the starting examples are only counted). */
export function ExampleList({ examples, models }: { examples: AdminExample[]; models: ReviewModel[] }) {
  const { state, pending, run } = useRun();
  if (!examples.length) return <p className="text-sm text-mist">No examples taught yet. Use “Mark as correct” or “Correct this” on a question above.</p>;
  return (
    <div className="space-y-2">
      {state?.message && <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>}
      <ul className="divide-y divide-line rounded-xl border border-line">
        {examples.map((e) => (
          <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 text-cream">{e.question}</span>
            <span className="text-xs text-gold-light">{intentLabel(e.intent)}</span>
            {e.model && <span className="text-xs text-mist">{models.find((m) => m.slug === e.model)?.label ?? e.model}</span>}
            <span className="text-xs text-mist">
              {SOURCE_LABEL[e.source] ?? e.source} · {LANG_LABEL[e.lang] ?? e.lang}
            </span>
            <button
              type="button"
              disabled={pending}
              onClick={() => confirm("Delete this example? The assistant will be retrained without it.") && run(() => deleteExample(e.id))}
              aria-label={`Delete the example ${e.question}`}
              className="grid h-7 w-7 place-items-center rounded-full text-mist hover:bg-red-500/15 hover:text-red-200"
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
