/**
 * Trains the Vehicle Assistant's intent classifier at build time and checks it:
 * 5-fold cross-validation accuracy on the examples and the time per question.
 * The build stops if the classifier got much worse or too slow.
 *
 * Examples: lib/assistant/training/examples.ts, plus the examples table when
 * SUPABASE_SERVICE_ROLE_KEY and the Supabase URL are set (otherwise skipped).
 * The live server trains the same way from the examples table, and again after
 * every change in the admin.
 *
 * Run: npx tsx scripts/train-assistant.ts
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { catalogFromFiles } from "../tests/assistant/catalog-from-files";
import { buildIntentModel, dictionaryExamples, parseQuestion } from "../lib/assistant/parser";
import { classify, trainClassifier } from "../lib/assistant/classifier";
import { SEED_EXAMPLES } from "../lib/assistant/training/examples";

const MIN_ACCURACY = 0.75;
const MAX_MS = 50;

async function dbExamples(): Promise<{ question: string; intent: string }[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return [];
  try {
    const res = await fetch(`${url}/rest/v1/assistant_examples?select=question,intent&limit=10000`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    });
    return res.ok ? ((await res.json()) as { question: string; intent: string }[]) : [];
  } catch {
    return [];
  }
}

/** The seed migration must hold the same examples as examples.ts (regenerate it after changing them). */
function checkSeedMigration() {
  const file = join(process.cwd(), "supabase", "migrations", "20261219000002_assistant_examples_seed.sql");
  if (!existsSync(file)) return;
  const m = readFileSync(file, "utf8").match(/\((\d+) examples\)/);
  if (m && Number(m[1]) !== SEED_EXAMPLES.length)
    throw new Error(`The seed migration has ${m[1]} examples but examples.ts has ${SEED_EXAMPLES.length}: run npx tsx scripts/assistant-examples-sql.ts`);
}

async function main() {
  checkSeedMigration();
  const catalog = catalogFromFiles();
  const fromDb = await dbExamples();
  const seen = new Set<string>();
  const examples = [...SEED_EXAMPLES, ...fromDb].filter((e) => {
    const k = `${e.question.trim().toLowerCase()}|${e.intent}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  const t0 = performance.now();
  const model = buildIntentModel(catalog, examples);
  const trainMs = performance.now() - t0;

  // 5-fold cross-validation on the examples (classifier alone, without the rules; the dictionary words are always trained on)
  const toItem = (e: { question: string; intent: string }) => ({ intent: e.intent, tokens: parseQuestion(e.question, catalog).classifierTokens });
  const dict = dictionaryExamples().map(toItem);
  const items = examples.map(toItem);
  let right = 0;
  for (let fold = 0; fold < 5; fold++) {
    const train = [...dict, ...items.filter((_, i) => i % 5 !== fold)];
    const test = items.filter((_, i) => i % 5 === fold);
    const m = trainClassifier(train as Parameters<typeof trainClassifier>[0]);
    for (const t of test) if (classify(m, t.tokens).intent === t.intent) right++;
  }
  const accuracy = right / items.length;

  // Time per question (parser + classifier)
  let worst = 0;
  const t1 = performance.now();
  for (const e of examples) {
    const s = performance.now();
    parseQuestion(e.question, catalog, { classifier: model });
    worst = Math.max(worst, performance.now() - s);
  }
  const avg = (performance.now() - t1) / examples.length;

  console.log(
    `assistant classifier: ${examples.length} examples (${fromDb.length} from the database), ${model.intents.length} intents, ` +
      `trained in ${trainMs.toFixed(0)} ms, cross-validation ${(accuracy * 100).toFixed(1)}%, ${avg.toFixed(2)} ms per question (worst ${worst.toFixed(1)} ms)`,
  );
  if (accuracy < MIN_ACCURACY) throw new Error(`Classifier accuracy ${(accuracy * 100).toFixed(1)}% is below ${MIN_ACCURACY * 100}%`);
  if (avg > MAX_MS) throw new Error(`Classifier takes ${avg.toFixed(1)} ms per question (limit ${MAX_MS} ms)`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
