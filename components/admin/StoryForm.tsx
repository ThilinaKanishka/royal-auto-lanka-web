"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { saveStory, type StoryFormState } from "@/app/admin/actions/stories";
import type { CustomerStory } from "@/lib/stories";
import PhotoManager from "./PhotoManager";
import { Field, Toggle } from "./VehicleForm";

export type StoryFormValues = Omit<CustomerStory, "id"> & { id: string | null };

const LANG_LABELS = { en: "English", si: "Sinhala", ta: "Tamil" } as const;

export default function StoryForm({ initial }: { initial: StoryFormValues }) {
  const [state, formAction, saving] = useActionState<StoryFormState, FormData>(saveStory.bind(null, initial.id), {});
  const [, startTransition] = useTransition();
  const [uploading, setUploading] = useState(false);
  const err = state.errors ?? {};

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (uploading) return;
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {state.message && (
        <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {state.message}
        </p>
      )}

      <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="mb-4 text-xs font-semibold tracking-[0.2em] text-gold uppercase">Photo</h2>
        <p className="mb-3 text-sm text-mist">The customer with the vehicle or the keys.</p>
        <PhotoManager name="photo" folder="customers" defaultValue={initial.photo ? [initial.photo] : []} max={1} error={err.photo} onBusyChange={setUploading} />
      </section>

      <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="mb-4 text-xs font-semibold tracking-[0.2em] text-gold uppercase">Story</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer first name" required error={err.first_name} hint="First name only, for privacy">
            <input name="first_name" defaultValue={initial.firstName} maxLength={40} className="field" />
          </Field>
          <Field label="Town" error={err.town}>
            <input name="town" defaultValue={initial.town} maxLength={60} className="field" placeholder="e.g. Kandy" />
          </Field>
          <Field label="Vehicle" error={err.vehicle}>
            <input name="vehicle" defaultValue={initial.vehicle} maxLength={100} className="field" placeholder="e.g. 2018 Toyota Aqua" />
          </Field>
          <Field label="Delivery date" required error={err.delivered_on}>
            <input type="date" name="delivered_on" defaultValue={initial.deliveredOn} className="field" />
          </Field>
          <Field label="Star rating" required error={err.rating}>
            <select name="rating" defaultValue={initial.rating} className="field">
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{"★".repeat(n)} ({n})</option>
              ))}
            </select>
          </Field>
          <Field label="Language of the review" required error={err.review_lang}>
            <select name="review_lang" defaultValue={initial.reviewLang} className="field">
              {(Object.keys(LANG_LABELS) as (keyof typeof LANG_LABELS)[]).map((l) => (
                <option key={l} value={l}>{LANG_LABELS[l]}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Review, in the customer's own words" required error={err.review} hint="Up to 600 characters. Shown exactly as written, in its language.">
            <textarea name="review" defaultValue={initial.review} rows={4} maxLength={600} className="field min-h-28 leading-relaxed" />
          </Field>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="mb-4 text-xs font-semibold tracking-[0.2em] text-gold uppercase">Permission</h2>
        <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 ${err.permission ? "border-red-400/70" : "border-line"} bg-panel`}>
          <input type="checkbox" name="permission" defaultChecked={initial.permission} className="mt-0.5 h-5 w-5 shrink-0 accent-[#b59a6e]" />
          <span className="text-sm">
            Customer gave permission to publish <span className="text-gold">*</span>
            <span className="mt-1 block text-xs text-mist">Their photo, first name, town, vehicle and review on the website and home page.</span>
          </span>
        </label>
        {err.permission && <p className="mt-1.5 text-sm text-red-300">{err.permission}</p>}
        <div className="mt-3 max-w-sm">
          <Toggle name="published" label="Show on the website" defaultChecked={initial.published} />
        </div>
      </section>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 flex gap-3 border-t border-line bg-ink/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border lg:bottom-4">
        <Link href="/admin/customers" className="btn btn-ghost flex-1 sm:flex-none">
          <span className="btn-label">Cancel</span>
        </Link>
        <button type="submit" disabled={saving || uploading} className="btn btn-gold flex-[2] disabled:opacity-60 sm:ml-auto sm:flex-none sm:px-10">
          <span className="btn-label">{saving ? "Saving…" : uploading ? "Uploading photo…" : initial.id ? "Save changes" : "Add story"}</span>
        </button>
      </div>
    </form>
  );
}
