"use server";

import { after } from "next/server";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/service";
import { getAssistantCatalog, getAssistantWords } from "@/lib/data/assistant";
import { parseQuestion, type Parsed } from "@/lib/assistant/parser";
import { buildReply, type Translate } from "@/lib/assistant/answer";
import { INTENTS } from "@/lib/assistant/synonyms";
import type { AskInput, AssistantReply, ResultType } from "@/lib/assistant/types";

const LANGS = ["en", "si", "ta"] as const;
const slug = z.string().max(120).regex(/^[a-z0-9-]+$/);
const id = z.string().max(120).regex(/^[A-Za-z0-9-]+$/);

const Input = z.object({
  text: z.string().trim().min(1).max(300),
  locale: z.enum(LANGS),
  context: z
    .object({
      modelSlug: slug.optional(),
      generationId: id.optional(),
      gradeSlugs: z.array(slug).max(10).optional(),
      intent: z.enum(INTENTS).optional(),
      features: z.array(z.string().max(60).regex(/^[a-z0-9_]+$/)).max(10).optional(),
    })
    .nullish(),
  pick: z.object({ modelSlug: slug.optional(), generationId: id.optional() }).nullish(),
});

const ANSWERED: ResultType[] = ["answer", "stock", "nostock", "compare", "chassis", "faq", "small_talk", "clarify"];

/**
 * The Vehicle Assistant: one request per question. Parses the question with
 * rules and fuzzy search (no AI), answers from our own database, and logs only
 * the question text and the result type.
 */
export async function askAssistant(input: AskInput): Promise<AssistantReply | { error: true }> {
  const parsedInput = Input.safeParse(input);
  if (!parsedInput.success) return { error: true };
  const { text, locale, context, pick } = parsedInput.data;

  let parsed: Parsed | null = null;
  try {
    const [catalog, words] = await Promise.all([getAssistantCatalog(), getAssistantWords()]);
    parsed = parseQuestion(text, catalog, { siteLocale: locale, context, pick, extraWords: words.extra, faqs: words.faqs });
    const t = (await getTranslations({ locale: parsed.lang, namespace: "assistant" })) as unknown as Translate;
    const reply = await buildReply(parsed, locale, t, words.faqs, catalog);
    log(text, reply.lang, parsed, reply.result);
    return reply;
  } catch (e) {
    console.error("assistant:", e);
    log(text, parsed?.lang ?? locale, parsed, "error");
    return { error: true };
  }
}

function log(question: string, lang: (typeof LANGS)[number], p: Parsed | null, result: ResultType) {
  after(async () => {
    try {
      const tg = p?.targets[0];
      await createServiceClient()
        .from("assistant_questions")
        .insert({
          question: question.slice(0, 300),
          lang,
          intent: p?.intent ?? null,
          result,
          answered: ANSWERED.includes(result),
          model: tg ? `${tg.model.brand} ${tg.model.name}${tg.generation ? ` ${tg.generation.code}` : ""}` : null,
        });
    } catch {
      // logging is best-effort
    }
  });
}
