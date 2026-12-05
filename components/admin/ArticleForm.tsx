"use client";

import { useActionState, useState } from "react";
import { saveArticle } from "@/app/admin/actions/articles";
import type { FormState } from "@/lib/admin/forms";
import type { Localized } from "@/lib/i18n-content";
import { slugify } from "@/lib/vehicles";
import LocalizedField from "./LocalizedField";
import LocalizedRichText from "./LocalizedRichText";
import ImageField from "./ImageField";
import { Field, Notice, SaveBar, Section } from "./ui";
import { useAdminForm } from "./useFormErrors";

export type ArticleFormValues = {
  id: string;
  isNew: boolean;
  slug: string;
  title: Localized;
  excerpt: Localized;
  content: Localized;
  cover_image: string | null;
  category_id: string | null;
  seo_title: Localized;
  seo_description: Localized;
  status: "draft" | "published";
  published_at: string;
};

/** ISO time -> value for <input type="datetime-local">, in Sri Lanka time (same on server and phone) */
function toLocalInput(iso: string) {
  const colombo = new Date(new Date(iso).getTime() + 5.5 * 3600_000);
  return colombo.toISOString().slice(0, 16);
}
/** "2026-12-05T09:30" (Sri Lanka time) -> ISO time */
const fromLocalInput = (value: string) => (value ? new Date(`${value}:00+05:30`).toISOString() : "");

export default function ArticleForm({ initial, categories }: { initial: ArticleFormValues; categories: { id: string; name: string }[] }) {
  const [state, formAction, saving] = useActionState<FormState, FormData>(saveArticle.bind(null, initial.id, initial.isNew), {});
  const [busy, setBusy] = useState(false);
  const { errors: err, formProps } = useAdminForm(state, formAction, busy);

  const [titleEn, setTitleEn] = useState(initial.title.en);
  const [slug, setSlug] = useState(initial.slug);
  const [slugTouched, setSlugTouched] = useState(!initial.isNew);
  const [status, setStatus] = useState(initial.status);
  const [when, setWhen] = useState(toLocalInput(initial.published_at));

  const shownSlug = slugTouched ? slug : slugify(titleEn);
  const whenIso = fromLocalInput(when);
  const [now] = useState(() => Date.now());
  const scheduled = status === "published" && whenIso && new Date(whenIso).getTime() > now;

  return (
    <form {...formProps} className="space-y-6">
      {state.message && <Notice tone="error">{state.message}</Notice>}

      <Section title="Article">
        <div className="space-y-5">
          <LocalizedField name="title" label="Title" required maxLength={200} defaultValue={initial.title} error={err["title.en"]} onEnglishChange={setTitleEn} />
          <LocalizedField
            name="excerpt"
            label="Excerpt"
            multiline
            rows={3}
            required
            maxLength={400}
            defaultValue={initial.excerpt}
            error={err["excerpt.en"]}
            hint="2–3 sentences shown on the article cards."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" error={err.category_id}>
              <select name="category_id" defaultValue={initial.category_id ?? ""} className="field">
                <option value="">No category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <ImageField
            name="cover_image"
            label="Cover image"
            required
            folder={`articles/${initial.id}`}
            defaultValue={initial.cover_image}
            error={err.cover_image}
            hint="Shown on the card, at the top of the article and when shared on WhatsApp / Facebook."
            onBusyChange={setBusy}
          />
        </div>
      </Section>

      <Section title="Content">
        <LocalizedRichText name="content" label="Article text" required folder={`articles/${initial.id}`} defaultValue={initial.content} error={err["content.en"]} />
      </Section>

      <Section title="Publishing">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Status">
            <select name="status" value={status} onChange={(e) => setStatus(e.target.value as "draft" | "published")} className="field">
              <option value="draft">Draft (not on the website)</option>
              <option value="published">Published</option>
            </select>
          </Field>
          <Field
            label="Publish date and time (Sri Lanka)"
            error={err.published_at}
            hint={status === "draft" ? "Used when you publish." : scheduled ? "Scheduled: it goes live automatically at this time (within 5 minutes)." : "Shown as the article date."}
          >
            <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} className="field" />
          </Field>
          <input type="hidden" name="published_at" value={whenIso} />
        </div>
      </Section>

      <Section title="Search engines and sharing" description="Optional. When empty, the title and excerpt are used.">
        <div className="space-y-5">
          <LocalizedField name="seo_title" label="SEO title" maxLength={120} defaultValue={initial.seo_title} hint="About 50–60 characters." />
          <LocalizedField name="seo_description" label="SEO description" multiline rows={2} maxLength={300} defaultValue={initial.seo_description} hint="About 150 characters." />
          <Field label="URL name" error={err.slug} hint={initial.isNew ? "Made from the English title. Changing it later breaks shared links." : "Changing this breaks links that were shared earlier."}>
            <div className="flex items-center rounded-[0.6rem] border border-line bg-panel focus-within:border-gold">
              <span className="hidden pl-3 text-sm text-mist sm:inline">/articles/</span>
              <input
                name="slug"
                value={shownSlug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                className="min-h-[2.9rem] w-full bg-transparent px-3 text-sm outline-none sm:pl-0.5"
                autoCapitalize="none"
                spellCheck={false}
              />
            </div>
          </Field>
        </div>
      </Section>

      <SaveBar cancelHref="/admin/articles" saving={saving} busy={busy} label={initial.isNew ? "Save article" : "Save changes"} />
    </form>
  );
}
