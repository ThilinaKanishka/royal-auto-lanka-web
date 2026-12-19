/**
 * Vehicle Assistant "what vehicles do you have" tests: the question (Singlish,
 * Sinhala, Tamil, English) is read for filters, and our stock is filtered:
 * available only, newest arrivals first, by brand, body type, fuel, budget and
 * year. Body types come from the spec files.
 * Run: npm run test:assistant
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { catalogFromFiles } from "./catalog-from-files";
import { filterInventory, readInventoryQuery, vehicleBodyType, type StockVehicle } from "../../lib/assistant/inventory";
import { parseQuestion } from "../../lib/assistant/parser";

const catalog = catalogFromFiles();

let n = 0;
const v = (brand: string, model: string, year: number, lakhs: number, fuel: StockVehicle["fuel"], extra: Partial<StockVehicle> = {}): StockVehicle => ({
  slug: `${brand}-${model}-${year}-${++n}`.toLowerCase().replace(/\s+/g, "-"),
  brand,
  model,
  manufactureYear: year,
  price: lakhs * 100_000,
  fuel,
  sold: false,
  addedDate: `2026-12-${String(n).padStart(2, "0")}`, // later in the list = newer arrival
  ...extra,
});

const STOCK: StockVehicle[] = [
  v("Toyota", "Axio", 2016, 72, "hybrid"), // sedan
  v("Toyota", "Vitz", 2018, 58, "petrol"), // hatchback
  v("Toyota", "Land Cruiser Prado", 2015, 290, "diesel"), // suv
  v("Toyota", "Hiace", 2014, 95, "diesel"), // van
  v("Nissan", "Leaf", 2019, 85, "electric"), // hatchback
  v("Toyota", "Aqua", 2017, 49, "hybrid"), // hatchback
  v("Honda", "Vezel", 2018, 88, "hybrid"), // not in the spec files: body unknown
  v("Toyota", "Premio", 2019, 120, "petrol", { sold: true }), // sold
  v("Toyota", "C-HR", 2018, 110, "hybrid"), // suv
  v("Toyota", "Corolla Fielder", 2017, 66, "hybrid"), // wagon
];

type Case = { q: string; expect: string[]; total?: number };
const name = (x: StockVehicle) => `${x.brand} ${x.model}`;

const CASES: Case[] = [
  // newest arrivals first, sold ones never shown
  { q: "what vehicles do you have", expect: ["Toyota Corolla Fielder", "Toyota C-HR", "Honda Vezel", "Toyota Aqua", "Nissan Leaf", "Toyota Hiace"], total: 9 },
  { q: "machan monwda brand new oyala gawa gann thiyna wahna", expect: ["Toyota Corolla Fielder", "Toyota C-HR", "Honda Vezel", "Toyota Aqua", "Nissan Leaf", "Toyota Hiace"], total: 9 },
  { q: "monawada thiyena wahana", expect: [], total: 9 },
  { q: "உங்களிடம் என்ன வாகனங்கள் உள்ளன", expect: [], total: 9 },
  // brand
  { q: "Nissan wahana thiyenawada", expect: ["Nissan Leaf"] },
  { q: "honda cars do you have", expect: ["Honda Vezel"] },
  // body type
  { q: "suv thiyenawada", expect: ["Toyota C-HR", "Toyota Land Cruiser Prado"] },
  { q: "vans available", expect: ["Toyota Hiace"] },
  { q: "ජීප් තියෙනවද", expect: ["Toyota C-HR", "Toyota Land Cruiser Prado"] },
  // a car: sedans, hatchbacks, wagons, and vehicles whose body we don't know
  { q: "available cars", expect: ["Toyota Corolla Fielder", "Honda Vezel", "Toyota Aqua", "Nissan Leaf", "Toyota Vitz", "Toyota Axio"] },
  // fuel
  { q: "hybrid wahana thiyenawada", expect: ["Toyota Corolla Fielder", "Toyota C-HR", "Honda Vezel", "Toyota Aqua", "Toyota Axio"] },
  { q: "ஹைப்ரிட் வாகனங்கள் இருக்கா", expect: ["Toyota Corolla Fielder", "Toyota C-HR", "Honda Vezel", "Toyota Aqua", "Toyota Axio"] },
  { q: "electric cars", expect: ["Nissan Leaf"] },
  // budget
  { q: "hybrid cars under 50 lakhs", expect: ["Toyota Aqua"] },
  { q: "lakh 80 wage wahana thiyenawada", expect: ["Honda Vezel", "Nissan Leaf", "Toyota Axio"] }, // 68–92 lakhs
  { q: "ලක්ෂ 60ට අඩු වාහන", expect: ["Toyota Aqua", "Toyota Vitz"] },
  { q: "60 லட்சத்துக்குள் கார்கள் உள்ளனவா", expect: ["Toyota Aqua", "Toyota Vitz"] },
  { q: "vehicles over 1 crore", expect: ["Toyota C-HR", "Toyota Land Cruiser Prado"] },
  // year
  { q: "2018 cars thiyenawada", expect: ["Honda Vezel", "Toyota Vitz"] },
  { q: "vehicles after 2018", expect: ["Toyota C-HR", "Honda Vezel", "Nissan Leaf", "Toyota Vitz"] },
  // several filters
  { q: "toyota hybrid suv under 1.2 crore", expect: ["Toyota C-HR"] },
  // nothing matches
  { q: "diesel cars under 20 lakhs", expect: [], total: 0 },
];

let passed = 0;
const failures: string[] = [];

for (const c of CASES) {
  test(`stock: ${c.q}`, () => {
    try {
      const p = parseQuestion(c.q, catalog);
      assert.ok(p.intent === "inventory" || p.intent === "brand_new", `intent ${p.intent}`);
      const list = filterInventory(STOCK, p.inventory!, catalog);
      if (c.total !== undefined) assert.equal(list.length, c.total, "how many match");
      if (c.expect.length || c.total === 0) assert.deepEqual(list.slice(0, 6).map(name), c.expect, "vehicles (newest first)");
      passed++;
    } catch (e) {
      failures.push(`${c.q} → ${(e as Error).message.split("\n")[0]}`);
      throw e;
    }
  });
}

test("stock: body types from the spec files", () => {
  try {
    assert.equal(vehicleBodyType({ brand: "Toyota", model: "Axio", manufactureYear: 2016 }, catalog), "sedan");
    assert.equal(vehicleBodyType({ brand: "Toyota", model: "Corolla Axio", manufactureYear: 2016 }, catalog), "sedan");
    assert.equal(vehicleBodyType({ brand: "Toyota", model: "Land Cruiser Prado", manufactureYear: 2015 }, catalog), "suv");
    assert.equal(vehicleBodyType({ brand: "Toyota", model: "Hiace", manufactureYear: 2014 }, catalog), "van");
    assert.equal(vehicleBodyType({ brand: "Honda", model: "Vezel", manufactureYear: 2018 }, catalog), null);
    passed++;
  } catch (e) {
    failures.push(`body types → ${(e as Error).message.split("\n")[0]}`);
    throw e;
  }
});

test("stock: a plain number is not a budget", () => {
  try {
    const q = readInventoryQuery("7 seater vans 2wd 1.5l");
    assert.equal(q.minPrice, null);
    assert.equal(q.maxPrice, null);
    passed++;
  } catch (e) {
    failures.push(`plain numbers → ${(e as Error).message.split("\n")[0]}`);
    throw e;
  }
});

after(() => {
  const total = CASES.length + 2;
  console.log(`\nAssistant stock pass rate: ${passed}/${total} (${((passed / total) * 100).toFixed(1)}%)`);
  for (const f of failures) console.log(`  FAIL ${f}`);
});
