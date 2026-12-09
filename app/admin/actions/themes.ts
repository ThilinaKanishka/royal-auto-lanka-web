"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { THEMES_TAG } from "@/lib/data/themes";
import { isUuid, type FormState } from "@/lib/admin/forms";
import { INTENSITIES, isReligious, OFFER_WORDS, PLACEMENTS, THEME_KINDS } from "@/lib/themes";

const fail = (message: string): FormState => ({ ok: false, message });
const loc = (max: number) => z.object({ en: z.string().trim().max(max), si: z.string().trim().max(max).default(""), ta: z.string().trim().max(max).default("") });
const time = z.union([z.string().regex(/^\d{2}:\d{2}$/, "Enter a valid time"), z.literal("")]);

const themeInput = z.object({
  name: z.string().trim().min(1, "Enter a name").max(80),
  kind: z.enum(THEME_KINDS),
  enabled: z.boolean(),
  start_date: z.iso.date("Enter the start date"),
  end_date: z.iso.date("Enter the end date"),
  repeat_yearly: z.boolean(),
  banner_text: loc(160).refine((v) => v.en.length > 0, "Enter the banner text in English"),
  banner_link: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^(\/|https:\/\/)/.test(v), "The link must start with / (a page on this site) or https://"),
  placement: z.enum(PLACEMENTS),
  intensity: z.enum(INTENSITIES),
  nakath: z
    .array(z.object({ name: loc(80).refine((v) => v.en.length > 0, "Enter each nakath name in English"), at: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Enter the date and time of each nakath") }))
    .max(20),
  dansala: z
    .object({ place: loc(160), date: z.union([z.iso.date(), z.literal("")]), from: time, to: time })
    .nullable(),
});
export type ThemeInput = z.input<typeof themeInput>;

export async function saveTheme(id: string | null, input: ThemeInput): Promise<FormState> {
  await requireAdmin();
  if (id && !isUuid(id)) return fail("Unknown theme");
  const parsed = themeInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the form");
  const t = parsed.data;

  if (t.end_date < t.start_date) return fail("The end date must be on or after the start date");
  if ((Date.parse(t.end_date) - Date.parse(t.start_date)) / 86_400_000 >= 366) return fail("A theme can last at most a year");

  if (isReligious(t.kind)) {
    const texts = [t.banner_text.en, t.banner_text.si, t.banner_text.ta, ...(t.dansala ? [t.dansala.place.en, t.dansala.place.si, t.dansala.place.ta] : [])];
    if (texts.some((x) => OFFER_WORDS.test(x))) {
      return fail("Vesak and Poson banners are for greetings only. Please remove words about offers, discounts or prices.");
    }
  }
  let dansala = null;
  if (t.kind === "poson" && t.dansala && t.dansala.place.en) {
    if (!t.dansala.date) return fail("Enter the dansala date (or clear the place to hide it)");
    dansala = t.dansala;
  }

  const row = {
    name: t.name,
    kind: t.kind,
    enabled: t.enabled,
    start_date: t.start_date,
    end_date: t.end_date,
    repeat_yearly: t.repeat_yearly,
    banner_text: t.banner_text,
    banner_link: t.banner_link || null,
    placement: t.placement,
    intensity: t.intensity,
    extras: t.kind === "avurudu" ? { nakath: t.nakath } : t.kind === "poson" ? { dansala } : {},
  };
  const db = await createSessionClient();
  const { error } = id ? await db.from("seasonal_themes").update(row).eq("id", id) : await db.from("seasonal_themes").insert({ ...row, sort_order: 100 });
  if (error) return fail(error.message);
  updateTag(THEMES_TAG);
  return { ok: true };
}

export async function setThemeEnabled(id: string, enabled: boolean): Promise<FormState> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Unknown theme");
  const db = await createSessionClient();
  const { error } = await db.from("seasonal_themes").update({ enabled }).eq("id", id);
  if (error) return fail(error.message);
  updateTag(THEMES_TAG);
  return { ok: true, message: enabled ? "Switched on. It shows on the website during its dates." : "Switched off." };
}

export async function deleteTheme(id: string): Promise<FormState> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Unknown theme");
  const db = await createSessionClient();
  const { error } = await db.from("seasonal_themes").delete().eq("id", id);
  if (error) return fail(error.message);
  updateTag(THEMES_TAG);
  return { ok: true, message: "Deleted." };
}
