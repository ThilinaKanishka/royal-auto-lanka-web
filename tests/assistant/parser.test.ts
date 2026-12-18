/**
 * Vehicle Assistant parser tests: example questions in English, Sinhala, Tamil
 * and Singlish (with spelling mistakes). Each checks the model, generation,
 * grade, feature, intent and answer language the parser finds.
 * Run: npm run test:assistant
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { catalogFromFiles } from "./catalog-from-files";
import { parseQuestion, type ChatContext, type Parsed } from "../../lib/assistant/parser";

const catalog = catalogFromFiles();
const gen = (model: string, code: string) => catalog.models.find((m) => m.slug === model)!.generations.find((g) => g.code === code)!.id;

type Case = {
  q: string;
  intent: Parsed["intent"];
  /** model slugs, in order (compare) */
  models?: string[];
  /** generation code of the first model; "?" = must ask which generation */
  gen?: string;
  grade?: string;
  feature?: string;
  lang?: "en" | "si" | "ta";
  context?: ChatContext;
  chassis?: string;
  site?: "en" | "si" | "ta";
};

const vitz130: ChatContext = { modelSlug: "toyota-vitz", generationId: gen("toyota-vitz", "XP130"), intent: "fuel_economy" };

const CASES: Case[] = [
  // --- English ---
  { q: "Toyota Vitz KSP130 1.0 F fuel economy", intent: "fuel_economy", models: ["toyota-vitz"], gen: "XP130", grade: "1.0 F", lang: "en" },
  { q: "Axio 2015 tyre size", intent: "tyres", models: ["toyota-corolla-axio"], gen: "E160", lang: "en" },
  { q: "What is the engine cc of Sunny FB15?", intent: "engine", models: ["nissan-sunny"], gen: "B15", lang: "en" },
  { q: "Corolla Fielder NZE161G seats", intent: "seats", models: ["toyota-corolla-fielder"], gen: "E160" },
  { q: "nissan leaf price", intent: "price", models: ["nissan-leaf"], gen: "?" },
  { q: "land cruiser prado 2015 4wd", intent: "drive", models: ["toyota-land-cruiser-prado"], gen: "J150" },
  { q: "Vitz KSP90 model code", intent: "model_code", models: ["toyota-vitz"], gen: "XP90" },
  { q: "hiace kdh boot space", intent: "boot", models: ["toyota-hiace"], gen: "H200" },
  { q: "c-hr power", intent: "power", models: ["toyota-c-hr"], gen: "AX10" },
  { q: "which axio grades have push start", intent: "feature", models: ["toyota-corolla-axio"], feature: "push_start" },
  { q: "Does the Premio have cruise control?", intent: "feature", models: ["toyota-premio"], feature: "cruise_control" },
  { q: "Toyota Aqua vs Toyota Prius vs Nissan Leaf", intent: "compare", models: ["toyota-aqua", "toyota-prius", "nissan-leaf"] },
  { q: "Sunny FB15 or Corolla NZE121", intent: "compare", models: ["nissan-sunny", "toyota-corolla"], gen: "B15" },
  { q: "yaris cross transmission", intent: "transmission", models: ["toyota-yaris-cross"] },
  { q: "corolla axio dimensions", intent: "dimensions", models: ["toyota-corolla-axio"], gen: "?" },
  { q: "aqua colours", intent: "colours", models: ["toyota-aqua"] },
  { q: "Prado weight", intent: "weight", models: ["toyota-land-cruiser-prado"] },
  { q: "Allion A18 S Package 2012 seats", intent: "seats", models: ["toyota-allion"], gen: "T260", grade: "A18 S Package" },
  { q: "Do you have a Premio in stock?", intent: "stock", models: ["toyota-premio"] },
  { q: "manufacture year of NZE141-6012345", intent: "chassis_year", chassis: "NZE141" },
  { q: "what are your opening hours", intent: "faq_hours", lang: "en" },
  { q: "where is your showroom", intent: "faq_location" },
  { q: "phone number", intent: "faq_phone" },
  { q: "can I book a test drive", intent: "faq_test_drive" },
  { q: "I want to sell my car", intent: "faq_sell" },
  { q: "Vitz XP130 airbags", intent: "feature", models: ["toyota-vitz"], gen: "XP130", feature: "airbag_driver" },
  // --- Spelling mistakes ---
  { q: "vits fuel", intent: "fuel_economy", models: ["toyota-vitz"], gen: "?" },
  { q: "alion tyer size", intent: "tyres", models: ["toyota-allion"] },
  { q: "premeo vs alion", intent: "compare", models: ["toyota-premio", "toyota-allion"] },
  { q: "fielder milage", intent: "fuel_economy", models: ["toyota-corolla-fielder"] },
  { q: "axio reverse camara", intent: "feature", models: ["toyota-corolla-axio"], feature: "rear_camera" },
  { q: "vitz transmision", intent: "transmission", models: ["toyota-vitz"] },
  { q: "camry prise", intent: "price", models: ["toyota-camry"] },
  // --- Singlish ---
  { q: "vitz ekka fuel kiyada", intent: "fuel_economy", models: ["toyota-vitz"], lang: "si" },
  { q: "Premio stock eke thiyenawada", intent: "stock", models: ["toyota-premio"], lang: "si" },
  { q: "vitz 2012 reverse camera thiyenawada", intent: "feature", models: ["toyota-vitz"], gen: "XP130", feature: "rear_camera", lang: "si" },
  { q: "sunny ekka cc kiyada", intent: "engine", models: ["nissan-sunny"], lang: "si" },
  { q: "voxy seats kiyada", intent: "seats", models: ["toyota-voxy"], lang: "si" },
  { q: "raize 4wd da", intent: "drive", models: ["toyota-raize"], lang: "si" },
  { q: "aqua da prius da hoda", intent: "compare", models: ["toyota-aqua", "toyota-prius"], lang: "si" },
  { q: "showroom eka koheda", intent: "faq_location", lang: "si" },
  { q: "axio 2010 gana kiyada", intent: "price", models: ["toyota-corolla-axio"], gen: "E140", lang: "si" },
  // --- Sinhala ---
  { q: "ඇක්සියෝ ටයර් සයිස් එක", intent: "tyres", models: ["toyota-corolla-axio"], lang: "si" },
  { q: "ප්‍රියස් එකේ ඉන්ධන පිරිමැසුම", intent: "fuel_economy", models: ["toyota-prius"], lang: "si" },
  { q: "ඇක්වා එකේ මිල කීයද", intent: "price", models: ["toyota-aqua"], lang: "si" },
  { q: "විට්ස් KSP130 එකේ පුෂ් ස්ටාර්ට් තියෙනවද", intent: "feature", models: ["toyota-vitz"], gen: "XP130", feature: "push_start", lang: "si" },
  { q: "ඔබ විවෘත වේලාව කීයටද", intent: "faq_hours", lang: "si" },
  { q: "ප්‍රීමියෝ 2018 එන්ජිම", intent: "engine", models: ["toyota-premio"], gen: "T260", lang: "si" },
  // --- Tamil ---
  { q: "Aqua மைலேஜ் எவ்வளவு?", intent: "fuel_economy", models: ["toyota-aqua"], lang: "ta" },
  { q: "Vitz டயர் அளவு", intent: "tyres", models: ["toyota-vitz"], lang: "ta" },
  { q: "Allion மற்றும் Premio ஒப்பிடு", intent: "compare", models: ["toyota-allion", "toyota-premio"], lang: "ta" },
  { q: "யாரிஸ் விலை என்ன", intent: "price", models: ["toyota-yaris"], lang: "ta" },
  { q: "உங்கள் முகவரி என்ன", intent: "faq_location", lang: "ta" },
  { q: "Prius KSP130 இல்லை, Axio 2014 எஞ்சின்", intent: "compare", models: ["toyota-prius", "toyota-vitz", "toyota-corolla-axio"], lang: "ta" },
  // --- Follow-up questions (remember the last model) ---
  { q: "what about the tyre size?", intent: "tyres", models: ["toyota-vitz"], gen: "XP130", context: vitz130 },
  { q: "and the colours", intent: "colours", models: ["toyota-vitz"], gen: "XP130", context: vitz130 },
  { q: "and the Aqua?", intent: "fuel_economy", models: ["toyota-aqua"], context: vitz130 },
  { q: "ටයර් සයිස් එක?", intent: "tyres", models: ["toyota-vitz"], gen: "XP130", lang: "si", context: vitz130 },
  // --- Nothing to find ---
  { q: "asdfgh qwerty", intent: null },
];

let passed = 0;
const failures: string[] = [];

for (const c of CASES) {
  test(c.q, () => {
    try {
      const p = parseQuestion(c.q, catalog, { siteLocale: c.site ?? "en", context: c.context });
      assert.equal(p.intent, c.intent, "intent");
      if (c.models) assert.deepEqual(p.targets.map((t) => t.model.slug), c.models, "models");
      if (c.gen === "?") assert.equal(p.targets[0].generation, null, "should ask which generation");
      else if (c.gen) assert.equal(p.targets[0].generation?.code, c.gen, "generation");
      if (c.grade) assert.ok(p.targets[0].grades.some((g) => g.name === c.grade), `grade ${c.grade}, got ${p.targets[0].grades.map((g) => g.name)}`);
      if (c.feature) assert.ok(p.features.includes(c.feature), `feature ${c.feature}, got ${p.features}`);
      if (c.lang) assert.equal(p.lang, c.lang, "language");
      if (c.chassis) assert.equal(p.chassis?.code, c.chassis, "chassis code");
      passed++;
    } catch (e) {
      failures.push(`${c.q} → ${(e as Error).message.split("\n")[0]}`);
      throw e;
    }
  });
}

after(() => {
  const pct = ((passed / CASES.length) * 100).toFixed(1);
  console.log(`\nAssistant parser pass rate: ${passed}/${CASES.length} (${pct}%)`);
  for (const f of failures) console.log(`  FAIL ${f}`);
});
