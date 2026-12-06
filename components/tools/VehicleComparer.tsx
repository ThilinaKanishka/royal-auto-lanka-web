"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { logToolSearch } from "@/app/actions/tools";
import { loadGeneration } from "@/app/actions/specs";
import { useCompareList } from "@/lib/local-list";
import { tr, type Localized } from "@/lib/i18n-content";
import { formatDate } from "@/lib/format";
import {
  generationLabel,
  gradeKey,
  mainImage,
  parseGradeKey,
  priceFrom,
  priceRangeText,
  specRows,
  SPEC_FEATURE_SECTIONS,
  yearRange,
  generationPath,
  singleNumber,
  variantValues,
  type GenerationDetail,
  type GradeSpecs,
  type PickerBrand,
  type SpecGrade,
} from "@/lib/specs";
import { Check, Cross, LinkIcon } from "@/components/ui/icons";

export type CompareVehicle = {
  slug: string;
  name: string;
  image: string | null;
  price: number;
  year: number;
  registration: number | null;
  mileage: number;
  engineCc: number | null;
  fuel: string;
  transmission: string;
  owners: number;
  colour: string;
  sold: boolean;
};

type Mode = "models" | "vehicles";
type Best = "min" | "max";
type Cell = ReactNode | null;
type Row = { key: string; label: string; best?: Best; values?: (number | null)[]; cells: Cell[]; section?: string };
type Chosen = { key: string; detail: GenerationDetail; grade: SpecGrade; name: string };

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);
const MAX = 3;
const DASH = <span className="text-mist">–</span>;

export default function VehicleComparer({ brands, vehicles }: { brands: PickerBrand[]; vehicles: CompareVehicle[] }) {
  const t = useTranslations("tools.compare");
  const ts = useTranslations("tools.specs");
  const tv = useTranslations("vehicle");
  const locale = useLocale() as AppLocale;
  const compare = useCompareList();
  const [mode, setMode] = useState<Mode>("models");
  const [picked, setPicked] = useState<Record<Mode, string[]>>({ models: [], vehicles: [] });
  const [details, setDetails] = useState<Record<string, GenerationDetail | null | "loading">>({});
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);

  const fetchGeneration = (slug: string) => {
    if (!slug || details[slug] !== undefined) return;
    setDetails((d) => ({ ...d, [slug]: "loading" }));
    loadGeneration(slug).then((data) => setDetails((d) => ({ ...d, [slug]: data })));
  };

  // Read ?grades=a,b or ?vehicles=x,y once after hydration (or the inventory "Compare" list)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const list = (key: string) =>
      (params.get(key) ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, MAX);
    const g = list("grades").filter((k) => parseGradeKey(k));
    const v = list("vehicles").filter((s) => vehicles.some((p) => p.slug === s));
    const fromList = compare.list.filter((s) => vehicles.some((p) => p.slug === s));
    /* eslint-disable react-hooks/set-state-in-effect -- initial state comes from the URL, read after hydration */
    setPicked({ models: g, vehicles: v.length ? v : fromList });
    if (v.length || (!g.length && fromList.length)) setMode("vehicles");
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    for (const slug of new Set(g.map((k) => parseGradeKey(k)!.generation))) fetchGeneration(slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once
  }, []);

  const current = picked[mode];

  // Keep the address bar shareable
  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    for (const k of ["grades", "models", "vehicles"]) url.searchParams.delete(k);
    const rest = url.searchParams.toString();
    const param = mode === "models" ? "grades" : "vehicles";
    const pick = current.length ? `${param}=${current.map(encodeURIComponent).join(",")}` : "";
    const query = [rest, pick].filter(Boolean).join("&");
    window.history.replaceState(null, "", `${url.pathname}${query ? `?${query}` : ""}${url.hash}`);
  }, [ready, mode, current]);

  const chosenModels: Chosen[] = current
    .map((key) => {
      const p = parseGradeKey(key);
      const detail = p ? details[p.generation] : null;
      if (!p || !detail || detail === "loading") return null;
      const grade = detail.grades.find((g) => g.slug === p.grade);
      if (!grade) return null;
      return { key, detail, grade, name: `${detail.brand.name} ${detail.model.name} ${generationLabel(detail.generation)}` };
    })
    .filter((x): x is Chosen => Boolean(x));

  // Record popular comparisons (each combination once per visit)
  const logged = useRef(new Set<string>());
  const logTerm = mode === "models" && chosenModels.length >= 2 ? chosenModels.map((c) => c.name).join(" vs ") : "";
  useEffect(() => {
    if (!logTerm || logged.current.has(logTerm)) return;
    logged.current.add(logTerm);
    logToolSearch("vehicle_comparison", logTerm);
  }, [logTerm]);

  function setSlot(i: number, value: string) {
    const next = [...current];
    if (value) next[i] = value;
    else next.splice(i, 1);
    const clean = next.filter((s, idx) => s && next.indexOf(s) === idx).slice(0, MAX);
    setPicked((p) => ({ ...p, [mode]: clean }));
    if (mode === "vehicles") compare.set(clean);
  }

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  }

  const chosenVehicles = current.map((s) => vehicles.find((v) => v.slug === s)).filter((v): v is CompareVehicle => Boolean(v));
  const count = mode === "models" ? chosenModels.length : chosenVehicles.length;

  const rows: Row[] = useMemo(() => {
    if (mode === "models") {
      const c = chosenModels;
      const text = (s: string | null | undefined): Cell => (s ? s : null);
      const out: Row[] = [
        {
          key: "price",
          label: ts("rows.price"),
          best: "min",
          values: c.map((x) => priceFrom(x.detail.generation)),
          cells: c.map((x) => {
            const g = x.detail.generation;
            const price = priceRangeText(g, (k, v) => ts(k as never, v as never));
            if (!price) return null;
            return (
              <span key="price">
                {price}
                {g.priceUpdatedOn && <span className="mt-1 block text-xs text-mist">{ts("values.priceUpdated", { date: formatDate(g.priceUpdatedOn, locale, "medium") })}</span>}
              </span>
            );
          }),
        },
        { key: "years", label: ts("rows.years"), cells: c.map((x) => text(yearRange(x.detail.generation.start, x.detail.generation.end, ts("present")))) },
        { key: "chassis", label: ts("rows.chassisCodes"), cells: c.map((x) => text(x.detail.generation.chassisCodes.join(", "))) },
        { key: "body", label: ts("rows.bodyType"), cells: c.map((x) => (x.detail.generation.bodyType ? ts(`body.${x.detail.generation.bodyType}`) : null)) },
      ];
      const sameMode = new Set(c.flatMap((x) => x.grade.variants.map((v) => v.specs.economyMode))).size === 1;
      // A grade's variants can differ (e.g. 2WD and 4WD): then each is listed
      const specCell = (grade: SpecGrade, value: (s: GradeSpecs) => string | null): Cell => {
        const vals = variantValues(grade, value);
        if (vals.length === 1) return vals[0].value;
        if (vals.every((v) => !v.value)) return null;
        return (
          <ul key="variants" className="space-y-1.5">
            {vals.map((v) => (
              <li key={v.label}>
                <span className="block text-xs text-mist">{v.label}</span>
                {v.value ?? "–"}
              </li>
            ))}
          </ul>
        );
      };
      for (const r of specRows((k, v) => ts(k as never, v as never))) {
        const canRank = r.best && r.number && (r.key !== "economy" || sameMode);
        out.push({
          key: r.key,
          section: r.section,
          label: r.label,
          best: canRank ? r.best : undefined,
          values: canRank ? c.map((x) => singleNumber(x.grade, r.number!)) : undefined,
          cells: c.map((x) => specCell(x.grade, r.value)),
        });
      }
      // Features, lined up by their key across generations
      for (const section of SPEC_FEATURE_SECTIONS) {
        const keys: { key: string; label: string }[] = [];
        for (const x of c)
          for (const f of x.detail.features.filter((f) => f.section === section))
            if (!keys.some((k) => k.key === f.key)) keys.push({ key: f.key, label: tr(f.label, locale) });
        for (const k of keys) {
          out.push({
            key: `f:${k.key}`,
            section,
            label: k.label,
            cells: c.map((x) => {
              const f = x.detail.features.find((ff) => ff.key === k.key);
              const v = f ? x.detail.values[`${f.id}:${x.grade.id}`] : undefined;
              if (!v) return null;
              if (v.kind === "yes")
                return (
                  <span key="yes" className="inline-grid h-7 w-7 place-items-center rounded-full bg-emerald-500/15 text-emerald-300">
                    <Check width={16} height={16} />
                    <span className="sr-only">{ts("yes")}</span>
                  </span>
                );
              if (v.kind === "no")
                return (
                  <span key="no" className="inline-grid h-7 w-7 place-items-center rounded-full bg-red-500/10 text-red-300/80">
                    <Cross width={16} height={16} />
                    <span className="sr-only">{ts("no")}</span>
                  </span>
                );
              return tr(v.text, locale) || null;
            }),
          });
        }
      }
      // Pros and cons of each generation
      const points = (list: Localized[], kind: "pro" | "con"): Cell =>
        list.length ? (
          <ul key={kind} className="space-y-2">
            {list.map((p, n) => (
              <li key={n} className="flex gap-2">
                <span className={`mt-0.5 shrink-0 ${kind === "pro" ? "text-emerald-300" : "text-red-300/80"}`} aria-hidden>
                  {kind === "pro" ? <Check width={16} height={16} /> : <Cross width={16} height={16} />}
                </span>
                <span>{tr(p, locale)}</span>
              </li>
            ))}
          </ul>
        ) : null;
      out.push(
        { key: "pros", section: "prosCons", label: ts("rows.pros"), cells: c.map((x) => points(x.detail.generation.pros, "pro")) },
        { key: "cons", section: "prosCons", label: ts("rows.cons"), cells: c.map((x) => points(x.detail.generation.cons, "con")) },
      );
      return out;
    }
    const v = chosenVehicles;
    return [
      { key: "price", label: t("ourPrice"), best: "min", values: v.map((x) => (x.sold ? null : x.price)), cells: v.map((x) => (x.sold ? tv("sold") : tv("price", { amount: fmt(x.price) }))) },
      { key: "year", label: tv("labels.manufactureYear"), best: "max", values: v.map((x) => x.year), cells: v.map((x) => x.year) },
      { key: "reg", label: tv("labels.registrationYear"), cells: v.map((x) => x.registration ?? tv("unregistered")) },
      { key: "mileage", label: tv("labels.mileage"), best: "min", values: v.map((x) => x.mileage), cells: v.map((x) => tv("mileage", { value: fmt(x.mileage) })) },
      { key: "engine", label: tv("labels.engine"), cells: v.map((x) => (x.engineCc ? tv("engineCc", { value: fmt(x.engineCc) }) : null)) },
      { key: "fuel", label: tv("labels.fuel"), cells: v.map((x) => x.fuel) },
      { key: "transmission", label: tv("labels.transmission"), cells: v.map((x) => x.transmission) },
      { key: "owners", label: tv("labels.owners"), best: "min", values: v.map((x) => x.owners), cells: v.map((x) => x.owners) },
      { key: "colour", label: tv("labels.colour"), cells: v.map((x) => x.colour) },
    ] satisfies Row[];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- derived from the chosen items
  }, [mode, current, details, t, ts, tv, locale]);

  function bestIndexes(r: Row): Set<number> {
    if (!r.best || !r.values) return new Set();
    const nums = r.values.map((x, i) => ({ x, i })).filter((o): o is { x: number; i: number } => o.x !== null && Number.isFinite(o.x));
    if (nums.length < 2) return new Set();
    const target = r.best === "min" ? Math.min(...nums.map((o) => o.x)) : Math.max(...nums.map((o) => o.x));
    const winners = nums.filter((o) => o.x === target);
    return winners.length === nums.length ? new Set() : new Set(winners.map((o) => o.i));
  }

  const slots = Math.min(MAX, Math.max(2, current.length + 1));
  const sectionTitle = (s?: string) => (s ? ts(`sections.${s}` as never) : "");

  return (
    <div>
      <div role="tablist" aria-label={t("modeLabel")} className="mb-8 inline-flex rounded-full border border-line p-1">
        {(["models", "vehicles"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`rounded-full px-4 py-2 text-sm transition-colors sm:px-5 ${mode === m ? "bg-gold text-ink" : "text-cream/75 hover:text-cream"}`}
          >
            {m === "models" ? t("modelsTab") : t("inventoryTab")}
          </button>
        ))}
      </div>

      {(mode === "models" ? brands.length : vehicles.length) === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-12 text-center text-mist">{mode === "models" ? t("noModels") : t("noVehicles")}</p>
      ) : (
        <>
          <div className={`grid gap-4 ${mode === "models" ? "lg:grid-cols-3" : "sm:grid-cols-3"}`}>
            {Array.from({ length: slots }, (_, i) =>
              mode === "models" ? (
                <GradeSlot
                  key={i}
                  title={i < 2 ? t("slot", { n: i + 1 }) : t("slotOptional", { n: i + 1 })}
                  value={current[i] ?? ""}
                  taken={current.filter((_, j) => j !== i)}
                  brands={brands}
                  details={details}
                  onGeneration={fetchGeneration}
                  onChange={(v) => setSlot(i, v)}
                />
              ) : (
                <label key={i} className="block">
                  <span className="mb-2 block text-xs text-mist">{i < 2 ? t("slot", { n: i + 1 }) : t("slotOptional", { n: i + 1 })}</span>
                  <select value={current[i] ?? ""} onChange={(e) => setSlot(i, e.target.value)} className="field">
                    <option value="">{t("chooseVehicle")}</option>
                    {vehicles.map((v) => (
                      <option key={v.slug} value={v.slug} disabled={current.includes(v.slug) && current[i] !== v.slug}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </label>
              ),
            )}
          </div>

          {count < 2 ? (
            <p className="mt-10 rounded-2xl border border-dashed border-line p-10 text-center text-mist">{t("needTwo")}</p>
          ) : (
            <>
              <div className="mt-10 overflow-x-auto rounded-2xl border border-line" data-lenis-prevent>
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="sticky left-0 z-10 w-32 min-w-32 border-b border-line bg-ink p-3 sm:w-48 sm:min-w-48 sm:p-4" />
                      {mode === "models"
                        ? chosenModels.map((c) => {
                            const ext = mainImage("exterior", c.grade.images, c.detail.images);
                            const int = mainImage("interior", c.grade.images, c.detail.images);
                            return (
                              <th key={c.key} scope="col" className="min-w-56 border-b border-l border-line p-3 text-left align-bottom sm:p-4">
                                <div className="mb-3 grid grid-cols-2 gap-2">
                                  {[ext, int].map((img, n) => (
                                    <div key={n} className="relative aspect-[4/3] overflow-hidden rounded-lg bg-panel">
                                      {img ? (
                                        <Image src={img.url} alt={`${c.name} ${c.grade.name}: ${ts(`categories.${img.category}`)}`} fill sizes="160px" className="object-cover" />
                                      ) : (
                                        <span className="absolute inset-0 grid place-items-center text-[0.65rem] text-mist">{n === 0 ? ts("gallery.exterior") : ts("gallery.interior")}</span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                                <Link href={`/tools/grade-comparison/${c.detail.model.slug}/${generationPath(c.detail.model.slug, c.detail.generation.slug)}`} className="font-display text-lg text-cream hover:text-gold-light">
                                  {c.name}
                                </Link>
                                <span className="mt-0.5 block text-sm font-normal text-gold-light">{c.grade.name}</span>
                              </th>
                            );
                          })
                        : chosenVehicles.map((v) => (
                            <th key={v.slug} scope="col" className="min-w-48 border-b border-l border-line p-3 text-left align-bottom sm:p-4">
                              <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-xl bg-panel">
                                {v.image && <Image src={v.image} alt="" fill sizes="280px" className="object-cover" />}
                              </div>
                              <Link href={`/inventory/${v.slug}`} className="font-display text-lg text-cream hover:text-gold-light">
                                {v.name}
                              </Link>
                            </th>
                          ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, idx) => {
                      const best = bestIndexes(r);
                      const newSection = r.section && r.section !== rows[idx - 1]?.section;
                      return [
                        newSection ? (
                          <tr key={`s:${r.section}`}>
                            <th colSpan={count + 1} scope="colgroup" className="bg-panel p-0 text-left">
                              <span className="sticky left-0 block w-fit px-3 py-3 text-xs font-semibold tracking-[0.2em] text-gold uppercase sm:px-4">{sectionTitle(r.section)}</span>
                            </th>
                          </tr>
                        ) : null,
                        <tr key={r.key} className="border-t border-line">
                          <th scope="row" className="sticky left-0 z-10 bg-ink p-3 text-left align-top font-normal text-mist sm:p-4">
                            {r.label}
                          </th>
                          {r.cells.map((cell, i) => (
                            <td key={i} className={`border-l border-line p-3 align-top sm:p-4 ${best.has(i) ? "bg-gold/10" : ""}`}>
                              <div className={best.has(i) ? "text-gold-light" : "text-cream"}>{cell === null || cell === "" ? DASH : cell}</div>
                              {best.has(i) && <span className="mt-2 inline-block rounded-full bg-gold px-2 py-0.5 text-[0.68rem] font-semibold text-ink">{t("best")}</span>}
                            </td>
                          ))}
                        </tr>,
                      ];
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button type="button" onClick={share} className="btn btn-ghost">
                  {copied ? <Check className="text-emerald-300" /> : <LinkIcon />}
                  <span className="btn-label">{copied ? t("copied") : t("share")}</span>
                </button>
                <p className="text-xs text-mist">{mode === "models" ? `${t("modelsNote")} ${ts("economyNote")} ${ts("priceNote")}` : t("bestNote")}</p>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

/** Brand → Model → Generation → Grade for one column. */
function GradeSlot({
  title,
  value,
  taken,
  brands,
  details,
  onGeneration,
  onChange,
}: {
  title: string;
  value: string;
  taken: string[];
  brands: PickerBrand[];
  details: Record<string, GenerationDetail | null | "loading">;
  onGeneration: (slug: string) => void;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("tools.specs.picker");
  const parsed = parseGradeKey(value);
  const locate = (key: string) => {
    const p = parseGradeKey(key);
    for (const b of brands) for (const m of b.models) if (m.generations.some((g) => g.slug === p?.generation)) return { brand: b.slug, model: m.slug, gen: p!.generation };
    return { brand: "", model: "", gen: "" };
  };
  const [brand, setBrand] = useState(() => locate(value).brand);
  const [model, setModel] = useState(() => locate(value).model);
  const [gen, setGen] = useState(() => locate(value).gen);
  // A new value from outside (link, or another column removed): follow it
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (value) {
      const s = locate(value);
      setBrand(s.brand);
      setModel(s.model);
      setGen(s.gen);
    }
  }
  const b = brands.find((x) => x.slug === brand);
  const m = b?.models.find((x) => x.slug === model);
  const detail = gen ? details[gen] : undefined;

  const pickGen = (slug: string) => {
    setGen(slug);
    if (slug) onGeneration(slug);
    if (value) onChange("");
  };

  return (
    <fieldset className="rounded-2xl border border-line p-4">
      <legend className="px-1 text-xs text-mist">{title}</legend>
      <div className="grid grid-cols-2 gap-2">
        <select
          aria-label={t("brand")}
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            const only = brands.find((x) => x.slug === e.target.value)?.models;
            const single = only?.length === 1 ? only[0] : null;
            setModel(single?.slug ?? "");
            pickGen(single?.generations.length === 1 ? single.generations[0].slug : "");
          }}
          className="field"
        >
          <option value="">{t("chooseBrand")}</option>
          {brands.map((x) => (
            <option key={x.slug} value={x.slug}>
              {x.name}
            </option>
          ))}
        </select>
        <select
          aria-label={t("model")}
          value={model}
          disabled={!b}
          onChange={(e) => {
            setModel(e.target.value);
            const gens = b?.models.find((x) => x.slug === e.target.value)?.generations;
            pickGen(gens?.length === 1 ? gens[0].slug : "");
          }}
          className="field disabled:opacity-50"
        >
          <option value="">{t("chooseModel")}</option>
          {b?.models.map((x) => (
            <option key={x.slug} value={x.slug}>
              {x.name}
            </option>
          ))}
        </select>
        <select aria-label={t("generation")} value={gen} disabled={!m} onChange={(e) => pickGen(e.target.value)} className="field disabled:opacity-50">
          <option value="">{t("chooseGeneration")}</option>
          {m?.generations.map((g) => (
            <option key={g.slug} value={g.slug}>
              {g.label}
            </option>
          ))}
        </select>
        <select
          aria-label={t("grade")}
          value={parsed && parsed.generation === gen ? parsed.grade : ""}
          disabled={!detail || detail === "loading"}
          onChange={(e) => onChange(e.target.value ? gradeKey(gen, e.target.value) : "")}
          className="field disabled:opacity-50"
        >
          <option value="">{detail === "loading" ? t("loading") : t("chooseGrade")}</option>
          {detail &&
            detail !== "loading" &&
            detail.grades.map((g) => (
              <option key={g.slug} value={g.slug} disabled={taken.includes(gradeKey(gen, g.slug))}>
                {g.name}
              </option>
            ))}
        </select>
      </div>
    </fieldset>
  );
}
