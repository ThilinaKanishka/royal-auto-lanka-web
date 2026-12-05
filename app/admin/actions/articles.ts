"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { createSessionClient } from "@/lib/supabase/server";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { ARTICLES_TAG } from "@/lib/data/articles";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { isEmptyHtml } from "@/lib/articles";
import { slugify } from "@/lib/vehicles";
import { isUuid, localizedText, readLocalized, zodErrors, type FormState } from "@/lib/admin/forms";

const articleSchema = z.object({
  title: localizedText(true, "Title", 200),
  slug: z.string().trim().max(100),
  excerpt: localizedText(true, "Excerpt", 400),
  content: z.object({ en: z.string(), si: z.string(), ta: z.string() }),
  cover_image: z.union([z.url("Upload a cover image"), z.literal("")]),
  category_id: z.union([z.uuid(), z.literal("")]),
  seo_title: localizedText(false, "SEO title", 120),
  seo_description: localizedText(false, "SEO description", 300),
  status: z.enum(["draft", "published"]),
  published_at: z.iso.datetime({ offset: true, message: "Choose a valid publish date" }),
});

/** Image files in the article's storage folder that are no longer used. */
async function cleanUpImages(id: string, keep: string[]) {
  const supabase = await createSessionClient();
  const folder = `articles/${id}`;
  const { data: files } = await supabase.storage.from(MEDIA_BUCKET).list(folder, { limit: 1000 });
  if (!files?.length) return;
  const used = keep.join(" ");
  const unused = files.filter((f) => f.id && !used.includes(`${folder}/${f.name}`)).map((f) => `${folder}/${f.name}`);
  if (unused.length) await supabase.storage.from(MEDIA_BUCKET).remove(unused);
}

export async function saveArticle(id: string, isNew: boolean, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  if (!isUuid(id)) return { ok: false, message: "Invalid article" };

  const parsed = articleSchema.safeParse({
    title: readLocalized(fd, "title"),
    slug: String(fd.get("slug") ?? ""),
    excerpt: readLocalized(fd, "excerpt"),
    content: readLocalized(fd, "content"),
    cover_image: String(fd.get("cover_image") ?? ""),
    category_id: String(fd.get("category_id") ?? ""),
    seo_title: readLocalized(fd, "seo_title"),
    seo_description: readLocalized(fd, "seo_description"),
    status: String(fd.get("status") ?? "draft"),
    published_at: String(fd.get("published_at") ?? ""),
  });
  if (!parsed.success) return zodErrors(parsed.error);
  const v = parsed.data;

  const content = {
    en: isEmptyHtml(v.content.en) ? "" : sanitizeArticleHtml(v.content.en),
    si: isEmptyHtml(v.content.si) ? "" : sanitizeArticleHtml(v.content.si),
    ta: isEmptyHtml(v.content.ta) ? "" : sanitizeArticleHtml(v.content.ta),
  };
  const errors: Record<string, string> = {};
  if (v.status === "published" && !content.en) errors["content.en"] = "Write the article (English) before publishing";
  if (v.status === "published" && !v.cover_image) errors.cover_image = "Add a cover image before publishing";
  if (Object.keys(errors).length) return { ok: false, message: "Please fix the highlighted fields.", errors };

  const slug = slugify(v.slug || v.title.en);
  if (!slug) return { ok: false, errors: { slug: "Enter a URL name" } };

  const row = {
    slug,
    title: v.title,
    excerpt: v.excerpt,
    content,
    cover_image: v.cover_image || null,
    category_id: v.category_id || null,
    seo_title: v.seo_title,
    seo_description: v.seo_description,
    status: v.status,
    published_at: v.published_at,
  };

  const supabase = await createSessionClient();
  const { error } = isNew ? await supabase.from("articles").insert({ id, ...row }) : await supabase.from("articles").update(row).eq("id", id);
  if (error) {
    if (error.code === "23505") return { ok: false, message: "Another article already uses this URL name.", errors: { slug: "Already used — change it" } };
    return { ok: false, message: `Could not save: ${error.message}` };
  }

  await cleanUpImages(id, [row.cover_image ?? "", content.en, content.si, content.ta]);
  updateTag(ARTICLES_TAG);
  redirect(`/admin/articles?saved=${encodeURIComponent(v.title.en)}`);
}

export async function deleteArticle(id: string): Promise<FormState> {
  await requireAdmin();
  if (!isUuid(id)) return { ok: false, message: "Invalid article" };
  const supabase = await createSessionClient();
  const { error } = await supabase.from("articles").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  await cleanUpImages(id, []);
  updateTag(ARTICLES_TAG);
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

const categorySchema = z.object({ name: localizedText(true, "Name", 60), slug: z.string().trim().max(60) });

export async function saveCategory(id: string | null, _prev: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = categorySchema.safeParse({ name: readLocalized(fd, "name"), slug: String(fd.get("slug") ?? "") });
  if (!parsed.success) return zodErrors(parsed.error);
  const slug = slugify(parsed.data.slug || parsed.data.name.en);
  if (!slug) return { ok: false, errors: { slug: "Enter a URL name" } };

  const supabase = await createSessionClient();
  let error;
  if (id) {
    ({ error } = await supabase.from("article_categories").update({ name: parsed.data.name, slug }).eq("id", id));
  } else {
    const { count } = await supabase.from("article_categories").select("id", { count: "exact", head: true });
    ({ error } = await supabase.from("article_categories").insert({ name: parsed.data.name, slug, sort_order: (count ?? 0) + 1 }));
  }
  if (error) return { ok: false, message: error.code === "23505" ? "Another category already uses this URL name." : error.message };
  updateTag(ARTICLES_TAG);
  return { ok: true, message: id ? "Category saved." : "Category added." };
}

export async function deleteCategory(id: string): Promise<FormState> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { error } = await supabase.from("article_categories").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  updateTag(ARTICLES_TAG);
  return { ok: true };
}

export async function moveCategory(id: string, direction: -1 | 1): Promise<FormState> {
  await requireAdmin();
  const supabase = await createSessionClient();
  const { data } = await supabase.from("article_categories").select("id, sort_order").order("sort_order").order("created_at");
  if (!data) return { ok: false, message: "Could not load categories" };
  const i = data.findIndex((c) => c.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= data.length) return { ok: true };
  [data[i], data[j]] = [data[j], data[i]];
  await Promise.all(data.map((c, idx) => supabase.from("article_categories").update({ sort_order: idx + 1 }).eq("id", c.id)));
  updateTag(ARTICLES_TAG);
  return { ok: true };
}
