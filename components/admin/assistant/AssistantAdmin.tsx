"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import LocalizedField from "@/components/admin/LocalizedField";
import { Notice } from "@/components/admin/ui";
import { readLocalized, type FormState } from "@/lib/admin/forms";
import type { AdminFaq, AdminSynonym } from "@/lib/admin/assistant";
import { EDITABLE_INTENTS, type Intent } from "@/lib/assistant/synonyms";
import { addSynonym, deleteFaq, deleteQuestions, deleteSynonym, saveFaq } from "@/app/admin/actions/assistant";

export const INTENT_LABEL: Record<Intent, string> = {
  fuel_economy: "Fuel economy",
  engine: "Engine and cc",
  power: "Power and torque",
  transmission: "Transmission",
  drive: "2WD / 4WD",
  tyres: "Tyre and wheel size",
  dimensions: "Size (length, width, height)",
  weight: "Weight",
  seats: "Seats",
  boot: "Boot space",
  colours: "Body colours",
  model_code: "Model code",
  feature: "Feature",
  grades: "List of grades",
  compare: "Compare",
  price: "Price in Sri Lanka",
  chassis_year: "Manufacture year (chassis number)",
  stock: "In stock?",
  inventory: "What vehicles do you have?",
  brand_new: "Brand new / unregistered",
  overview: "Overview",
  faq_hours: "Opening hours",
  faq_location: "Location",
  faq_phone: "Phone number",
  faq_test_drive: "Test drive",
  faq_sell: "Sell my car",
  greeting: "Greeting",
  thanks: "Thanks",
};

function useAction() {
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
  return { state, setState, pending, run };
}

// ---------------------------------------------------------------------------
// FAQ
// ---------------------------------------------------------------------------

export function FaqAdmin({ faqs }: { faqs: AdminFaq[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const { state, pending, run, setState } = useAction();
  const current = editing && editing !== "new" ? faqs.find((f) => f.id === editing) : undefined;

  const submit = (fd: FormData) => {
    const keywords = String(fd.get("keywords") ?? "")
      .split(/[,\n]/)
      .map((k) => k.trim())
      .filter(Boolean);
    run(
      () =>
        saveFaq(current?.id ?? null, {
          keywords,
          question: readLocalized(fd, "question"),
          answer: readLocalized(fd, "answer"),
          active: fd.get("active") === "on",
          sort_order: Number(fd.get("sort_order") || 0),
        }),
      (s) => s.ok && setEditing(null),
    );
  };

  return (
    <div className="space-y-3">
      {state?.message && <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>}
      {faqs.length === 0 && editing !== "new" && <p className="text-sm text-mist">No FAQ answers yet.</p>}
      <ul className="space-y-2">
        {faqs.map((f) => (
          <li key={f.id} className={`rounded-xl border p-3 ${f.active ? "border-line" : "border-line opacity-60"}`}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-cream">
                  {f.question.en || f.keywords.slice(0, 3).join(", ")} {!f.active && <span className="text-xs text-mist">(hidden)</span>}
                </p>
                <p className="mt-0.5 line-clamp-2 text-sm text-mist">{f.answer.en}</p>
                <p className="mt-1 flex flex-wrap gap-1">
                  {f.keywords.map((k) => (
                    <span key={k} className="rounded-full bg-gold/10 px-2 py-0.5 text-xs text-gold-light">
                      {k}
                    </span>
                  ))}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn btn-ghost min-h-9 px-3 text-xs" onClick={() => (setState(null), setEditing(editing === f.id ? null : f.id))}>
                  {editing === f.id ? "Close" : "Edit"}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  className="btn min-h-9 border border-red-400/30 px-3 text-xs text-red-200 hover:bg-red-500/10"
                  onClick={() => confirm("Delete this FAQ answer?") && run(() => deleteFaq(f.id))}
                >
                  Delete
                </button>
              </div>
            </div>
            {editing === f.id && <FaqForm key={f.id} faq={f} pending={pending} errors={state?.errors} onSubmit={submit} onCancel={() => setEditing(null)} />}
          </li>
        ))}
      </ul>
      {editing === "new" ? (
        <div className="rounded-xl border border-gold/30 p-3">
          <FaqForm key="new" pending={pending} errors={state?.errors} onSubmit={submit} onCancel={() => setEditing(null)} />
        </div>
      ) : (
        <button type="button" className="btn btn-gold min-h-11 px-5" onClick={() => (setState(null), setEditing("new"))}>
          <span className="btn-label">Add an FAQ answer</span>
        </button>
      )}
    </div>
  );
}

function FaqForm({
  faq,
  pending,
  errors,
  onSubmit,
  onCancel,
}: {
  faq?: AdminFaq;
  pending: boolean;
  errors?: Record<string, string>;
  onSubmit: (fd: FormData) => void;
  onCancel: () => void;
}) {
  return (
    <form action={onSubmit} className="mt-3 space-y-4">
      <div>
        <label htmlFor="faq-kw" className="mb-1 block text-sm font-medium text-cream">
          Keywords
        </label>
        <textarea
          id="faq-kw"
          name="keywords"
          rows={2}
          defaultValue={faq?.keywords.join(", ")}
          placeholder="leasing, loan, finance, ලීසිං, லீசிங்"
          className="field"
          aria-describedby="faq-kw-hint"
        />
        <p id="faq-kw-hint" className="mt-1 text-xs text-mist">
          Separate with commas. Add the words customers type in English, Singlish, Sinhala and Tamil. The answer shows when a question contains one of them.
        </p>
        {errors?.keywords && <p className="mt-1 text-xs text-red-300">{errors.keywords}</p>}
      </div>
      <LocalizedField name="question" label="Question (for your reference)" defaultValue={faq?.question} maxLength={200} error={errors?.["question.en"]} />
      <LocalizedField name="answer" label="Answer" defaultValue={faq?.answer} multiline rows={4} required maxLength={2000} error={errors?.["answer.en"]} hint="Empty Sinhala or Tamil shows the English answer." />
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-cream">
          <input type="checkbox" name="active" defaultChecked={faq?.active ?? true} className="h-4 w-4 accent-[var(--color-gold)]" /> Show on the website
        </label>
        <label className="flex items-center gap-2 text-sm text-cream">
          Order
          <input type="number" name="sort_order" min={0} max={9999} defaultValue={faq?.sortOrder ?? 0} className="field min-h-9 w-24 py-1" />
        </label>
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="btn btn-gold min-h-11 px-5">
          <span className="btn-label">{pending ? "Saving…" : "Save"}</span>
        </button>
        <button type="button" onClick={onCancel} className="btn btn-ghost min-h-11 px-5">
          <span className="btn-label">Cancel</span>
        </button>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Synonyms
// ---------------------------------------------------------------------------

export function SynonymAdmin({ synonyms, features, models }: { synonyms: AdminSynonym[]; features: [string, string][]; models: [string, string][] }) {
  const [kind, setKind] = useState<AdminSynonym["kind"]>("intent");
  const [target, setTarget] = useState("");
  const [word, setWord] = useState("");
  const { state, pending, run } = useAction();
  const options: [string, string][] = kind === "intent" ? EDITABLE_INTENTS.map((i) => [i, INTENT_LABEL[i]]) : kind === "feature" ? features : models;
  const labelOf = (s: AdminSynonym) =>
    (s.kind === "intent" ? INTENT_LABEL[s.target as Intent] : (s.kind === "feature" ? features : models).find(([k]) => k === s.target)?.[1]) ?? s.target;

  return (
    <div className="space-y-4">
      {state?.message && <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => addSynonym({ kind, target, word }), (s) => s.ok && setWord(""));
        }}
        className="grid gap-3 sm:grid-cols-[10rem_1fr_1fr_auto] sm:items-end"
      >
        <label className="text-sm text-cream">
          <span className="mb-1 block">Kind</span>
          <select
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as AdminSynonym["kind"]);
              setTarget("");
            }}
            className="field"
          >
            <option value="intent">Question type</option>
            <option value="feature">Feature</option>
            <option value="model">Model</option>
          </select>
        </label>
        <label className="text-sm text-cream">
          <span className="mb-1 block">Means</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className="field" required>
            <option value="">Choose…</option>
            {options.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
          {state?.errors?.target && <span className="mt-1 block text-xs text-red-300">{state.errors.target}</span>}
        </label>
        <label className="text-sm text-cream">
          <span className="mb-1 block">Word or phrase</span>
          <input value={word} onChange={(e) => setWord(e.target.value)} maxLength={60} required placeholder="e.g. km kiyak yanawada" className="field" />
          {state?.errors?.word && <span className="mt-1 block text-xs text-red-300">{state.errors.word}</span>}
        </label>
        <button type="submit" disabled={pending} className="btn btn-gold min-h-11 px-5">
          <span className="btn-label">Add</span>
        </button>
      </form>

      {synonyms.length === 0 ? (
        <p className="text-sm text-mist">No extra words yet.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {synonyms.map((s) => (
            <li key={s.id} className="flex items-center gap-1.5 rounded-full border border-line py-1 pr-1 pl-3 text-sm">
              <span className="text-cream">{s.word}</span>
              <span className="text-xs text-mist">→ {labelOf(s)}</span>
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => deleteSynonym(s.id))}
                aria-label={`Delete the word ${s.word}`}
                className="grid h-6 w-6 place-items-center rounded-full text-mist hover:bg-red-500/15 hover:text-red-200"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function DeleteOldQuestions() {
  const { state, pending, run } = useAction();
  return (
    <span className="flex items-center gap-2">
      {state?.message && <span role="status">{state.message}</span>}
      <button
        type="button"
        disabled={pending}
        onClick={() => confirm("Delete questions older than 90 days?") && run(() => deleteQuestions("old"))}
        className="underline decoration-dotted hover:text-cream"
      >
        Delete questions older than 90 days
      </button>
    </span>
  );
}
