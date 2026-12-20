/**
 * Vehicle Assistant classifier and name index tests: asking back, a clicked
 * option, teaching (a correction changes the answer), speed, and names typed
 * with mistakes or in Sinhala / Tamil.
 * Run: npm run test:assistant
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { catalog, classifier } from "./model";
import { buildIntentModel, parseQuestion } from "../../lib/assistant/parser";
import { SEED_EXAMPLES } from "../../lib/assistant/training/examples";
import { normalizeWord } from "../../lib/assistant/classifier";
import { nameKey } from "../../lib/assistant/names";

const model = classifier ?? buildIntentModel(catalog, SEED_EXAMPLES);

test("unsure: asks back with options", () => {
  const p = parseQuestion("yard eka balanna enna puluwanda", catalog, { classifier: model });
  assert.equal(p.intent, null);
  assert.ok(p.intentOptions.length >= 2, `options: ${p.intentOptions}`);
  assert.equal(p.understoodBy, "ask");
});

test("a clicked option answers that question", () => {
  const p = parseQuestion("yard eka balanna enna puluwanda", catalog, { classifier: model, pick: { intent: "faq_location" } });
  assert.equal(p.intent, "faq_location");
});

test("a clicked option keeps the vehicle", () => {
  const p = parseQuestion("aqua eka gana kiyanna", catalog, { classifier: model, pick: { intent: "fuel_economy", modelSlug: "toyota-aqua" } });
  assert.equal(p.intent, "fuel_economy");
  assert.deepEqual(p.targets.map((t) => t.model.slug), ["toyota-aqua"]);
});

test("teaching: after “Correct this”, the question and similar ones are understood", () => {
  const taught = buildIntentModel(catalog, [...SEED_EXAMPLES, { question: "yard eka balanna enna puluwanda", intent: "faq_location" }]);
  assert.equal(parseQuestion("yard eka balanna enna puluwanda", catalog, { classifier: taught }).intent, "faq_location");
  const similar = parseQuestion("yard eke balanna enna puluwanda machan", catalog, { classifier: taught });
  assert.equal(similar.intent, "faq_location");
  assert.equal(similar.understoodBy, "classifier");
});

test("vehicle names are not learned as question words", () => {
  const p = parseQuestion("Toyota Aqua 2015 fuel economy", catalog, { classifier: model });
  assert.ok(!p.classifierTokens.some((t) => /aqua|toyota|2015/.test(t)), `tokens: ${p.classifierTokens}`);
});

test("speed: under 50 ms per question (parser + classifier)", () => {
  let worst = 0;
  const start = performance.now();
  for (const e of SEED_EXAMPLES) {
    const s = performance.now();
    parseQuestion(e.question, catalog, { classifier: model });
    worst = Math.max(worst, performance.now() - s);
  }
  const avg = (performance.now() - start) / SEED_EXAMPLES.length;
  assert.ok(avg < 50, `average ${avg.toFixed(1)} ms`);
  assert.ok(worst < 50, `worst ${worst.toFixed(1)} ms`);
});

test("spelling: Singlish and Sinhala / Tamil variants look the same", () => {
  assert.equal(normalizeWord("thiyenawada"), normalizeWord("tiyenavada"));
  assert.equal(normalizeWord("ප්‍රීමියෝ"), normalizeWord("ප්‍රිමියො"));
  assert.equal(normalizeWord("பிரீமியோ"), normalizeWord("பிரிமியொ"));
  assert.equal(nameKey("alyon"), nameKey("allion"));
  assert.equal(nameKey("lief"), nameKey("leaf"));
  assert.equal(nameKey("aksio"), nameKey("axio"));
});

const NAMES: [string, string][] = [
  ["corola axio price", "toyota-corolla-axio"],
  ["land crusier prado seats", "toyota-land-cruiser-prado"],
  ["preus fuel", "toyota-prius"],
  ["harier power", "toyota-harrier"],
  ["serina seats", "nissan-serena"],
  ["ප්‍රයස් මිල", "toyota-prius"],
  ["ඇක්වාගේ මිල", "toyota-aqua"],
  ["අලියන් ටයර්", "toyota-allion"],
  ["பிரியுஸ் விலை", "toyota-prius"],
  ["அக்வாவின் விலை", "toyota-aqua"],
];
for (const [q, slug] of NAMES) {
  test(`name: ${q}`, () => {
    const p = parseQuestion(q, catalog, { classifier: model });
    assert.deepEqual(p.targets.map((t) => t.model.slug), [slug]);
  });
}

test("ordinary words are not vehicle names", () => {
  for (const q of ["spare parts", "service center", "leasing options", "opening hours", "phone number eka"])
    assert.deepEqual(parseQuestion(q, catalog, { classifier: model }).targets, [], q);
});
