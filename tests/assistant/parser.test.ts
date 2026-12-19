/**
 * Vehicle Assistant parser tests: example questions in English, Sinhala, Tamil
 * and Singlish (with spelling mistakes). Each checks the model, generation,
 * grade, feature, intent and answer language the parser finds.
 * Run: npm run test:assistant
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { catalogFromFiles } from "./catalog-from-files";
import { parseQuestion, type ChatContext, type InventoryQuery, type Parsed } from "../../lib/assistant/parser";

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
  /** filters read for "what vehicles do you have" (null = must not be set) */
  inventory?: Partial<Pick<InventoryQuery, "body" | "fuel" | "minPrice" | "maxPrice" | "yearFrom" | "yearTo" | "brand">>;
  /** the last model must be forgotten (no model, context not used) */
  forget?: boolean;
};

const vitz130: ChatContext = { modelSlug: "toyota-vitz", generationId: gen("toyota-vitz", "XP130"), intent: "fuel_economy" };
/** the customer's last question was the price of a Toyota Allion ZZT240 */
const allion240: ChatContext = { modelSlug: "toyota-allion", generationId: gen("toyota-allion", "T240"), intent: "price" };
const NO_FILTERS = { body: null, fuel: null, minPrice: null, maxPrice: null, yearFrom: null, yearTo: null, brand: null };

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
  // --- Follow-up after "Allion ZZT240 price": spec questions keep the model ---
  { q: "eke fuel kiyada?", intent: "fuel_economy", models: ["toyota-allion"], gen: "T240", lang: "si", context: allion240 },
  { q: "what about the tyre size?", intent: "tyres", models: ["toyota-allion"], gen: "T240", lang: "en", context: allion240 },
  { q: "eke seats kiyada", intent: "seats", models: ["toyota-allion"], gen: "T240", lang: "si", context: allion240 },
  { q: "එකේ එන්ජිම", intent: "engine", models: ["toyota-allion"], gen: "T240", lang: "si", context: allion240 },
  { q: "அதன் மைலேஜ் எவ்வளவு", intent: "fuel_economy", models: ["toyota-allion"], gen: "T240", lang: "ta", context: allion240 },
  // --- …general questions forget it ---
  { q: "machan monwda brand new oyala gawa gann thiyna wahna", intent: "brand_new", lang: "si", context: allion240, forget: true, inventory: NO_FILTERS },
  { q: "what are your opening hours", intent: "faq_hours", lang: "en", context: allion240, forget: true },
  { q: "showroom eka koheda", intent: "faq_location", lang: "si", context: allion240, forget: true },
  { q: "I want to sell my car", intent: "faq_sell", context: allion240, forget: true },
  { q: "phone number eka", intent: "faq_phone", context: allion240, forget: true },
  { q: "is it in stock?", intent: "inventory", context: allion240, forget: true },
  { q: "what vehicles do you have", intent: "inventory", lang: "en", context: allion240, forget: true, inventory: NO_FILTERS },
  { q: "ඔබ විවෘත වේලාව කීයටද", intent: "faq_hours", lang: "si", context: allion240, forget: true },
  { q: "உங்கள் முகவரி என்ன", intent: "faq_location", lang: "ta", context: allion240, forget: true },
  { q: "aiya kochchara welawata arinne", intent: "faq_hours", lang: "si", context: allion240, forget: true },
  // --- "What vehicles do you have?" ---
  { q: "monawada thiyena wahana", intent: "inventory", lang: "si", forget: true, inventory: NO_FILTERS },
  { q: "monwda thiyna wahna", intent: "inventory", lang: "si", forget: true, inventory: NO_FILTERS },
  { q: "oyala gawa mokada thiyenne", intent: "inventory", lang: "si", forget: true, inventory: NO_FILTERS },
  { q: "oyala langa mokakda thiyenne bn", intent: "inventory", lang: "si", forget: true },
  { q: "stock eke thiyena wahana", intent: "inventory", lang: "si", forget: true, inventory: NO_FILTERS },
  { q: "machan vahana monawada thiyenawada", intent: "inventory", lang: "si", forget: true },
  { q: "aiya ganna puluwan wahana mokada", intent: "inventory", lang: "si", forget: true },
  { q: "available cars", intent: "inventory", lang: "en", forget: true, inventory: { body: "car" } },
  { q: "What cars do you have for sale?", intent: "inventory", lang: "en", forget: true, inventory: { body: "car" } },
  { q: "show me your stock", intent: "inventory", lang: "en", forget: true },
  { q: "විකුණන්න තියෙන වාහන", intent: "inventory", lang: "si", forget: true, inventory: NO_FILTERS },
  { q: "ඔයාලා ළඟ තියෙන වාහන මොනවද", intent: "inventory", lang: "si", forget: true, inventory: NO_FILTERS },
  { q: "உங்களிடம் என்ன வாகனங்கள் உள்ளன", intent: "inventory", lang: "ta", forget: true, inventory: NO_FILTERS },
  { q: "விற்பனைக்கு உள்ள கார்கள்", intent: "inventory", lang: "ta", forget: true, inventory: { body: "car" } },
  // --- …with filters ---
  { q: "hybrid cars under 50 lakhs", intent: "inventory", lang: "en", inventory: { fuel: "hybrid", body: "car", maxPrice: 5_000_000, minPrice: null } },
  { q: "lakh 80 wage wahana thiyenawada", intent: "inventory", lang: "si", inventory: { minPrice: 6_800_000, maxPrice: 9_200_000 } },
  { q: "lakshe 60ta adu kar thiyenawada", intent: "inventory", lang: "si", inventory: { body: "car", maxPrice: 6_000_000 } },
  { q: "toyota suv thiyenawada", intent: "inventory", lang: "si", inventory: { brand: "Toyota", body: "suv" } },
  { q: "Toyota vehicles do you have", intent: "inventory", inventory: { brand: "Toyota", body: null } },
  { q: "vans available", intent: "inventory", lang: "en", inventory: { body: "van" } },
  { q: "do you have SUVs between 1 and 1.5 crore", intent: "inventory", inventory: { body: "suv", minPrice: 10_000_000, maxPrice: 15_000_000 } },
  { q: "cars after 2018 under 8 million", intent: "inventory", inventory: { body: "car", yearFrom: 2018, yearTo: null, maxPrice: 8_000_000 } },
  { q: "2017 hybrid wahana thiyenawada", intent: "inventory", lang: "si", inventory: { fuel: "hybrid", yearFrom: 2017, yearTo: 2017 } },
  { q: "aiya hybrid ekak ganna puluwanda", intent: "inventory", lang: "si", inventory: { fuel: "hybrid" } },
  { q: "diesel van thiyenawada", intent: "inventory", lang: "si", inventory: { fuel: "diesel", body: "van" } },
  { q: "budget Rs. 4,500,000 vehicles", intent: "inventory", inventory: { maxPrice: 4_500_000 } },
  { q: "ලක්ෂ 50ට අඩු හයිබ්‍රිඩ් වාහන", intent: "inventory", lang: "si", inventory: { fuel: "hybrid", maxPrice: 5_000_000 } },
  { q: "ජීප් තියෙනවද", intent: "inventory", lang: "si", inventory: { body: "suv" } },
  { q: "50 லட்சத்துக்குள் கார்கள் உள்ளனவா", intent: "inventory", lang: "ta", inventory: { body: "car", maxPrice: 5_000_000 } },
  { q: "ஹைப்ரிட் வாகனங்கள் இருக்கா", intent: "inventory", lang: "ta", inventory: { fuel: "hybrid" } },
  // --- Brand new / unregistered ---
  { q: "do you have brand new cars", intent: "brand_new", lang: "en", forget: true },
  { q: "unregistered vehicles thiyenawada", intent: "brand_new", lang: "si", forget: true },
  { q: "brand new toyota suv ekak ganna puluwanda", intent: "brand_new", lang: "si", inventory: { brand: "Toyota", body: "suv" } },
  { q: "අලුත්ම වාහන තියෙනවද", intent: "brand_new", lang: "si", forget: true },
  { q: "புத்தம் புதிய கார்கள் உள்ளனவா", intent: "brand_new", lang: "ta", forget: true },
  // --- A model named: still a model question ---
  { q: "Premio stock eke thiyenawada", intent: "stock", models: ["toyota-premio"], lang: "si", context: allion240 },
  { q: "aiya vitz ekka fuel kiyada", intent: "fuel_economy", models: ["toyota-vitz"], lang: "si" },
  { q: "machan axio 2010 gana kiyada", intent: "price", models: ["toyota-corolla-axio"], gen: "E140", lang: "si" },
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
      if (c.forget) {
        assert.equal(p.usedContext, false, "must forget the last model");
        assert.deepEqual(p.targets.map((t) => t.model.slug), [], "no model");
      }
      if (c.inventory) {
        assert.ok(p.inventory, "inventory filters");
        for (const [k, v] of Object.entries(c.inventory)) assert.equal(p.inventory![k as keyof InventoryQuery], v, `filter ${k}`);
      }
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
