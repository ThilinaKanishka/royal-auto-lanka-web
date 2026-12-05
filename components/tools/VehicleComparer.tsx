"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { logToolSearch } from "@/app/actions/tools";
import { useCompareList } from "@/lib/local-list";
import { Check, Cross, LinkIcon } from "@/components/ui/icons";

export type CompareModel = {
  slug: string;
  name: string;
  brand: string;
  image: string | null;
  priceMin: number | null;
  priceMax: number | null;
  engine: string;
  fuel: string;
  economy: number | null;
  length: number | null;
  width: number | null;
  height: number | null;
  boot: number | null;
  seats: number | null;
  safety: string[];
  pros: string[];
  cons: string[];
};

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
type Best = "min" | "max" | "most";
type Row = { label: string; best?: Best; values: (number | null)[]; render: (i: number) => ReactNode };

const fmt = (n: number) => new Intl.NumberFormat("en-US").format(n);
const MAX = 3;

export default function VehicleComparer({ models, vehicles }: { models: CompareModel[]; vehicles: CompareVehicle[] }) {
  const t = useTranslations("tools.compare");
  const tv = useTranslations("vehicle");
  const compare = useCompareList();
  const [mode, setMode] = useState<Mode>("models");
  const [picked, setPicked] = useState<Record<Mode, string[]>>({ models: [], vehicles: [] });
  const [copied, setCopied] = useState(false);
  const [ready, setReady] = useState(false);

  // Read ?models=a,b or ?vehicles=x,y once after hydration (or the inventory "Compare" list)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = (key: string, pool: { slug: string }[]) =>
      (params.get(key) ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => pool.some((p) => p.slug === s))
        .slice(0, MAX);
    const m = fromUrl("models", models);
    const v = fromUrl("vehicles", vehicles);
    const fromList = compare.list.filter((s) => vehicles.some((p) => p.slug === s));
    /* eslint-disable react-hooks/set-state-in-effect -- initial state comes from the URL, read after hydration */
    setPicked({ models: m, vehicles: v.length ? v : fromList });
    if (v.length || (!m.length && fromList.length)) setMode("vehicles");
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once
  }, []);

  const current = picked[mode];

  // Keep the address bar shareable
  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("models");
    url.searchParams.delete("vehicles");
    // keep the commas readable: ?models=vezel,yaris-cross
    const rest = url.searchParams.toString();
    const pick = current.length ? `${mode}=${current.map(encodeURIComponent).join(",")}` : "";
    const query = [rest, pick].filter(Boolean).join("&");
    window.history.replaceState(null, "", `${url.pathname}${query ? `?${query}` : ""}${url.hash}`);
  }, [ready, mode, current]);

  // Record popular comparisons (each combination once per visit)
  const logged = useRef(new Set<string>());
  useEffect(() => {
    if (mode !== "models" || current.length < 2) return;
    const term = current
      .map((s) => models.find((m) => m.slug === s)?.name ?? s)
      .join(" vs ");
    if (logged.current.has(term)) return;
    logged.current.add(term);
    logToolSearch("vehicle_comparison", term);
  }, [mode, current, models]);

  function setSlot(i: number, slug: string) {
    const next = [...current];
    if (slug) next[i] = slug;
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

  const chosenModels = current.map((s) => models.find((m) => m.slug === s)).filter((m): m is CompareModel => Boolean(m));
  const chosenVehicles = current.map((s) => vehicles.find((v) => v.slug === s)).filter((v): v is CompareVehicle => Boolean(v));
  const items = mode === "models" ? chosenModels : chosenVehicles;

  const rows: Row[] = useMemo(() => {
    if (mode === "models") {
      const m = chosenModels;
      const list = (xs: string[], tone: "plus" | "minus" | "plain" = "plain") =>
        xs.length ? (
          <ul className="space-y-1.5">
            {xs.map((x) => (
              <li key={x} className="flex gap-2">
                {tone === "plus" ? <Check width={16} height={16} className="mt-0.5 shrink-0 text-emerald-300" /> : tone === "minus" ? <Cross width={16} height={16} className="mt-0.5 shrink-0 text-red-300/80" /> : <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />}
                <span>{x}</span>
              </li>
            ))}
          </ul>
        ) : (
          "–"
        );
      return [
        {
          label: t("price"),
          best: "min",
          values: m.map((x) => x.priceMin),
          render: (i) =>
            m[i].priceMin ? `Rs. ${fmt(m[i].priceMin!)}${m[i].priceMax && m[i].priceMax !== m[i].priceMin ? ` – ${fmt(m[i].priceMax!)}` : ""}` : "–",
        },
        { label: t("engine"), values: [], render: (i) => m[i].engine || "–" },
        { label: t("fuel"), values: [], render: (i) => m[i].fuel || "–" },
        { label: t("economy"), best: "max", values: m.map((x) => x.economy), render: (i) => (m[i].economy ? t("kmpl", { value: m[i].economy! }) : "–") },
        {
          label: t("dimensions"),
          values: [],
          render: (i) => (m[i].length && m[i].width && m[i].height ? `${fmt(m[i].length!)} × ${fmt(m[i].width!)} × ${fmt(m[i].height!)} mm` : "–"),
        },
        { label: t("boot"), best: "max", values: m.map((x) => x.boot), render: (i) => (m[i].boot !== null ? t("litres", { value: m[i].boot! }) : "–") },
        { label: t("seats"), best: "max", values: m.map((x) => x.seats), render: (i) => (m[i].seats ?? "–") },
        { label: t("safety"), best: "most", values: m.map((x) => (x.safety.length ? x.safety.length : null)), render: (i) => list(m[i].safety) },
        { label: t("pros"), values: [], render: (i) => list(m[i].pros, "plus") },
        { label: t("cons"), values: [], render: (i) => list(m[i].cons, "minus") },
      ];
    }
    const v = chosenVehicles;
    return [
      { label: t("ourPrice"), best: "min", values: v.map((x) => (x.sold ? null : x.price)), render: (i) => (v[i].sold ? tv("sold") : tv("price", { amount: fmt(v[i].price) })) },
      { label: tv("labels.manufactureYear"), best: "max", values: v.map((x) => x.year), render: (i) => v[i].year },
      { label: tv("labels.registrationYear"), values: [], render: (i) => v[i].registration ?? tv("unregistered") },
      { label: tv("labels.mileage"), best: "min", values: v.map((x) => x.mileage), render: (i) => tv("mileage", { value: fmt(v[i].mileage) }) },
      { label: tv("labels.engine"), values: [], render: (i) => (v[i].engineCc ? tv("engineCc", { value: fmt(v[i].engineCc!) }) : "–") },
      { label: tv("labels.fuel"), values: [], render: (i) => v[i].fuel },
      { label: tv("labels.transmission"), values: [], render: (i) => v[i].transmission },
      { label: tv("labels.owners"), best: "min", values: v.map((x) => x.owners), render: (i) => v[i].owners },
      { label: tv("labels.colour"), values: [], render: (i) => v[i].colour },
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- derived from the chosen items
  }, [mode, current, t, tv]);

  function bestIndexes(r: Row): Set<number> {
    if (!r.best) return new Set();
    const nums = r.values.map((x, i) => ({ x, i })).filter((o): o is { x: number; i: number } => o.x !== null && Number.isFinite(o.x));
    if (nums.length < 2) return new Set();
    const target = r.best === "min" ? Math.min(...nums.map((o) => o.x)) : Math.max(...nums.map((o) => o.x));
    const winners = nums.filter((o) => o.x === target);
    return winners.length === nums.length ? new Set() : new Set(winners.map((o) => o.i));
  }

  const pool = mode === "models" ? models : vehicles;
  const brands = [...new Set(models.map((m) => m.brand))];
  const slots = Math.min(MAX, Math.max(2, current.length + 1));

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

      {pool.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-12 text-center text-mist">{mode === "models" ? t("noModels") : t("noVehicles")}</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {Array.from({ length: slots }, (_, i) => (
              <label key={i} className="block">
                <span className="mb-2 block text-xs text-mist">{i < 2 ? t("slot", { n: i + 1 }) : t("slotOptional", { n: i + 1 })}</span>
                <select value={current[i] ?? ""} onChange={(e) => setSlot(i, e.target.value)} className="field">
                  <option value="">{mode === "models" ? t("chooseModel") : t("chooseVehicle")}</option>
                  {mode === "models"
                    ? brands.map((b) => (
                        <optgroup key={b} label={b}>
                          {models
                            .filter((m) => m.brand === b)
                            .map((m) => (
                              <option key={m.slug} value={m.slug} disabled={current.includes(m.slug) && current[i] !== m.slug}>
                                {m.name}
                              </option>
                            ))}
                        </optgroup>
                      ))
                    : vehicles.map((v) => (
                        <option key={v.slug} value={v.slug} disabled={current.includes(v.slug) && current[i] !== v.slug}>
                          {v.name}
                        </option>
                      ))}
                </select>
              </label>
            ))}
          </div>

          {items.length < 2 ? (
            <p className="mt-10 rounded-2xl border border-dashed border-line p-10 text-center text-mist">{t("needTwo")}</p>
          ) : (
            <>
              <div className="mt-10 overflow-x-auto rounded-2xl border border-line" data-lenis-prevent>
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="sticky left-0 z-10 w-32 min-w-32 border-b border-line bg-ink p-3 sm:w-48 sm:min-w-48 sm:p-4" />
                      {items.map((it) => (
                        <th key={it.slug} scope="col" className="min-w-48 border-b border-l border-line p-3 text-left align-bottom sm:p-4">
                          <div className="relative mb-3 aspect-[16/10] overflow-hidden rounded-xl bg-panel">
                            {it.image && <Image src={it.image} alt="" fill sizes="280px" className="object-cover" />}
                          </div>
                          {mode === "vehicles" ? (
                            <Link href={`/inventory/${it.slug}`} className="font-display text-lg text-cream hover:text-gold-light">
                              {it.name}
                            </Link>
                          ) : (
                            <span className="font-display text-lg text-cream">{it.name}</span>
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const best = bestIndexes(r);
                      return (
                        <tr key={r.label} className="border-t border-line">
                          <th scope="row" className="sticky left-0 z-10 bg-ink p-3 text-left align-top font-normal text-mist sm:p-4">{r.label}</th>
                          {items.map((it, i) => (
                            <td key={it.slug} className={`border-l border-line p-3 align-top sm:p-4 ${best.has(i) ? "bg-gold/10" : ""}`}>
                              <div className={best.has(i) ? "text-gold-light" : "text-cream"}>{r.render(i)}</div>
                              {best.has(i) && <span className="mt-2 inline-block rounded-full bg-gold px-2 py-0.5 text-[0.68rem] font-semibold text-ink">{t("best")}</span>}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button type="button" onClick={share} className="btn btn-ghost">
                  {copied ? <Check className="text-emerald-300" /> : <LinkIcon />}
                  <span className="btn-label">{copied ? t("copied") : t("share")}</span>
                </button>
                <p className="text-xs text-mist">{mode === "models" ? t("modelsNote") : t("bestNote")}</p>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
