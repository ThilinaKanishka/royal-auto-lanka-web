import "server-only";
/**
 * Vehicle Assistant: turns a parsed question into answer cards, using only our
 * own data. Never invents a value: an empty field becomes "we don't have that
 * detail yet".
 */
import { siteConfig, whatsappLink } from "@/config/site";
import { tr, type Localized } from "@/lib/i18n-content";
import { generationPath, yearRange, type GenerationDetail, type GradeSpecs, type SpecGrade } from "@/lib/specs";
import { getGenerationDetail } from "@/lib/data/specs";
import { getGenerationExtras, type AssistantFaq, type GenerationExtras } from "@/lib/data/assistant";
import { createPublicClient } from "@/lib/supabase/public";
import { getAllVehicles, rowToVehicle, type VehicleRow } from "@/lib/data/vehicles";
import { formatNumber } from "@/lib/vehicles";
import { formatDate } from "@/lib/format";
import { lookupChassis } from "@/app/actions/tools";
import { EXAMPLE_QUESTIONS, type CatGeneration, type CatGrade, type Catalog, type Parsed, type Target } from "./parser";
import { askedBrand, filterInventory, readInventoryQuery, type InventoryQuery } from "./inventory";
import { FAQ_INTENTS, type Intent } from "./synonyms";
import type { Actions, AssistantReply, Card, ChatContext, Lang, ResultType, TickState } from "./types";

export type Translate = (key: string, values?: Record<string, string | number>) => string;

type Ctx = { p: Parsed; t: Translate; lang: Lang; site: Lang; faqs: AssistantFaq[]; catalog: Catalog | null };

const MAX_ROWS = 14;
/** vehicles shown for "what vehicles do you have" */
const MAX_STOCK = 6;

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

const path = (site: Lang, to: string) => `/${site}${to}`;
const modelHref = (site: Lang, d: { model: { slug: string }; generation: { slug: string } }) =>
  path(site, `/tools/grade-comparison/${d.model.slug}/${generationPath(d.model.slug, d.generation.slug)}`);
const compareHref = (site: Lang, keys: string[]) =>
  path(site, `/tools/vehicle-comparison${keys.length ? `?grades=${keys.map(encodeURIComponent).join(",")}` : ""}`);
const stockHref = (site: Lang, q?: string) => path(site, `/inventory${q ? `?q=${encodeURIComponent(q)}` : ""}`);

/** "XP130 (KSP130)" → the name people know: the Sri Lankan name, else the code. */
const genName = (g: Pick<CatGeneration, "code" | "localName">) => (g.localName && /^[A-Za-z0-9-]+$/.test(g.localName) ? g.localName : g.code);
const targetName = (tg: Target, gen?: CatGeneration | null) => `${tg.model.brand} ${tg.model.name}${gen ? ` ${genName(gen)}` : ""}`;

// ---------------------------------------------------------------------------
// Values
// ---------------------------------------------------------------------------

const num = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(n);

type VariantData = { name: string; specs: GradeSpecs; extra?: GenerationExtras["variants"][string] };

function fieldValue(intent: Intent, v: VariantData, t: Translate): string | null {
  const s = v.specs;
  switch (intent) {
    case "fuel_economy":
      return s.economyKmpl ? `${num(s.economyKmpl)} km/l${s.economyMode ? ` (${s.economyMode})` : ""}` : null;
    case "engine": {
      const parts = [s.engineCc ? `${formatNumber(s.engineCc)} cc` : "", s.fuelType ? t(`fuel.${s.fuelType}`) : "", s.engineCode ? `(${s.engineCode})` : ""];
      return parts.some(Boolean) && (s.engineCc || s.engineCode) ? parts.filter(Boolean).join(" ") : null;
    }
    case "power": {
      const p = s.powerKw ? `${num(s.powerKw)} kW (${Math.round(s.powerKw * 1.35962)} PS)` : "";
      const tq = s.torqueNm ? `${num(s.torqueNm)} Nm` : "";
      return p || tq ? [p, tq].filter(Boolean).join(" · ") : null;
    }
    case "transmission":
      return s.transmission ? t(`gearbox.${s.transmission}`) : null;
    case "drive":
      return s.driveType ? s.driveType.toUpperCase() : null;
    case "tyres": {
      const e = v.extra;
      if (!e?.tyreFront && !e?.wheelIn) return null;
      const tyre = e.tyreFront ? (e.tyreRear && e.tyreRear !== e.tyreFront ? `${e.tyreFront} / ${e.tyreRear}` : e.tyreFront) : "";
      const wheel = e.wheelIn ? (e.wheelRearIn && e.wheelRearIn !== e.wheelIn ? `${e.wheelIn}" / ${e.wheelRearIn}"` : `${e.wheelIn}"`) : "";
      return [tyre, wheel && t("wheelValue", { size: wheel })].filter(Boolean).join(" · ");
    }
    case "dimensions":
      if (!s.lengthMm && !s.widthMm && !s.heightMm) return null;
      return `${[s.lengthMm, s.widthMm, s.heightMm].map((x) => (x ? formatNumber(x) : "—")).join(" × ")} mm${s.wheelbaseMm ? ` · ${t("wheelbaseValue", { mm: formatNumber(s.wheelbaseMm) })}` : ""}`;
    case "weight":
      return s.weightKg ? `${formatNumber(s.weightKg)} kg` : null;
    case "seats":
      return s.seats ? t("seatsValue", { count: s.seats }) : null;
    case "boot":
      return s.bootL ? t("bootValue", { litres: s.bootL }) : null;
    case "model_code":
      return v.extra?.modelCodes.length ? v.extra.modelCodes.join(", ") : null;
    default:
      return null;
  }
}

/** One grade's value: a single value, or "2WD: … · 4WD: …" when the variants differ. */
function gradeValue(intent: Intent, g: SpecGrade, extras: GenerationExtras, t: Translate): string | null {
  const vals = g.variants.map((v) => ({ v, val: fieldValue(intent, { name: v.name, specs: v.specs, extra: extras.variants[v.id] }, t) }));
  const filled = vals.filter((x) => x.val);
  if (!filled.length) return null;
  const distinct = [...new Set(filled.map((x) => x.val))];
  if (distinct.length === 1 && filled.length === vals.length) return distinct[0];
  return vals.map((x) => `${x.v.specs.driveType?.toUpperCase() ?? x.v.name}: ${x.val ?? "—"}`).join(" · ");
}

// ---------------------------------------------------------------------------
// Grade selection
// ---------------------------------------------------------------------------

function shownGrades(tg: Target, d: GenerationDetail): SpecGrade[] {
  const pickSlugs = (list: CatGrade[]) => new Set(list.map((g) => g.slug));
  if (tg.grades.length) return d.grades.filter((g) => pickSlugs(tg.grades).has(g.slug));
  if (tg.gradeFilter.length) return d.grades.filter((g) => pickSlugs(tg.gradeFilter).has(g.slug));
  return d.grades;
}

const gradeKeys = (d: GenerationDetail, grades: SpecGrade[]) => grades.slice(0, 3).map((g) => `${d.generation.slug}.${g.slug}`);

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

function missing(c: Ctx, what: string, name: string): Card {
  return { type: "text", tone: "missing", text: c.t("missing", { what, name }) };
}

function valueCard(c: Ctx, intent: Intent, tg: Target, d: GenerationDetail, extras: GenerationExtras): { card: Card; ok: boolean } {
  const grades = shownGrades(tg, d);
  const name = targetName(tg, tg.generation);
  const label = c.t(`field.${intent}`);
  const rows = grades.map((g) => ({ label: g.name, value: gradeValue(intent, g, extras, c.t) }));
  const filled = rows.filter((r) => r.value);
  if (!filled.length) return { card: missing(c, label.toLowerCase(), grades.length === 1 ? `${name} ${grades[0].name}` : name), ok: false };
  const distinct = [...new Set(filled.map((r) => r.value))];
  if (distinct.length === 1) {
    const title = grades.length === 1 ? `${name} ${grades[0].name}` : name;
    const note = filled.length < rows.length ? c.t("someMissing", { count: rows.length - filled.length }) : grades.length > 1 ? c.t("allGradesSame", { count: grades.length }) : undefined;
    return { card: { type: "value", title: `${title} · ${label}`, value: distinct[0]!, note }, ok: true };
  }
  const shown = rows.slice(0, MAX_ROWS).map((r) => ({ label: r.label, value: r.value ?? c.t("notYet") }));
  const more = rows.length - shown.length;
  return {
    card: { type: "value", title: `${name} · ${label}`, rows: shown, note: more > 0 ? c.t("moreGrades", { count: more }) : undefined },
    ok: true,
  };
}

function cellState(d: GenerationDetail, featureId: string, gradeId: string, lang: Lang): { state: TickState; text?: string } {
  const cell = d.values[`${featureId}:${gradeId}`];
  if (!cell) return { state: "none" };
  if (cell.kind === "text") return { state: "text", text: tr(cell.text, lang) };
  return { state: cell.kind };
}

function featureCard(c: Ctx, tg: Target, d: GenerationDetail): { card: Card; ok: boolean } {
  const feats = d.features.filter((f) => c.p.features.includes(f.key));
  const name = targetName(tg, tg.generation);
  const askedLabel = (() => {
    const own = c.p.features.map((k) => d.features.find((f) => f.key === k)).find(Boolean);
    return own ? tr(own.label, c.lang) : c.p.features[0].replace(/_/g, " ");
  })();
  if (!feats.length) return { card: missing(c, askedLabel, name), ok: false };
  const grades = shownGrades(tg, d);
  const featLabel = feats.length === 1 ? tr(feats[0].label, c.lang) : askedLabel;

  // One grade: one row per feature
  if (grades.length === 1) {
    const g = grades[0];
    const rows = feats.map((f) => ({ label: tr(f.label, c.lang), ...cellState(d, f.id, g.id, c.lang) }));
    if (rows.every((r) => r.state === "none")) return { card: missing(c, featLabel, `${name} ${g.name}`), ok: false };
    if (rows.length === 1) {
      const r = rows[0];
      const value = r.state === "yes" ? c.t("yes") : r.state === "no" ? c.t("no") : r.state === "text" ? r.text! : c.t("notYet");
      return { card: { type: "value", title: `${name} ${g.name} · ${featLabel}`, value }, ok: true };
    }
    return { card: { type: "ticks", title: `${name} ${g.name} · ${featLabel}`, rows }, ok: true };
  }

  // Several grades: which grades have it
  const rows = grades.map((g) => {
    const states = feats.map((f) => ({ f, ...cellState(d, f.id, g.id, c.lang) }));
    if (feats.length === 1) return { label: g.name, state: states[0].state, text: states[0].text };
    const yes = states.filter((s) => s.state === "yes").map((s) => tr(s.f.label, c.lang));
    const known = states.some((s) => s.state !== "none");
    return { label: g.name, state: (yes.length ? "yes" : known ? "no" : "none") as TickState, text: yes.length ? yes.join(", ") : undefined };
  });
  if (rows.every((r) => r.state === "none")) return { card: missing(c, featLabel, name), ok: false };
  const yesCount = rows.filter((r) => r.state === "yes").length;
  const shown = rows.slice(0, MAX_ROWS);
  const more = rows.length - shown.length;
  return {
    card: {
      type: "ticks",
      title: c.t("whichGrades", { name, feature: featLabel }),
      rows: shown,
      note: [c.t("gradesWith", { count: yesCount, total: rows.length }), more > 0 ? c.t("moreGrades", { count: more }) : ""].filter(Boolean).join(" · "),
    },
    ok: true,
  };
}

function coloursCard(c: Ctx, tg: Target, d: GenerationDetail, extras: GenerationExtras): { card: Card; ok: boolean } {
  const grades = shownGrades(tg, d);
  const name = targetName(tg, tg.generation);
  const seen = new Map<string, { name: string; code?: string; option?: boolean }>();
  for (const g of grades) for (const col of extras.colours[g.id] ?? []) if (!seen.has(col.name)) seen.set(col.name, col);
  if (!seen.size) return { card: missing(c, c.t("field.colours").toLowerCase(), name), ok: false };
  const title = grades.length === 1 ? `${name} ${grades[0].name}` : name;
  const list = [...seen.values()];
  return {
    card: {
      type: "colours",
      title: `${title} · ${c.t("field.colours")}`,
      colours: list.slice(0, 40),
      note: grades.length > 1 ? c.t("coloursAllGrades") : list.some((x) => x.option) ? c.t("coloursOption") : undefined,
    },
    ok: true,
  };
}

function priceText(c: Ctx, g: GenerationDetail["generation"]) {
  if (!g.priceMinLkr && !g.priceMaxLkr) return null;
  const lkr = (n: number) => `Rs. ${formatNumber(n)}`;
  return g.priceMinLkr && g.priceMaxLkr && g.priceMinLkr !== g.priceMaxLkr
    ? `${lkr(g.priceMinLkr)} – ${lkr(g.priceMaxLkr)}`
    : lkr((g.priceMinLkr ?? g.priceMaxLkr)!);
}

function priceCard(c: Ctx, tg: Target, d: GenerationDetail): { card: Card; ok: boolean } {
  const name = targetName(tg, tg.generation);
  const value = priceText(c, d.generation);
  if (!value) return { card: missing(c, c.t("field.price").toLowerCase(), name), ok: false };
  const date = d.generation.priceUpdatedOn ? formatDate(d.generation.priceUpdatedOn, c.lang, "medium") : null;
  return { card: { type: "value", title: `${name} · ${c.t("field.price")}`, value, note: date ? c.t("priceNote", { date }) : c.t("priceNoteNoDate") }, ok: true };
}

/** Range of a number across grades ("1,496–1,798 cc"). */
function range(d: GenerationDetail, pick: (s: GradeSpecs) => number | null, fmt: (n: number) => string) {
  const vals = d.grades.flatMap((g) => g.variants.map((v) => pick(v.specs))).filter((x): x is number => typeof x === "number" && x > 0);
  if (!vals.length) return null;
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  return lo === hi ? fmt(lo) : `${fmt(lo).replace(/\s.*$/, "")}–${fmt(hi)}`;
}

function distinctList(d: GenerationDetail, pick: (s: GradeSpecs) => string | null) {
  const set = new Set(d.grades.flatMap((g) => g.variants.map((v) => pick(v.specs))).filter((x): x is string => Boolean(x)));
  return set.size ? [...set].join(", ") : null;
}

function summaryRows(c: Ctx, d: GenerationDetail, grade?: SpecGrade) {
  const one = grade ? { ...d, grades: [grade] } : d;
  return [
    { label: c.t("field.years"), value: yearRange(d.generation.start, d.generation.end, c.t("present")) || null },
    { label: c.t("field.engine"), value: range(one, (s) => s.engineCc, (n) => `${formatNumber(n)} cc`) },
    { label: c.t("field.fuel"), value: distinctList(one, (s) => (s.fuelType ? c.t(`fuel.${s.fuelType}`) : null)) },
    { label: c.t("field.fuel_economy"), value: range(one, (s) => s.economyKmpl, (n) => `${num(n)} km/l`) },
    { label: c.t("field.power"), value: range(one, (s) => s.powerKw, (n) => `${num(n)} kW`) },
    { label: c.t("field.transmission"), value: distinctList(one, (s) => (s.transmission ? c.t(`gearbox.${s.transmission}`) : null)) },
    { label: c.t("field.seats"), value: range(one, (s) => s.seats, (n) => String(n)) },
    { label: c.t("field.length"), value: range(one, (s) => s.lengthMm, (n) => `${formatNumber(n)} mm`) },
    { label: c.t("field.price"), value: priceText(c, d.generation) },
  ];
}

function overviewCard(c: Ctx, tg: Target, d: GenerationDetail): Card {
  const grade = tg.grades.length === 1 ? shownGrades(tg, d)[0] : undefined;
  const rows = summaryRows(c, d, grade)
    .filter((r) => r.value)
    .map((r) => ({ label: r.label, value: r.value! }));
  if (!grade) rows.push({ label: c.t("field.grades"), value: String(d.grades.length) });
  return { type: "value", title: `${targetName(tg, tg.generation)}${grade ? ` ${grade.name}` : ""}`, rows };
}

function gradesCard(c: Ctx, tg: Target, d: GenerationDetail): Card {
  const rows = d.grades.slice(0, 30).map((g) => ({ label: g.name, state: "none" as TickState, text: gradeValue("engine", g, { variants: {}, colours: {} }, c.t) ?? undefined }));
  const more = d.grades.length - rows.length;
  return {
    type: "ticks",
    title: c.t("gradesTitle", { name: targetName(tg, tg.generation), count: d.grades.length }),
    rows,
    note: more > 0 ? c.t("moreGrades", { count: more }) : undefined,
  };
}

// ---------------------------------------------------------------------------
// Compare
// ---------------------------------------------------------------------------

async function compareCard(c: Ctx, targets: Target[]): Promise<{ card: Card; keys: string[] } | null> {
  type Col = { title: string; d: GenerationDetail; grade?: SpecGrade };
  const cols: Col[] = [];
  for (const tg of targets.slice(0, 3)) {
    const gen = tg.generation ?? tg.options[0] ?? tg.model.generations[0];
    const d = gen ? await getGenerationDetail(gen.slug) : null;
    if (!d) continue;
    const resolved = { ...tg, generation: gen };
    const grades = shownGrades(resolved, d);
    if (tg.grades.length >= 2 && targets.length === 1) {
      for (const g of grades.slice(0, 3)) cols.push({ title: `${targetName(resolved, gen)} ${g.name}`, d, grade: g });
    } else {
      const g = tg.grades.length ? grades[0] : undefined;
      cols.push({ title: `${targetName(resolved, gen)}${g ? ` ${g.name}` : ""}`, d, grade: g });
    }
  }
  if (cols.length < 2) return null;
  const perCol = cols.map((col) => summaryRows(c, col.d, col.grade));
  const rows = perCol[0]
    .map((r, i) => ({ label: r.label, values: perCol.map((pc) => pc[i].value ?? "—") }))
    .filter((r) => r.values.some((v) => v !== "—"));
  // Features asked about ("compare airbags")
  for (const key of c.p.features.slice(0, 4)) {
    const values = cols.map((col) => {
      const f = col.d.features.find((x) => x.key === key);
      if (!f) return "—";
      const gs = col.grade ? [col.grade] : col.d.grades;
      const states = gs.map((g) => cellState(col.d, f.id, g.id, c.lang).state);
      if (states.every((s) => s === "yes")) return c.t("yes");
      if (states.some((s) => s === "yes")) return c.t("someGrades");
      if (states.every((s) => s === "none")) return "—";
      return c.t("no");
    });
    const label = cols.map((col) => col.d.features.find((x) => x.key === key)).find(Boolean);
    if (label) rows.push({ label: tr(label.label, c.lang), values });
  }
  const keys = cols.map((col) => `${col.d.generation.slug}.${(col.grade ?? col.d.grades[0]).slug}`);
  return {
    card: { type: "compare", title: c.t("compareTitle"), columns: cols.map((x) => x.title), rows, link: compareHref(c.site, keys), linkLabel: c.t("compareLink") },
    keys,
  };
}

// ---------------------------------------------------------------------------
// Stock
// ---------------------------------------------------------------------------

async function stockCards(c: Ctx): Promise<{ cards: Card[]; found: boolean; query: string }> {
  const tg = c.p.targets[0];
  const query = tg ? `${tg.model.brand} ${tg.model.name}` : (c.p.brand ?? c.p.modelChoices[0]?.name ?? "");
  if (!query) {
    const all = await getAllVehicles();
    return finishStock(c, all.filter((v) => !v.sold).slice(0, 4), "", true);
  }
  // "Corolla Axio" may be listed as "Axio": try the full name, then its last word
  const names = tg ? [...new Set([tg.model.name, tg.model.name.split(/\s+/).pop()!])] : [query];
  const matches = (brand: string, model: string) => {
    const hay = `${brand} ${model}`.toLowerCase();
    return names.some((n) => hay.includes(n.toLowerCase()));
  };
  const yearFrom = c.p.year ? c.p.year - 1 : null;
  const yearTo = c.p.year ? c.p.year + 1 : null;
  for (const name of names) {
    const { data, error } = await createPublicClient().rpc("assistant_find_stock", { q: name, year_from: yearFrom, year_to: yearTo, max_rows: 4 });
    if (error) {
      // The database function is not there yet: search the cached list instead
      const all = await getAllVehicles();
      const list = all.filter((v) => !v.sold && matches(v.brand, v.model) && (!c.p.year || Math.abs(v.manufactureYear - c.p.year) <= 1));
      return finishStock(c, list.slice(0, 4), query);
    }
    const rows = ((data ?? []) as VehicleRow[]).filter((r) => matches(r.brand, r.model));
    if (rows.length) return finishStock(c, rows.map(rowToVehicle), query);
  }
  return finishStock(c, [], query);
}

type StockItem = ReturnType<typeof rowToVehicle>;

const stockCard = (c: Ctx, title: string, list: StockItem[]): Card => ({
  type: "stock",
  title,
  vehicles: list.map((v) => ({
    href: path(c.site, `/inventory/${v.slug}`),
    title: `${v.manufactureYear} ${v.brand} ${v.model}`,
    price: `Rs. ${formatNumber(v.price)}`,
    image: v.images[0] ?? null,
    mileage: `${formatNumber(v.mileageKm)} km`,
  })),
});

/** "Toyota · Hybrid · SUV · under Rs. 5,000,000 · 2018 or newer" */
function describeFilters(c: Ctx, q: InventoryQuery, brand: string | null): string {
  const rs = (n: number) => `Rs. ${formatNumber(n)}`;
  const parts: string[] = [];
  if (brand) parts.push(brand);
  if (q.fuel) parts.push(c.t(`fuel.${q.fuel}`));
  if (q.body) parts.push(c.t(`body.${q.body}`));
  if (q.minPrice && q.maxPrice) parts.push(c.t("filterBetween", { min: rs(q.minPrice), max: rs(q.maxPrice) }));
  else if (q.maxPrice) parts.push(c.t("filterUnder", { price: rs(q.maxPrice) }));
  else if (q.minPrice) parts.push(c.t("filterOver", { price: rs(q.minPrice) }));
  if (q.yearFrom && q.yearTo) parts.push(q.yearFrom === q.yearTo ? String(q.yearFrom) : `${q.yearFrom}–${q.yearTo}`);
  else if (q.yearFrom) parts.push(c.t("filterYearFrom", { year: q.yearFrom }));
  else if (q.yearTo) parts.push(c.t("filterYearTo", { year: q.yearTo }));
  return parts.join(" · ");
}

/**
 * "What vehicles do you have?": our available vehicles that match the filters
 * in the question, newest arrivals first, with "See all vehicles". For "brand
 * new" questions it first says we sell only quality used vehicles and offers
 * "Find me a vehicle".
 */
async function inventoryCards(c: Ctx, brandNew: boolean): Promise<{ cards: Card[]; found: boolean; seeAll: string }> {
  const q = c.p.inventory ?? readInventoryQuery(c.p.text, c.p.brand);
  const stock = (await getAllVehicles()).filter((v) => !v.sold); // newest arrivals first
  const brand = askedBrand(q, stock);
  const list = filterInventory(stock, q, c.catalog);
  const filters = describeFilters(c, q, brand);
  const seeAll = stockHref(c.site, brand ?? undefined);
  const params = new URLSearchParams();
  if (brand) params.set("brand", brand);
  const findMe = { label: c.t("findMe"), href: path(c.site, `/find-a-vehicle${params.size ? `?${params}` : ""}`) };
  const seeAllLink = { label: c.t("seeAll"), href: seeAll };
  const cards: Card[] = [];
  if (brandNew) cards.push({ type: "text", text: c.t("brandNew") });
  if (list.length) {
    const title = filters
      ? c.t("inventoryMatching", { filters, count: list.length })
      : c.t("inventoryAll", { count: list.length });
    cards.push(stockCard(c, title, list.slice(0, MAX_STOCK)));
    cards.push({ type: "links", links: brandNew ? [findMe, seeAllLink] : [seeAllLink] });
    return { cards, found: true, seeAll };
  }
  if (!stock.length) {
    cards.push({ type: "text", tone: "info", text: c.t("inventoryEmpty") });
    cards.push({ type: "links", links: [findMe] });
    return { cards, found: false, seeAll };
  }
  // Nothing matches the filters: say so, and show what we do have
  cards.push({ type: "text", tone: "info", text: c.t("inventoryNone", { filters }) });
  cards.push(stockCard(c, c.t("inventoryAll", { count: stock.length }), stock.slice(0, MAX_STOCK)));
  cards.push({ type: "links", links: [findMe, seeAllLink] });
  return { cards, found: false, seeAll: stockHref(c.site) };
}

function finishStock(c: Ctx, list: StockItem[], query: string, latest = false) {
  if (!list.length) {
    const tg = c.p.targets[0];
    const params = new URLSearchParams();
    if (tg) {
      params.set("brand", tg.model.brand);
      params.set("model", tg.model.name);
    } else if (c.p.brand) params.set("brand", c.p.brand);
    return {
      found: false,
      query,
      cards: [
        { type: "text", tone: "info", text: c.t("noStock", { name: query || c.t("thatVehicle") }) } as Card,
        { type: "links", links: [{ label: c.t("findMe"), href: path(c.site, `/find-a-vehicle${params.size ? `?${params}` : ""}`) }] } as Card,
      ],
    };
  }
  return {
    found: true,
    query,
    cards: [stockCard(c, latest ? c.t("latestArrivals") : c.t("inStock", { name: query }), list)],
  };
}

// ---------------------------------------------------------------------------
// FAQ
// ---------------------------------------------------------------------------

function faqCards(c: Ctx, intent: Intent | "faq"): Card[] {
  const t = c.t;
  switch (intent) {
    case "faq_hours":
      return [
        {
          type: "value",
          title: t("hoursTitle"),
          rows: siteConfig.openingHours.map((h) => ({ label: tr(h.days as Localized, c.lang), value: tr(h.hours as Localized, c.lang) })),
        },
      ];
    case "faq_location":
      return [
        { type: "text", text: `${t("locationTitle")} ${tr(siteConfig.address as Localized, c.lang)}` },
        { type: "links", links: [{ label: t("openMap"), href: siteConfig.mapLink, external: true }] },
      ];
    case "faq_phone":
      return [
        { type: "text", text: t("phoneText", { phone: siteConfig.phoneDisplay }) },
        { type: "links", links: [{ label: t("callNow"), href: `tel:${siteConfig.phoneLink}`, external: true }] },
      ];
    case "faq_test_drive":
      return [{ type: "text", text: t("testDriveText") }, { type: "links", links: [{ label: t("bookTestDrive"), href: path(c.site, "/test-drive") }] }];
    case "faq_sell":
      return [{ type: "text", text: t("sellText") }, { type: "links", links: [{ label: t("sellLink"), href: path(c.site, "/sell-your-vehicle") }] }];
    case "faq": {
      const f = c.faqs.find((x) => x.id === c.p.faqId);
      return f ? [{ type: "text", text: tr(f.answer, c.lang) }] : [];
    }
    default:
      return [];
  }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

export async function buildReply(p: Parsed, site: Lang, t: Translate, faqs: AssistantFaq[], catalog: Catalog | null = null): Promise<AssistantReply> {
  const c: Ctx = { p, t, lang: p.lang, site, faqs, catalog };
  const cards: Card[] = [];
  let result: ResultType = "answer";
  let context: ChatContext | null = null;
  const actions: Actions = {
    compare: path(site, "/tools/grade-comparison"),
    stock: stockHref(site),
    whatsapp: whatsappLink(t("whatsappMessage", { question: p.text })),
  };
  const examples = (): Card => ({ type: "examples", title: t("examplesTitle"), questions: EXAMPLE_QUESTIONS[p.lang] });
  const done = (): AssistantReply => ({ lang: p.lang, cards, actions, context, result });

  const tg = p.targets[0];
  if (tg) {
    actions.stock = stockHref(site, `${tg.model.brand} ${tg.model.name}`);
    const g = tg.generation ?? tg.options[0];
    if (g) {
      actions.model = modelHref(site, { model: tg.model, generation: g });
      actions.compare = actions.model;
    }
  }

  // Small talk
  if (p.intent === "greeting" || p.intent === "thanks") {
    cards.push({ type: "text", text: t(p.intent === "greeting" ? "greeting" : "thanks") });
    if (p.intent === "greeting") cards.push(examples());
    result = "small_talk";
    return done();
  }

  // Not sure what was asked: offer the likely question types ("Did you mean the price or the fuel economy?")
  if (!p.intent && p.intentOptions.length) {
    cards.push({
      type: "options",
      title: t("whichIntent"),
      options: p.intentOptions.map((i) => ({
        label: t(`intentName.${i}`),
        text: p.text,
        pick: { intent: i, ...(tg ? { modelSlug: tg.model.slug, generationId: tg.generation?.id } : {}) },
      })),
    });
    result = "clarify";
    if (tg) context = { modelSlug: tg.model.slug, generationId: tg.generation?.id };
    return done();
  }

  // Chassis number → Chassis Check
  if (p.intent === "chassis_year" && p.chassis) {
    const r = await lookupChassis(p.chassis.input);
    const tool = { type: "links", links: [{ label: t("chassisTool"), href: path(site, "/tools/manufacture-year") }] } as Card;
    if (r.status === "match") {
      const month = r.month ? new Intl.DateTimeFormat(p.lang === "en" ? "en-GB" : p.lang === "si" ? "si-LK" : "ta-LK", { month: "long" }).format(new Date(2000, r.month - 1, 1)) : null;
      cards.push({
        type: "value",
        title: `${r.code}-${r.serial}`,
        rows: [
          { label: t("field.made"), value: month ? `${month} ${r.year}` : String(r.year) },
          { label: t("field.model"), value: r.model },
          ...(r.grade ? [{ label: t("field.grade"), value: r.grade }] : []),
        ],
      });
      result = "chassis";
    } else {
      cards.push({ type: "text", tone: "missing", text: r.status === "nomatch" ? t(r.codeKnown ? "chassisNoSerial" : "chassisNoCode", { code: r.code }) : t("chassisInvalid") });
      result = "missing";
    }
    cards.push(tool);
    return done();
  }

  // FAQ
  if (p.intent && (FAQ_INTENTS.includes(p.intent as Intent) || p.intent === "faq")) {
    const list = faqCards(c, p.intent as Intent | "faq");
    if (list.length) {
      cards.push(...list);
      result = "faq";
      if (tg?.generation) context = { modelSlug: tg.model.slug, generationId: tg.generation.id };
      return done();
    }
  }

  // "What vehicles do you have?" / "brand new" (the last model is forgotten: context stays null)
  if (p.intent === "inventory" || p.intent === "brand_new") {
    const s = await inventoryCards(c, p.intent === "brand_new");
    cards.push(...s.cards);
    actions.stock = s.seeAll;
    result = s.found ? "stock" : "nostock";
    return done();
  }

  // "Did you mean …?" between models
  if (p.modelChoices.length && !p.targets.length) {
    cards.push({
      type: "options",
      title: t("didYouMean"),
      options: p.modelChoices.map((m) => ({ label: `${m.brand} ${m.name}`, text: p.text, pick: { modelSlug: m.slug } })),
    });
    result = "clarify";
    return done();
  }

  // Stock
  if (p.intent === "stock") {
    const s = await stockCards(c);
    cards.push(...s.cards);
    result = s.found ? "stock" : "nostock";
    if (tg) context = { modelSlug: tg.model.slug, generationId: tg.generation?.id, intent: "stock" };
    return done();
  }

  // Compare
  if (p.intent === "compare" && (p.targets.length >= 2 || (tg && tg.grades.length >= 2))) {
    const cmp = await compareCard(c, p.targets);
    if (cmp) {
      cards.push(cmp.card);
      actions.compare = compareHref(site, cmp.keys);
      result = "compare";
      if (tg?.generation) context = { modelSlug: tg.model.slug, generationId: tg.generation.id, intent: "overview" };
      return done();
    }
  }

  // Everything below needs a model
  if (!tg) {
    if (p.intent) {
      cards.push({ type: "text", text: t("needModel") });
      cards.push(examples());
      result = "nomatch";
    } else {
      cards.push({ type: "text", text: t("nomatch") });
      cards.push(examples());
      result = "nomatch";
    }
    return done();
  }

  // Which generation?
  if (!tg.generation) {
    if (tg.yearMismatch && p.year) cards.push({ type: "text", tone: "info", text: t("yearMismatch", { name: targetName(tg), year: p.year }) });
    cards.push({
      type: "options",
      title: t("whichGeneration", { name: targetName(tg) }),
      options: tg.options.map((g) => ({
        label: `${tg.model.name} ${genName(g)}${g.start ? ` (${yearRange(g.start, g.end, t("present"))})` : ""}`,
        text: p.text,
        pick: { modelSlug: tg.model.slug, generationId: g.id },
      })),
    });
    result = "clarify";
    context = { modelSlug: tg.model.slug, intent: p.intent && p.intent !== "faq" ? p.intent : undefined, features: p.features.length ? p.features : undefined };
    return done();
  }

  const d = await getGenerationDetail(tg.generation.slug);
  if (!d) {
    cards.push({ type: "text", text: t("nomatch") });
    result = "error";
    return done();
  }
  const intent = (p.intent && p.intent !== "faq" ? p.intent : "overview") as Intent;
  const grades = shownGrades(tg, d);
  actions.compare = compareHref(site, gradeKeys(d, grades.length > 1 ? grades : d.grades));
  context = {
    modelSlug: tg.model.slug,
    generationId: tg.generation.id,
    gradeSlugs: tg.grades.length ? tg.grades.map((g) => g.slug) : undefined,
    intent,
    features: p.features.length ? p.features : undefined,
  };

  let out: { card: Card; ok: boolean };
  switch (intent) {
    case "feature":
      out = featureCard(c, tg, d);
      break;
    case "colours":
      out = coloursCard(c, tg, d, await getGenerationExtras(tg.generation.id));
      break;
    case "price":
      out = priceCard(c, tg, d);
      break;
    case "grades":
      out = { card: gradesCard(c, tg, d), ok: true };
      break;
    case "overview":
    case "compare":
      out = { card: overviewCard(c, tg, d), ok: true };
      break;
    default: {
      const needsExtras = intent === "tyres" || intent === "model_code";
      const extras = needsExtras ? await getGenerationExtras(tg.generation.id) : { variants: {}, colours: {} };
      out = valueCard(c, intent, tg, d, extras);
    }
  }
  if (p.usedContext) cards.push({ type: "text", tone: "info", text: t("aboutModel", { name: targetName(tg, tg.generation) }) });
  cards.push(out.card);
  result = out.ok ? "answer" : "missing";
  return done();
}
