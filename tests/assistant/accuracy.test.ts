/**
 * Vehicle Assistant accuracy tests: 130+ varied questions that are not in the
 * training examples: other wordings, spelling mistakes, Singlish, Sinhala,
 * Tamil, follow-up questions and general questions after a vehicle question.
 * Prints the pass rate at the end.
 * Run: npm run test:assistant
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { catalog, classifier } from "./model";
import { parseQuestion, type ChatContext, type Parsed } from "../../lib/assistant/parser";

const gen = (model: string, code: string) => catalog.models.find((m) => m.slug === model)!.generations.find((g) => g.code === code)!.id;

type Case = {
  q: string;
  intent: Parsed["intent"];
  /** model slugs, in order */
  models?: string[];
  /** generation code of the first model */
  gen?: string;
  lang?: "en" | "si" | "ta";
  context?: ChatContext;
  /** the last model must be forgotten */
  forget?: boolean;
  fuel?: string;
  /** rules and classifier unsure: must ask back, with this intent among the options */
  ask?: Parsed["intent"];
};

const vitz130: ChatContext = { modelSlug: "toyota-vitz", generationId: gen("toyota-vitz", "XP130"), intent: "fuel_economy" };
const allion240: ChatContext = { modelSlug: "toyota-allion", generationId: gen("toyota-allion", "T240"), intent: "price" };

const V = ["toyota-vitz"];
const AQ = ["toyota-aqua"];
const AX = ["toyota-corolla-axio"];
const PR = ["toyota-premio"];
const AL = ["toyota-allion"];
const FI = ["toyota-corolla-fielder"];
const PS = ["toyota-prius"];
const PD = ["toyota-land-cruiser-prado"];
const HI = ["toyota-hiace"];

export const ACCURACY_CASES: Case[] = [
  // --- English, other wordings ---
  { q: "how many km per litre does a vitz do", intent: "fuel_economy", models: V, lang: "en" },
  { q: "whats the fuel consumption of aqua 2015", intent: "fuel_economy", models: AQ, gen: "P10" },
  { q: "how much does a premio 2016 cost in sri lanka", intent: "price", models: PR, gen: "T260" },
  { q: "tell me the engine capacity of allion 2010", intent: "engine", models: AL, gen: "T260" },
  { q: "how powerful is the c-hr", intent: "power", models: ["toyota-c-hr"] },
  { q: "is the fielder automatic or manual", intent: "transmission", models: FI },
  { q: "does prado have 4 wheel drive", intent: "drive", models: PD },
  { q: "what size tyres does a 2018 aqua use", intent: "tyres", models: AQ, gen: "P10" },
  { q: "how long is the hiace kdh", intent: "dimensions", models: HI, gen: "H200" },
  { q: "how heavy is the land cruiser prado 2015", intent: "weight", models: PD, gen: "J150" },
  { q: "how many people can sit in a voxy", intent: "seats", models: ["toyota-voxy"] },
  { q: "luggage space in fielder", intent: "boot", models: FI },
  { q: "what colours does the vitz 2015 come in", intent: "colours", models: V, gen: "XP130" },
  { q: "which grades are available for axio 2014", intent: "grades", models: AX, gen: "E160" },
  { q: "premio or allion which is better", intent: "compare", models: [...PR, ...AL] },
  { q: "do you have any aqua for sale", intent: "stock", models: AQ },
  { q: "when was NZE141-6012345 made", intent: "chassis_year" },
  { q: "what time do you close today", intent: "faq_hours", lang: "en" },
  { q: "how do I get to your yard", intent: null, ask: "faq_location" },
  { q: "can I call you", intent: "faq_phone" },
  { q: "i would like to test drive a car", intent: "faq_test_drive" },
  { q: "will you buy my old car", intent: "faq_sell" },
  { q: "good morning", intent: "greeting" },
  { q: "thank you so much", intent: "thanks" },
  { q: "list your vehicles", intent: "inventory" },
  { q: "any new unregistered cars", intent: "brand_new" },
  // --- Spelling mistakes ---
  { q: "vitz fual economy", intent: "fuel_economy", models: V },
  { q: "premio enjine cc", intent: "engine", models: PR },
  { q: "axio tyre sise", intent: "tyres", models: AX },
  { q: "allion trasmission", intent: "transmission", models: AL },
  { q: "fielder colers", intent: "colours", models: FI },
  { q: "prius prise", intent: "price", models: PS },
  { q: "opning hours", intent: "faq_hours" },
  { q: "whare is your shoowroom", intent: "faq_location" },
  { q: "fone number", intent: "faq_phone" },
  { q: "sel my car", intent: "faq_sell" },
  { q: "helo", intent: "greeting" },
  { q: "thnx", intent: "thanks" },
  { q: "hybird cars under 60 lakhs", intent: "inventory", fuel: "hybrid" },
  { q: "vehicels you have", intent: "inventory" },
  { q: "aqau fuel", intent: "fuel_economy", models: AQ },
  { q: "corola axio prise", intent: "price", models: AX },
  { q: "feilder seats", intent: "seats", models: FI },
  { q: "prious mileage", intent: "fuel_economy", models: PS },
  { q: "hiase boot space", intent: "boot", models: HI },
  { q: "land cruser prado weight", intent: "weight", models: PD },
  { q: "premiyo 2017 price", intent: "price", models: PR, gen: "T260" },
  { q: "alyon tyre size", intent: "tyres", models: AL },
  { q: "nissan lief price", intent: "price", models: ["nissan-leaf"] },
  { q: "vitzz price", intent: "price", models: V },
  { q: "akua price", intent: "price", models: AQ },
  { q: "praddo 4wd", intent: "drive", models: PD },
  // --- Year picks the generation, codes and local names ---
  { q: "vitz 2008 engine", intent: "engine", models: V, gen: "XP90" },
  { q: "aqua 2022 price", intent: "price", models: AQ, gen: "K10" },
  { q: "KDH 201 seats", intent: "seats", models: HI, gen: "H200" },
  { q: "fb15 price", intent: "price", models: ["nissan-sunny"], gen: "B15" },
  { q: "ksp 130 colours", intent: "colours", models: V, gen: "XP130" },
  { q: "harrier 2015 power", intent: "power", models: ["toyota-harrier"], gen: "XU60" },
  { q: "serena 2018 seats", intent: "seats", models: ["nissan-serena"], gen: "C27" },
  // --- Singlish ---
  { q: "aiya vitz eke mileage eka kochchrada", intent: "fuel_economy", models: V, lang: "si" },
  { q: "machan premio ekak gana kiyada", intent: "price", models: PR, lang: "si" },
  { q: "axio eke tyre size eka mokakda", intent: "tyres", models: AX, lang: "si" },
  { q: "allion eke engine eka kiyada cc", intent: "engine", models: AL, lang: "si" },
  { q: "fielder eke seats kiyak thiyenawada", intent: "seats", models: FI, lang: "si" },
  { q: "prado eka 4x4 da", intent: "drive", models: PD, lang: "si" },
  { q: "aqua eke colors monada", intent: "colours", models: AQ, lang: "si" },
  { q: "vitz auto da manual da", intent: "transmission", models: V, lang: "si" },
  { q: "oyala open karanne kiyatada", intent: "faq_hours", lang: "si" },
  { q: "showroom eka thiyenne koheda bn", intent: "faq_location", lang: "si" },
  { q: "call karanna number eka denna", intent: "faq_phone", lang: "si" },
  { q: "test drive ekak ganna puluwanda", intent: "faq_test_drive", lang: "si" },
  { q: "mage car eka wikunanna ona", intent: "faq_sell", lang: "si" },
  { q: "ayubowan", intent: "greeting", lang: "si" },
  { q: "sthuthi aiya", intent: "thanks", lang: "si" },
  { q: "aluth wahana thiyenawada", intent: "brand_new", lang: "si" },
  { q: "oyala gawa thiyena car monawada", intent: "inventory", lang: "si" },
  { q: "axio da premio da hoda", intent: "compare", models: [...AX, ...PR], lang: "si" },
  { q: "vitz stock eke thiyenawada", intent: "stock", models: V, lang: "si" },
  { q: "hiace eke boot eka kochchara loku da", intent: "boot", models: HI, lang: "si" },
  { q: "premio 2015 eke grade monawada", intent: "grades", models: PR, gen: "T260", lang: "si" },
  { q: "machan aqua ekak ganna kalin fuel eka kiyada balanna ona", intent: "fuel_economy", models: AQ, lang: "si" },
  // --- Sinhala ---
  { q: "විට්ස් එකේ තෙල් කීයද යන්නේ", intent: "fuel_economy", models: V, lang: "si" },
  { q: "ඇක්වා 2015 මිල", intent: "price", models: AQ, gen: "P10", lang: "si" },
  { q: "ප්‍රියස් එකේ එන්ජින් එක", intent: "engine", models: PS, lang: "si" },
  { q: "ඇලියන් ටයර් සයිස්", intent: "tyres", models: AL, lang: "si" },
  { q: "ෆීල්ඩර් එකේ සීට් කීයද", intent: "seats", models: FI, lang: "si" },
  { q: "ප්‍රාඩෝ 4WD ද", intent: "drive", models: PD, lang: "si" },
  { q: "ඔබේ දුරකථන අංකය", intent: "faq_phone", lang: "si" },
  { q: "ඔයාලගේ ෂෝරූම් එක කොහෙද", intent: "faq_location", lang: "si" },
  { q: "ආයුබෝවන්", intent: "greeting", lang: "si" },
  { q: "ස්තූතියි", intent: "thanks", lang: "si" },
  { q: "මගේ වාහනය විකුණන්න ඕනේ", intent: "faq_sell", lang: "si" },
  { q: "ටෙස්ට් ඩ්‍රයිව් එකක් ගන්න පුළුවන්ද", intent: "faq_test_drive", lang: "si" },
  { q: "ඇක්වා ද ප්‍රියස් ද හොඳ", intent: "compare", models: [...AQ, ...PS], lang: "si" },
  { q: "විට්ස් ස්ටොක් එකේ තියෙනවද", intent: "stock", models: V, lang: "si" },
  { q: "ඇක්සියෝ වල වර්ණ මොනවද", intent: "colours", models: AX, lang: "si" },
  { q: "ඇක්වා කීයද", intent: "price", models: AQ, lang: "si" },
  // --- Tamil ---
  { q: "வித்ஸ் மைலேஜ்", intent: "fuel_economy", models: V, lang: "ta" },
  { q: "அக்வா விலை எவ்வளவு", intent: "price", models: AQ, lang: "ta" },
  { q: "பிரியஸ் எஞ்சின் சிசி", intent: "engine", models: PS, lang: "ta" },
  { q: "அலியன் டயர் அளவு", intent: "tyres", models: AL, lang: "ta" },
  { q: "பிரீமியோ இருக்கைகள் எத்தனை", intent: "seats", models: PR, lang: "ta" },
  { q: "உங்கள் தொலைபேசி எண்", intent: "faq_phone", lang: "ta" },
  { q: "நீங்கள் எத்தனை மணிக்கு திறப்பீர்கள்", intent: "faq_hours", lang: "ta" },
  { q: "வணக்கம்", intent: "greeting", lang: "ta" },
  { q: "நன்றி", intent: "thanks", lang: "ta" },
  { q: "என் காரை விற்க வேண்டும்", intent: "faq_sell", lang: "ta" },
  { q: "டெஸ்ட் டிரைவ் செய்யலாமா", intent: "faq_test_drive", lang: "ta" },
  { q: "vitz evvalavu vilai", intent: "price", models: V, lang: "ta" },
  // --- Follow-up questions (remember the last vehicle) ---
  { q: "what about the engine", intent: "engine", models: V, gen: "XP130", context: vitz130 },
  { q: "eke price eka?", intent: "price", models: V, gen: "XP130", context: vitz130 },
  { q: "how many seats", intent: "seats", models: V, gen: "XP130", context: vitz130 },
  { q: "is it automatic", intent: "transmission", models: V, gen: "XP130", context: vitz130 },
  { q: "premio eke?", intent: "fuel_economy", models: PR, context: vitz130 },
  { q: "එකේ මිල කීයද", intent: "price", models: AL, gen: "T240", context: allion240 },
  { q: "tyre size?", intent: "tyres", models: AL, gen: "T240", context: allion240 },
  { q: "colours?", intent: "colours", models: AL, gen: "T240", context: allion240 },
  { q: "அதன் விலை", intent: "price", models: AL, gen: "T240", lang: "ta", context: allion240 },
  { q: "eke enjin eka", intent: "engine", models: AL, gen: "T240", context: allion240 },
  // --- General questions after a vehicle question (forget the vehicle) ---
  { q: "what time do you open", intent: "faq_hours", context: allion240, forget: true },
  { q: "where are you located", intent: "faq_location", context: allion240, forget: true },
  { q: "oyalage phone number eka", intent: "faq_phone", context: allion240, forget: true },
  { q: "I want to sell my vehicle", intent: "faq_sell", context: allion240, forget: true },
  { q: "thanks", intent: "thanks", context: allion240, forget: true },
  { q: "hybrid cars thiyenawada", intent: "inventory", context: allion240, forget: true, fuel: "hybrid" },
  { q: "brand new cars thiyenawada", intent: "brand_new", context: allion240, forget: true },
  { q: "hello", intent: "greeting", context: vitz130, forget: true },
  { q: "test drive ekak book karanna puluwanda", intent: "faq_test_drive", context: vitz130, forget: true },
  { q: "opning hours?", intent: "faq_hours", context: vitz130, forget: true },
  { q: "oyala kohenda", intent: "faq_location", context: vitz130, forget: true },
  { q: "what else do you have", intent: "inventory", context: vitz130, forget: true },
  // --- Harder: casual English, more mistakes ---
  { q: "wat tym u guys open", intent: "faq_hours" },
  { q: "ur adress pls", intent: "faq_location" },
  { q: "contact no", intent: "faq_phone" },
  { q: "can i drive it before buying", intent: "faq_test_drive" },
  { q: "i wanna sell my van", intent: "faq_sell" },
  { q: "hi there", intent: "greeting" },
  { q: "cheers mate", intent: "thanks" },
  { q: "wat cars u got", intent: "inventory" },
  { q: "aqua fule efficiency", intent: "fuel_economy", models: AQ },
  { q: "premio horse power", intent: "power", models: PR },
  { q: "axio gear box", intent: "transmission", models: AX },
  { q: "allion wheel size", intent: "tyres", models: AL },
  { q: "fielder hight", intent: "dimensions", models: FI },
  { q: "vitz kerb weight", intent: "weight", models: V },
  { q: "voxy seating capacity", intent: "seats", models: ["toyota-voxy"] },
  { q: "fielder trunk size", intent: "boot", models: FI },
  { q: "aqua paint colors", intent: "colours", models: AQ },
  { q: "axio chasis code", intent: "model_code", models: AX },
  { q: "premio vs allion vs axio", intent: "compare", models: [...PR, ...AL, ...AX] },
  { q: "pirius price", intent: "price", models: PS },
  { q: "aksio price", intent: "price", models: AX },
  { q: "allien seats", intent: "seats", models: AL },
  { q: "permio price", intent: "price", models: PR },
  // --- Harder: other Sinhala / Tamil spellings ---
  { q: "ඇක්වා තෙල් කොච්චර යනවද", intent: "fuel_economy", models: AQ, lang: "si" },
  { q: "ප්‍රියස් කීයද", intent: "price", models: PS, lang: "si" },
  { q: "ප්‍රියුස් මිල", intent: "price", models: PS, lang: "si" },
  { q: "ඇක්ෂියෝ මිල", intent: "price", models: AX, lang: "si" },
  { q: "ෆිල්ඩර් සීට් කීයද", intent: "seats", models: FI, lang: "si" },
  { q: "විට්ස් එකේ ගියර් එක", intent: "transmission", models: V, lang: "si" },
  { q: "ஆக்சியோ எஞ்சின்", intent: "engine", models: AX, lang: "ta" },
  { q: "ஆக்வா மைலேஜ்", intent: "fuel_economy", models: AQ, lang: "ta" },
  { q: "விட்ஸ் நிறங்கள்", intent: "colours", models: V, lang: "ta" },
];

let passed = 0;
const failures: string[] = [];

for (const c of ACCURACY_CASES) {
  test(c.q, () => {
    try {
      const p = parseQuestion(c.q, catalog, { siteLocale: "en", context: c.context, classifier });
      assert.equal(p.intent, c.intent, "intent");
      if (c.models) assert.deepEqual(p.targets.map((t) => t.model.slug), c.models, "models");
      if (c.gen) assert.equal(p.targets[0]?.generation?.code, c.gen, "generation");
      if (c.lang) assert.equal(p.lang, c.lang, "language");
      if (c.forget) {
        assert.equal(p.usedContext, false, "must forget the last model");
        assert.deepEqual(p.targets.map((t) => t.model.slug), [], "no model");
      }
      if (c.fuel) assert.equal(p.inventory?.fuel, c.fuel, "fuel filter");
      if (c.ask) assert.ok(p.intentOptions.includes(c.ask as never), `should ask back with ${c.ask}, got [${p.intentOptions}]`);
      passed++;
    } catch (e) {
      failures.push(`${c.q} → ${(e as Error).message.split("\n")[0].slice(0, 120)}`);
      throw e;
    }
  });
}

after(() => {
  const pct = ((passed / ACCURACY_CASES.length) * 100).toFixed(1);
  console.log(`\nAssistant accuracy pass rate: ${passed}/${ACCURACY_CASES.length} (${pct}%)`);
  if (failures.length) console.log(`Failed:\n  ${failures.slice(0, 60).join("\n  ")}`);
});
