"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteTheme, saveTheme, setThemeEnabled, type ThemeInput } from "@/app/admin/actions/themes";
import {
  INTENSITIES,
  isReligious,
  KIND_LABELS,
  readExtras,
  resolveActiveTheme,
  sriLankaToday,
  THEME_KINDS,
  upcomingRun,
  currentRun,
  type Dansala,
  type Intensity,
  type Nakath,
  type Placement,
  type ThemeKind,
  type ThemeRow,
} from "@/lib/themes";
import { toLocalized, type Localized } from "@/lib/i18n-content";
import LangTabs, { type LangCode } from "./LangTabs";
import { EmptyState, Notice } from "./ui";
import { IconEdit, IconPlus, IconTrash } from "./icons";

type Draft = {
  name: string;
  kind: ThemeKind;
  enabled: boolean;
  start_date: string;
  end_date: string;
  repeat_yearly: boolean;
  banner_text: Required<Localized>;
  banner_link: string;
  placement: Placement;
  intensity: Intensity;
  nakath: { name: Required<Localized>; at: string }[];
  dansala: { place: Required<Localized>; date: string; from: string; to: string };
};

const full = (l: Localized): Required<Localized> => ({ en: l.en ?? "", si: l.si ?? "", ta: l.ta ?? "" });
const emptyLoc = (): Required<Localized> => ({ en: "", si: "", ta: "" });

function toDraft(r: ThemeRow): Draft {
  const { nakath, dansala } = readExtras(r.extras);
  return {
    name: r.name,
    kind: r.kind as ThemeKind,
    enabled: r.enabled,
    start_date: r.start_date,
    end_date: r.end_date,
    repeat_yearly: r.repeat_yearly,
    banner_text: full(toLocalized(r.banner_text)),
    banner_link: r.banner_link ?? "",
    placement: r.placement as Placement,
    intensity: r.intensity as Intensity,
    nakath: nakath.map((n: Nakath) => ({ name: full(n.name), at: n.at })),
    dansala: dansala ? { place: full(dansala.place), date: dansala.date, from: dansala.from, to: dansala.to } : blankDansala(),
  };
}
const blankDansala = (): Draft["dansala"] => ({ place: emptyLoc(), date: "", from: "", to: "" });

function blank(): Draft {
  const today = sriLankaToday();
  return {
    name: "",
    kind: "banner",
    enabled: false,
    start_date: today,
    end_date: today,
    repeat_yearly: false,
    banner_text: emptyLoc(),
    banner_link: "",
    placement: "all",
    intensity: "medium",
    nakath: [],
    dansala: blankDansala(),
  };
}

const toInput = (d: Draft): ThemeInput => ({ ...d, dansala: d.dansala.place.en ? (d.dansala as Dansala) : null });

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const fmtShort = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Opens the website with this theme shown only for the logged-in admin. */
const previewHref = (id: string) => `/en?theme-preview=${id}`;

export default function ThemesAdmin({ rows }: { rows: ThemeRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [editing, setEditing] = useState<string | "new" | null>(null);

  const today = sriLankaToday();
  const dated = rows.map((r) => ({ r, start: r.start_date, end: r.end_date, repeatYearly: r.repeat_yearly }));
  const active = resolveActiveTheme(dated.filter((x) => x.r.enabled), today)?.r ?? null;

  function run(fn: () => Promise<{ ok?: boolean; message?: string }>, done?: () => void) {
    setMsg(null);
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        done?.();
        setMsg({ ok: true, text: res.message ?? "Saved. The website is updated." });
        router.refresh();
      } else setMsg({ ok: false, text: res.message ?? "Could not save" });
    });
  }

  function status(r: ThemeRow): { text: string; tone: string } {
    const t = { start: r.start_date, end: r.end_date, repeatYearly: r.repeat_yearly };
    if (!r.enabled) return { text: "Off", tone: "bg-cream/10 text-mist" };
    if (active?.id === r.id) return { text: "Showing now", tone: "bg-emerald-500/15 text-emerald-200" };
    if (currentRun(t, today)) return { text: `Hidden: “${active?.name}” started later and wins`, tone: "bg-amber-400/15 text-amber-200" };
    const next = upcomingRun(t, today);
    if (!next) return { text: "Dates have passed: set this year’s dates", tone: "bg-red-500/15 text-red-200" };
    return { text: `Starts ${fmt(next.start)}`, tone: "bg-sky-500/15 text-sky-200" };
  }

  return (
    <div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => setEditing("new")} className="btn btn-gold min-h-11 px-5">
          <IconPlus /> <span className="btn-label">Add theme</span>
        </button>
        <p className="text-sm text-mist">
          Today in Sri Lanka: <span className="text-cream">{fmt(today)}</span>. Showing on the website now:{" "}
          <span className="text-cream">{active ? active.name : "no theme"}</span>
        </p>
      </div>

      {editing === "new" && (
        <ThemeForm initial={blank()} pending={pending} onCancel={() => setEditing(null)} onSave={(d) => run(() => saveTheme(null, toInput(d)), () => setEditing(null))} />
      )}

      {rows.length === 0 ? (
        <EmptyState>No themes yet.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => {
            if (editing === r.id)
              return (
                <li key={r.id}>
                  <ThemeForm initial={toDraft(r)} pending={pending} onCancel={() => setEditing(null)} onSave={(d) => run(() => saveTheme(r.id, toInput(d)), () => setEditing(null))} />
                </li>
              );
            const s = status(r);
            const text = toLocalized(r.banner_text);
            return (
              <li key={r.id} className="rounded-2xl border border-line bg-panel p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <Switch
                    label={`${r.name} on or off`}
                    checked={r.enabled}
                    disabled={pending}
                    onChange={(on) => run(() => setThemeEnabled(r.id, on))}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {r.name}
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-normal ${s.tone}`}>{s.text}</span>
                    </p>
                    <p className="mt-1 text-xs text-mist">
                      {r.repeat_yearly ? `Every year, ${fmtShort(r.start_date)} to ${fmtShort(r.end_date)}` : `${fmt(r.start_date)} to ${fmt(r.end_date)}`} ·{" "}
                      {r.placement === "home" ? "Home page only" : "All public pages"} · {r.kind === "banner" ? "Banner only" : `${r.intensity} animation`}
                    </p>
                    <p className="mt-1.5 truncate text-sm text-cream/80">{text.en}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <a href={previewHref(r.id)} target="_blank" rel="noopener" className="btn btn-ghost min-h-9 px-4 text-xs">
                      <span className="btn-label">Preview</span>
                    </a>
                    <button type="button" aria-label={`Edit ${r.name}`} onClick={() => setEditing(r.id)} className="grid h-9 w-9 place-items-center rounded-full text-cream/70 hover:bg-cream/10">
                      <IconEdit width={17} height={17} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${r.name}`}
                      disabled={pending}
                      onClick={() => confirm(`Delete the theme “${r.name}”?`) && run(() => deleteTheme(r.id))}
                      className="grid h-9 w-9 place-items-center rounded-full text-red-300/80 hover:bg-red-500/10"
                    >
                      <IconTrash width={16} height={16} />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="mt-6 space-y-2 rounded-2xl border border-line bg-panel/50 p-4 text-sm text-mist">
        <p>
          <strong className="text-cream">How it works.</strong> A theme shows on the website when it is switched on and today (Sri Lanka time) is between its start and end dates, including both days. Only one theme shows at a time: if dates overlap, the one with the later start date wins.
        </p>
        <p>
          <strong className="text-cream">Preview</strong> opens the website in a new tab with the theme shown only to you (you must be logged in here). Use “Exit preview” at the bottom of the page to stop.
        </p>
        <p>
          <strong className="text-cream">Every year:</strong> Christmas and New Year repeat on the same days automatically. Vesak and Poson follow the full moon, so set their dates each year (the dashboard reminds you).
        </p>
      </div>
    </div>
  );
}

function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60 ${checked ? "bg-gold" : "bg-cream/15"}`}
    >
      <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-cream transition-transform ${checked ? "translate-x-5" : ""}`} />
    </button>
  );
}

function LocInput({ label, value, onChange, hint, max = 160 }: { label: string; value: Required<Localized>; onChange: (v: Required<Localized>) => void; hint?: string; max?: number }) {
  const [lang, setLang] = useState<LangCode>("en");
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs text-mist">{label}</span>
        <LangTabs label={label} value={lang} onChange={setLang} filled={{ en: !!value.en, si: !!value.si, ta: !!value.ta }} />
      </div>
      <input
        lang={lang}
        maxLength={max}
        value={value[lang]}
        onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
        placeholder={lang !== "en" && value.en ? `= ${value.en}` : ""}
        className={`field ${lang === "si" ? "font-[family-name:var(--font-sans-si)]" : lang === "ta" ? "font-[family-name:var(--font-sans-ta)]" : ""}`}
      />
      {hint && <p className="mt-1 text-xs text-mist">{hint}</p>}
    </div>
  );
}

function ThemeForm({ initial, pending, onSave, onCancel }: { initial: Draft; pending: boolean; onSave: (d: Draft) => void; onCancel: () => void }) {
  const [d, setD] = useState<Draft>(initial);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const religious = isReligious(d.kind);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
      className="mb-4 space-y-4 rounded-2xl border border-gold/40 bg-panel/70 p-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Name (only shown here) *</span>
          <input value={d.name} onChange={(e) => set("name", e.target.value)} className="field" maxLength={80} autoFocus />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Animation</span>
          <select value={d.kind} onChange={(e) => set("kind", e.target.value as ThemeKind)} className="field">
            {THEME_KINDS.map((k) => (
              <option key={k} value={k}>{KIND_LABELS[k]}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Start date (Sri Lanka time) *</span>
          <input type="date" value={d.start_date} onChange={(e) => set("start_date", e.target.value)} className="field" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-mist">End date (shows until the end of this day) *</span>
          <input type="date" value={d.end_date} min={d.start_date} onChange={(e) => set("end_date", e.target.value)} className="field" />
        </label>
        <label className="flex items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" checked={d.repeat_yearly} onChange={(e) => set("repeat_yearly", e.target.checked)} className="h-4 w-4 accent-[#b59a6e]" />
          Repeat every year on the same days (for fixed dates like Christmas; not for Vesak or Poson, which follow the moon)
        </label>
        <label className="flex items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" checked={d.enabled} onChange={(e) => set("enabled", e.target.checked)} className="h-4 w-4 accent-[#b59a6e]" />
          Switched on (shows automatically between the dates)
        </label>
      </div>

      {religious && (
        <p className="rounded-xl border border-gold/30 bg-gold/10 px-3 py-2 text-xs text-gold-light">
          Vesak and Poson are religious festivals: the banner is for greetings only (no offers, discounts or prices). The animation is always calm and silent and never shows the Buddha.
        </p>
      )}

      <LocInput label="Banner text *" value={d.banner_text} onChange={(v) => set("banner_text", v)} hint="Empty Sinhala or Tamil text shows the English text." />

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Banner link (optional)</span>
          <input value={d.banner_link} onChange={(e) => set("banner_link", e.target.value)} placeholder="/inventory or https://…" className="field" />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Where to show it</span>
          <select value={d.placement} onChange={(e) => set("placement", e.target.value as Placement)} className="field">
            <option value="all">All public pages</option>
            <option value="home">Home page only</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-mist">Animation intensity</span>
          <select value={d.intensity} onChange={(e) => set("intensity", e.target.value as Intensity)} disabled={d.kind === "banner"} className="field">
            {INTENSITIES.map((i) => (
              <option key={i} value={i}>{i[0].toUpperCase() + i.slice(1)}</option>
            ))}
          </select>
        </label>
      </div>

      {d.kind === "avurudu" && <NakathEditor value={d.nakath} onChange={(v) => set("nakath", v)} />}
      {d.kind === "poson" && (
        <fieldset className="space-y-3 rounded-xl border border-line p-3">
          <legend className="px-1 text-xs text-mist">Dansala details (optional; shown in the banner)</legend>
          <LocInput label="Place" value={d.dansala.place} onChange={(v) => set("dansala", { ...d.dansala, place: v })} hint="Leave the English place empty to hide the dansala." />
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs text-mist">Date</span>
              <input type="date" value={d.dansala.date} onChange={(e) => set("dansala", { ...d.dansala, date: e.target.value })} className="field" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-mist">From</span>
              <input type="time" value={d.dansala.from} onChange={(e) => set("dansala", { ...d.dansala, from: e.target.value })} className="field" />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs text-mist">Until (optional)</span>
              <input type="time" value={d.dansala.to} onChange={(e) => set("dansala", { ...d.dansala, to: e.target.value })} className="field" />
            </label>
          </div>
        </fieldset>
      )}

      <div className="flex gap-2">
        <button type="submit" disabled={pending} className="btn btn-gold min-h-10 px-6 disabled:opacity-60">
          <span className="btn-label">{pending ? "Saving…" : "Save"}</span>
        </button>
        <button type="button" onClick={onCancel} className="btn btn-ghost min-h-10 px-5">
          <span className="btn-label">Cancel</span>
        </button>
      </div>
    </form>
  );
}

function NakathEditor({ value, onChange }: { value: Draft["nakath"]; onChange: (v: Draft["nakath"]) => void }) {
  const update = (i: number, patch: Partial<Draft["nakath"][number]>) => onChange(value.map((n, j) => (j === i ? { ...n, ...patch } : n)));
  return (
    <fieldset className="space-y-3 rounded-xl border border-line p-3">
      <legend className="px-1 text-xs text-mist">Avurudu nakath (auspicious times, Sri Lanka time). The banner shows the next one with a countdown.</legend>
      {value.length === 0 && <p className="text-sm text-mist">No nakath yet.</p>}
      {value.map((n, i) => (
        <div key={i} className="grid gap-3 rounded-xl bg-ink/40 p-3 sm:grid-cols-[1fr_14rem_auto] sm:items-end">
          <LocInput label={`Nakath ${i + 1} name`} value={n.name} onChange={(v) => update(i, { name: v })} max={80} />
          <label className="block">
            <span className="mb-1 block text-xs text-mist">Date and time</span>
            <input type="datetime-local" value={n.at} onChange={(e) => update(i, { at: e.target.value })} className="field" />
          </label>
          <button type="button" aria-label="Remove nakath" onClick={() => onChange(value.filter((_, j) => j !== i))} className="grid h-11 w-11 place-items-center rounded-full text-red-300/80 hover:bg-red-500/10">
            <IconTrash width={16} height={16} />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { name: emptyLoc(), at: "" }])} className="btn btn-ghost min-h-10 px-4 text-sm">
        <IconPlus /> <span className="btn-label">Add nakath</span>
      </button>
    </fieldset>
  );
}
