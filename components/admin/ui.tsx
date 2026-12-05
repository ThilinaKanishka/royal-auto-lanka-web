import type { ReactNode } from "react";
import Link from "next/link";
import { IconPlus } from "./icons";

export { Field, Toggle } from "./VehicleForm";

export function Section({ title, description, children, action }: { title: string; description?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">{title}</h2>
          {description && <p className="mt-1 text-sm text-mist">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PageHeader({ title, addHref, addLabel, children }: { title: string; addHref?: string; addLabel?: string; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {addHref && (
          <Link href={addHref} className="btn btn-gold min-h-11 px-5">
            <IconPlus /> <span className="btn-label">{addLabel ?? "Add"}</span>
          </Link>
        )}
      </div>
    </div>
  );
}

export function Notice({ tone = "ok", children }: { tone?: "ok" | "error" | "info"; children: ReactNode }) {
  const cls =
    tone === "ok"
      ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
      : tone === "error"
        ? "border-red-400/30 bg-red-500/10 text-red-200"
        : "border-gold/30 bg-gold/10 text-gold-light";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`mb-4 rounded-xl border px-4 py-3 text-sm ${cls}`}>
      {children}
    </p>
  );
}

/** Sticky save bar that stays above the phone tab bar. */
export function SaveBar({ cancelHref, saving, busy, label, busyLabel }: { cancelHref: string; saving: boolean; busy?: boolean; label: string; busyLabel?: string }) {
  return (
    <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 flex gap-3 border-t border-line bg-ink/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border lg:bottom-4">
      <Link href={cancelHref} className="btn btn-ghost flex-1 sm:flex-none">
        <span className="btn-label">Cancel</span>
      </Link>
      <button type="submit" disabled={saving || busy} className="btn btn-gold flex-[2] disabled:opacity-60 sm:ml-auto sm:flex-none sm:px-10">
        <span className="btn-label">{saving ? "Saving…" : busy ? (busyLabel ?? "Uploading…") : label}</span>
      </button>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-line p-10 text-center text-mist">{children}</p>;
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (key: T) => void;
}) {
  return (
    <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {options.map((f) => (
        <button
          key={f.key}
          type="button"
          onClick={() => onChange(f.key)}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
            value === f.key ? "border-gold bg-gold/15 text-gold-light" : "border-line text-cream/70 hover:text-cream"
          }`}
        >
          {f.label} {f.count !== undefined && <span className="text-mist">{f.count}</span>}
        </button>
      ))}
    </div>
  );
}
