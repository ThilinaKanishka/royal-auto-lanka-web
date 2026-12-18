import "server-only";
import { createSessionClient } from "@/lib/supabase/server";
import { toLocalized, type Localized } from "@/lib/i18n-content";
import { FEATURE_GROUPS, FEATURE_WORDS } from "@/lib/assistant/synonyms";

export type AdminQuestion = {
  id: number;
  question: string;
  lang: string;
  intent: string | null;
  result: string;
  answered: boolean;
  model: string | null;
  createdAt: string;
};

export type QuestionFilter = "all" | "unanswered";

/** Recent questions (newest first), optionally only unanswered or matching a word. */
export async function listQuestions(filter: QuestionFilter, q: string): Promise<{ rows: AdminQuestion[]; total: number; unanswered: number; week: number }> {
  const db = await createSessionClient();
  let query = db
    .from("assistant_questions")
    .select("id, question, lang, intent, result, answered, model, created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .limit(200);
  if (filter === "unanswered") query = query.eq("answered", false);
  const term = q.trim().replace(/[%,()]/g, "").slice(0, 60);
  if (term) query = query.ilike("question", `%${term}%`);
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const [list, unanswered, week] = await Promise.all([
    query,
    db.from("assistant_questions").select("id", { count: "exact", head: true }).eq("answered", false).gte("created_at", since),
    db.from("assistant_questions").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  if (list.error) throw new Error(list.error.message);
  return {
    rows: (list.data ?? []).map((r) => ({
      id: r.id,
      question: r.question,
      lang: r.lang,
      intent: r.intent,
      result: r.result,
      answered: r.answered,
      model: r.model,
      createdAt: r.created_at,
    })),
    total: list.count ?? 0,
    unanswered: unanswered.count ?? 0,
    week: week.count ?? 0,
  };
}

export type AdminFaq = { id: string; keywords: string[]; question: Localized; answer: Localized; active: boolean; sortOrder: number };

export async function listFaqs(): Promise<AdminFaq[]> {
  const db = await createSessionClient();
  const { data, error } = await db.from("assistant_faqs").select("id, keywords, question, answer, active, sort_order").order("sort_order").order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []).map((f) => ({
    id: f.id,
    keywords: f.keywords ?? [],
    question: toLocalized(f.question),
    answer: toLocalized(f.answer),
    active: f.active,
    sortOrder: f.sort_order,
  }));
}

export type AdminSynonym = { id: string; kind: "intent" | "feature" | "model"; target: string; word: string };

export async function listSynonyms(): Promise<AdminSynonym[]> {
  const db = await createSessionClient();
  const { data, error } = await db.from("assistant_synonyms").select("id, kind, target, word").order("kind").order("target").order("word").limit(2000);
  if (error) throw new Error(error.message);
  return (data ?? []) as AdminSynonym[];
}

/** Features and models the admin can add words to: [key, label]. */
export async function synonymTargets(): Promise<{ features: [string, string][]; models: [string, string][] }> {
  const db = await createSessionClient();
  const [feats, models, brands] = await Promise.all([
    db.from("car_features").select("key, label").order("key").limit(1000),
    db.from("car_models").select("slug, name, brand_id").order("name").limit(1000),
    db.from("car_brands").select("id, name"),
  ]);
  const features = new Map<string, string>();
  for (const k of Object.keys(FEATURE_GROUPS)) features.set(k, `${k.replace(/_/g, " ")} (group)`);
  for (const k of Object.keys(FEATURE_WORDS)) if (!features.has(k)) features.set(k, k.replace(/_/g, " "));
  for (const f of feats.data ?? []) features.set(f.key, toLocalized(f.label).en || f.key);
  const brandName = new Map((brands.data ?? []).map((b) => [b.id, b.name]));
  return {
    features: [...features.entries()].sort((a, b) => a[1].localeCompare(b[1])),
    models: (models.data ?? []).map((m) => [m.slug, `${brandName.get(m.brand_id) ?? ""} ${m.name}`.trim()] as [string, string]).sort((a, b) => a[1].localeCompare(b[1])),
  };
}
