// Client-safe types, constants and helpers for vehicle specs
// (Brand → Model → Generation → Grade).
import type { Localized } from "@/lib/i18n-content";

export const DATA_STATUSES = ["needs_review", "published"] as const;
export type DataStatus = (typeof DATA_STATUSES)[number];

export const BODY_TYPES = ["sedan", "hatchback", "wagon", "suv", "minivan", "van", "pickup", "coupe", "convertible"] as const;
export type BodyType = (typeof BODY_TYPES)[number];

export const SPEC_FUELS = ["petrol", "diesel", "hybrid", "plugin_hybrid", "electric"] as const;
export type SpecFuel = (typeof SPEC_FUELS)[number];

export const SPEC_TRANSMISSIONS = ["manual", "automatic", "cvt", "dct", "amt"] as const;
export type SpecTransmission = (typeof SPEC_TRANSMISSIONS)[number];

export const DRIVE_TYPES = ["2wd", "4wd"] as const;
export type DriveType = (typeof DRIVE_TYPES)[number];

/** Japanese fuel economy tests, oldest first. WLTC is closest to real driving. */
export const ECONOMY_MODES = ["10-15", "JC08", "WLTC"] as const;
export type EconomyMode = (typeof ECONOMY_MODES)[number];

export const IMAGE_CATEGORIES = ["exterior_front", "exterior_side", "exterior_rear", "interior", "dashboard", "seats", "boot"] as const;
export type ImageCategory = (typeof IMAGE_CATEGORIES)[number];
export const EXTERIOR_CATEGORIES: readonly ImageCategory[] = ["exterior_front", "exterior_side", "exterior_rear"];
export const imageGroup = (c: ImageCategory): "exterior" | "interior" => (EXTERIOR_CATEGORIES.includes(c) ? "exterior" : "interior");

export const SPEC_FEATURE_SECTIONS = ["safety", "comfort", "exterior", "technology"] as const;
export type SpecFeatureSection = (typeof SPEC_FEATURE_SECTIONS)[number];

// English names, used in the admin panel and the import docs
export const BODY_LABEL: Record<BodyType, string> = {
  sedan: "Sedan",
  hatchback: "Hatchback",
  wagon: "Station wagon",
  suv: "SUV",
  minivan: "Minivan / MPV",
  van: "Van",
  pickup: "Pickup / cab",
  coupe: "Coupe",
  convertible: "Convertible",
};
export const FUEL_LABEL: Record<SpecFuel, string> = { petrol: "Petrol", diesel: "Diesel", hybrid: "Hybrid", plugin_hybrid: "Plug-in hybrid", electric: "Electric" };
export const TRANSMISSION_LABEL: Record<SpecTransmission, string> = { manual: "Manual", automatic: "Automatic", cvt: "CVT", dct: "Dual-clutch", amt: "Automated manual" };
export const DRIVE_LABEL: Record<DriveType, string> = { "2wd": "2WD", "4wd": "4WD" };
export const CATEGORY_LABEL: Record<ImageCategory, string> = {
  exterior_front: "Exterior front",
  exterior_side: "Exterior side",
  exterior_rear: "Exterior rear",
  interior: "Interior",
  dashboard: "Dashboard",
  seats: "Seats",
  boot: "Boot",
};
export const SECTION_LABEL: Record<SpecFeatureSection, string> = {
  safety: "Safety",
  comfort: "Comfort and interior",
  exterior: "Exterior",
  technology: "Technology",
};
export const STATUS_LABEL: Record<DataStatus, string> = { needs_review: "Needs review", published: "Published" };

// ---------------------------------------------------------------------------
// Variant fields: a grade (every trim the maker sold, packages included) has
// one variant, or two when it was sold as 2WD and 4WD. Variants carry the
// specs. One list drives the admin form, validation and the import.
// ---------------------------------------------------------------------------

export type GradeFieldKey =
  | "engine_code"
  | "engine_cc"
  | "fuel_type"
  | "transmission"
  | "drive_type"
  | "power_kw"
  | "torque_nm"
  | "fuel_economy_kmpl"
  | "fuel_economy_mode"
  | "length_mm"
  | "width_mm"
  | "height_mm"
  | "wheelbase_mm"
  | "weight_kg"
  | "seats"
  | "boot_l";

export type GradeField = {
  key: GradeFieldKey;
  label: string;
  short: string;
  type: "text" | "int" | "decimal" | "select";
  options?: readonly string[];
  optionLabels?: Record<string, string>;
  min?: number;
  max?: number;
  width: number; // grid column width in px
};

export const GRADE_FIELDS: GradeField[] = [
  { key: "engine_code", label: "Engine code", short: "Engine code", type: "text", max: 40, width: 110 },
  { key: "engine_cc", label: "Engine capacity (cc)", short: "cc", type: "int", min: 0, max: 10000, width: 80 },
  { key: "fuel_type", label: "Fuel", short: "Fuel", type: "select", options: SPEC_FUELS, optionLabels: FUEL_LABEL, width: 120 },
  { key: "transmission", label: "Transmission", short: "Gearbox", type: "select", options: SPEC_TRANSMISSIONS, optionLabels: TRANSMISSION_LABEL, width: 120 },
  { key: "drive_type", label: "Drive", short: "Drive", type: "select", options: DRIVE_TYPES, optionLabels: DRIVE_LABEL, width: 80 },
  { key: "power_kw", label: "Power (kW)", short: "kW", type: "decimal", min: 0.1, max: 9999, width: 75 },
  { key: "torque_nm", label: "Torque (Nm)", short: "Nm", type: "decimal", min: 0.1, max: 9999, width: 75 },
  { key: "fuel_economy_kmpl", label: "Fuel economy (km/l)", short: "km/l", type: "decimal", min: 0.1, max: 999, width: 75 },
  { key: "fuel_economy_mode", label: "Economy test", short: "Test", type: "select", options: ECONOMY_MODES, width: 90 },
  { key: "length_mm", label: "Length (mm)", short: "Length", type: "int", min: 1000, max: 20000, width: 80 },
  { key: "width_mm", label: "Width (mm)", short: "Width", type: "int", min: 500, max: 5000, width: 75 },
  { key: "height_mm", label: "Height (mm)", short: "Height", type: "int", min: 500, max: 5000, width: 75 },
  { key: "wheelbase_mm", label: "Wheelbase (mm)", short: "Wheelbase", type: "int", min: 500, max: 10000, width: 85 },
  { key: "weight_kg", label: "Weight (kg)", short: "kg", type: "int", min: 100, max: 50000, width: 75 },
  { key: "seats", label: "Seats", short: "Seats", type: "int", min: 1, max: 60, width: 65 },
  { key: "boot_l", label: "Boot space (litres)", short: "Boot (l)", type: "int", min: 0, max: 5000, width: 75 },
];

export type GradeSpecRow = { [K in GradeFieldKey]: string | number | null };
export const VARIANT_FIELDS = GRADE_FIELDS;

// ---------------------------------------------------------------------------
// Public data shapes
// ---------------------------------------------------------------------------

export type SpecImage = { id: string; url: string; category: ImageCategory; credit: string | null; license: string | null };

export type GradeSpecs = {
  engineCode: string | null;
  engineCc: number | null;
  fuelType: SpecFuel | null;
  transmission: SpecTransmission | null;
  driveType: DriveType | null;
  powerKw: number | null;
  torqueNm: number | null;
  economyKmpl: number | null;
  economyMode: EconomyMode | null;
  lengthMm: number | null;
  widthMm: number | null;
  heightMm: number | null;
  wheelbaseMm: number | null;
  weightKg: number | null;
  seats: number | null;
  bootL: number | null;
};

export type SpecVariant = { id: string; name: string; specs: GradeSpecs };
export type SpecGrade = { id: string; slug: string; name: string; description: Localized; images: SpecImage[]; variants: SpecVariant[] };
export type SpecFeature = { id: string; key: string; section: SpecFeatureSection; label: Localized };
export type SpecCell = { kind: "yes" | "no" | "text"; text: Localized };

export type GenerationInfo = {
  id: string;
  code: string;
  slug: string;
  chassisCodes: string[];
  localName: string | null;
  start: number | null;
  end: number | null;
  bodyType: BodyType | null;
  /** Sri Lankan price range in rupees */
  priceMinLkr: number | null;
  priceMaxLkr: number | null;
  /** "2026-12-06", when the price range was last checked */
  priceUpdatedOn: string | null;
  pros: Localized[];
  cons: Localized[];
};

export type GenerationDetail = {
  brand: { name: string; slug: string };
  model: { name: string; slug: string };
  generation: GenerationInfo;
  images: SpecImage[];
  grades: SpecGrade[];
  features: SpecFeature[];
  /** key: `${featureId}:${gradeId}` */
  values: Record<string, SpecCell>;
};

export type CatalogGeneration = GenerationInfo & { gradeCount: number; cover: string | null; updatedAt: string };
export type CatalogModel = { name: string; slug: string; tagline: Localized; cover: string | null; generations: CatalogGeneration[] };
export type CatalogBrand = { name: string; slug: string; models: CatalogModel[] };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** "Sunny B15 (FB15)" style label: the code, plus the Sri Lankan name if different. */
export function generationLabel(g: Pick<GenerationInfo, "code" | "localName">) {
  return g.localName && g.localName.toUpperCase() !== g.code.toUpperCase() ? `${g.code} (${g.localName})` : g.code;
}

/** "1998–2004", "2019–" (still made), or "" */
export function yearRange(start: number | null, end: number | null, present = "") {
  if (!start && !end) return "";
  if (start && !end) return `${start}–${present}`;
  if (!start) return `–${end}`;
  return start === end ? String(start) : `${start}–${end}`;
}

/** Metric horsepower (PS) from kW, as Japanese catalogues show it. */
export const psFromKw = (kw: number) => Math.round(kw * 1.35962);

/** The first photo of a kind: the grade's own, else the generation's. */
export function mainImage(kind: "exterior" | "interior", own: SpecImage[], fallback: SpecImage[] = []): SpecImage | null {
  const pick = (list: SpecImage[]) => list.find((i) => imageGroup(i.category) === kind) ?? null;
  return pick(own) ?? pick(fallback);
}

/** Feature keys: lower case words joined by _ (e.g. "side_airbags"). */
export function featureKey(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
}

/**
 * "1.5 Hybrid CVT 2WD": a variant's default name from its specs (English, as
 * engine options are written in Japanese catalogues too).
 */
export function autoVariantName(s: Partial<Pick<GradeSpecs, "engineCc" | "fuelType" | "transmission" | "driveType">>) {
  const short: Record<SpecTransmission, string> = { manual: "MT", automatic: "AT", cvt: "CVT", dct: "DCT", amt: "AMT" };
  return (
    [
      s.engineCc ? (s.engineCc / 1000).toFixed(1) : null,
      s.fuelType && s.fuelType !== "petrol" ? FUEL_LABEL[s.fuelType] : null,
      s.transmission ? short[s.transmission] : null,
      s.driveType ? DRIVE_LABEL[s.driveType] : null,
    ]
      .filter(Boolean)
      .join(" ") || "Standard"
  );
}

/** The part of a generation's slug after its model's: "toyota-vitz-xp90" → "xp90". */
export function generationPath(modelSlug: string, generationSlug: string) {
  return generationSlug.startsWith(`${modelSlug}-`) ? generationSlug.slice(modelSlug.length + 1) : generationSlug;
}

/**
 * One spec row for one grade: the value of each variant. When every variant
 * has the same value it is shown once.
 */
export function variantValues(grade: SpecGrade, value: (s: GradeSpecs) => string | null): { label: string | null; value: string | null }[] {
  const all = grade.variants.map((v) => ({ label: v.name, value: value(v.specs) }));
  if (all.length === 0) return [{ label: null, value: null }];
  const distinct = new Set(all.map((x) => x.value));
  if (distinct.size === 1) return [{ label: null, value: all[0].value }];
  return all.filter((x, i) => all.findIndex((y) => y.label === x.label) === i);
}

/**
 * A grade's 2WD and 4WD versions, when it has both. Grades are every trim the
 * maker sold; only the 2WD / 4WD versions of one grade are variants, and the
 * grade comparison shows a 2WD / 4WD switch for them.
 */
export function driveVariants(grade: Pick<SpecGrade, "variants">): Record<DriveType, SpecVariant> | null {
  const two = grade.variants.find((v) => v.specs.driveType === "2wd");
  const four = grade.variants.find((v) => v.specs.driveType === "4wd");
  return two && four ? { "2wd": two, "4wd": four } : null;
}

/** The drive types a grade comes in, 2WD first: ["2wd"], ["4wd"] or ["2wd", "4wd"]. */
export const gradeDrives = (grade: Pick<SpecGrade, "variants">): DriveType[] =>
  DRIVE_TYPES.filter((d) => grade.variants.some((v) => v.specs.driveType === d));

/** The single number of a row for "best" marking, or null when the variants differ. */
export function singleNumber(grade: SpecGrade, number: (s: GradeSpecs) => number | null): number | null {
  const nums = new Set(grade.variants.map((v) => number(v.specs)));
  return nums.size === 1 ? [...nums][0] : null;
}

/** Grade value key used in links: "nissan-sunny-b15.1-5-ex-saloon" */
export const gradeKey = (generationSlug: string, gradeSlug: string) => `${generationSlug}.${gradeSlug}`;
export function parseGradeKey(key: string): { generation: string; grade: string } | null {
  const m = key.match(/^([a-z0-9-]+)\.([a-z0-9-]+)$/);
  return m ? { generation: m[1], grade: m[2] } : null;
}

// ---------------------------------------------------------------------------
// Spec rows shown on the website (Grade + Vehicle Comparisons)
// ---------------------------------------------------------------------------

type T = (key: string, values?: Record<string, string | number>) => string;
export type SpecRowDef = {
  key: string;
  section: "engine" | "dimensions";
  label: string;
  /** null = not entered, shown as "–" */
  value: (s: GradeSpecs) => string | null;
  /** for "best" marking in Vehicle Comparisons */
  number?: (s: GradeSpecs) => number | null;
  best?: "max" | "min";
};

const fmt = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(n);

/** `t` is next-intl's translator for the "tools.specs" namespace. */
export function specRows(t: T): SpecRowDef[] {
  return [
    { key: "engineCode", section: "engine", label: t("rows.engineCode"), value: (s) => s.engineCode },
    { key: "engineCc", section: "engine", label: t("rows.engineCc"), value: (s) => (s.engineCc ? t("values.cc", { value: fmt(s.engineCc) }) : null) },
    { key: "fuelType", section: "engine", label: t("rows.fuelType"), value: (s) => (s.fuelType ? t(`fuel.${s.fuelType}`) : null) },
    { key: "transmission", section: "engine", label: t("rows.transmission"), value: (s) => (s.transmission ? t(`transmission.${s.transmission}`) : null) },
    { key: "driveType", section: "engine", label: t("rows.driveType"), value: (s) => (s.driveType ? DRIVE_LABEL[s.driveType] : null) },
    {
      key: "power",
      section: "engine",
      label: t("rows.power"),
      value: (s) => (s.powerKw ? t("values.power", { kw: fmt(s.powerKw), ps: psFromKw(s.powerKw) }) : null),
      number: (s) => s.powerKw,
      best: "max",
    },
    { key: "torque", section: "engine", label: t("rows.torque"), value: (s) => (s.torqueNm ? t("values.nm", { value: fmt(s.torqueNm) }) : null), number: (s) => s.torqueNm, best: "max" },
    {
      key: "economy",
      section: "engine",
      label: t("rows.economy"),
      value: (s) => (s.economyKmpl ? t("values.economy", { value: fmt(s.economyKmpl), mode: s.economyMode ?? "" }) : null),
      number: (s) => s.economyKmpl,
      best: "max",
    },
    {
      key: "dimensions",
      section: "dimensions",
      label: t("rows.dimensions"),
      value: (s) => (s.lengthMm && s.widthMm && s.heightMm ? t("values.dims", { l: fmt(s.lengthMm), w: fmt(s.widthMm), h: fmt(s.heightMm) }) : null),
    },
    { key: "wheelbase", section: "dimensions", label: t("rows.wheelbase"), value: (s) => (s.wheelbaseMm ? t("values.mm", { value: fmt(s.wheelbaseMm) }) : null) },
    { key: "weight", section: "dimensions", label: t("rows.weight"), value: (s) => (s.weightKg ? t("values.kg", { value: fmt(s.weightKg) }) : null) },
    { key: "seats", section: "dimensions", label: t("rows.seats"), value: (s) => (s.seats ? String(s.seats) : null), number: (s) => s.seats, best: "max" },
    { key: "boot", section: "dimensions", label: t("rows.boot"), value: (s) => (s.bootL ? t("values.litres", { value: fmt(s.bootL) }) : null), number: (s) => s.bootL, best: "max" },
  ];
}

/** The price range as one number for "best" marking: the lowest price asked. */
export const priceFrom = (g: Pick<GenerationInfo, "priceMinLkr" | "priceMaxLkr">) => g.priceMinLkr ?? g.priceMaxLkr;

/**
 * "Rs. 4,500,000 – 5,200,000", or one price when only one is known, or null.
 * `t` is the "tools.specs" translator.
 */
export function priceRangeText(g: Pick<GenerationInfo, "priceMinLkr" | "priceMaxLkr">, t: T) {
  const lkr = (n: number) => new Intl.NumberFormat("en-US").format(n);
  const { priceMinLkr: lo, priceMaxLkr: hi } = g;
  if (lo && hi && lo !== hi) return t("values.priceRange", { min: lkr(lo), max: lkr(hi) });
  const one = lo ?? hi;
  return one ? t("values.price", { amount: lkr(one) }) : null;
}

// ---------------------------------------------------------------------------
// Brand → Model → Generation picker data (small, sent to the browser)
// ---------------------------------------------------------------------------

export type PickerBrand = { name: string; slug: string; models: { name: string; slug: string; generations: { slug: string; label: string }[] }[] };

/** "B15 (FB15) · 1998–2004" labels for the picker. */
export function pickerBrands(catalog: CatalogBrand[], present: string): PickerBrand[] {
  return catalog.map((b) => ({
    name: b.name,
    slug: b.slug,
    models: b.models.map((m) => ({
      name: m.name,
      slug: m.slug,
      generations: m.generations.map((g) => ({ slug: g.slug, label: [generationLabel(g), yearRange(g.start, g.end, present)].filter(Boolean).join(" · ") })),
    })),
  }));
}
