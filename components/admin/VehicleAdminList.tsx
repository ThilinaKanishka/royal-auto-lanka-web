"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { deleteVehicle, setVehicleFlag, type VehicleFlag } from "@/app/admin/actions/vehicles";
import { formatNumber } from "@/lib/vehicles";
import { IconEdit, IconExternal, IconEye, IconEyeOff, IconSearch, IconStar, IconTag, IconTrash } from "./icons";

export type AdminVehicleItem = {
  id: string;
  slug: string;
  title: string;
  price: number;
  image: string | null;
  sold: boolean;
  featured: boolean;
  published: boolean;
  days: number;
  mileage: number;
  views: number;
  views7d: number;
  inquiries: number;
  /** long in stock with few views */
  slow: boolean;
};

const FILTERS = [
  { key: "all", label: "All" },
  { key: "available", label: "Available" },
  { key: "sold", label: "Sold" },
  { key: "featured", label: "Featured" },
  { key: "hidden", label: "Hidden" },
  { key: "slow", label: "Slow sellers" },
] as const;

type Change = { id: string; flag: VehicleFlag; value: boolean } | { id: string; deleted: true };

export default function VehicleAdminList({ items, initialFilter }: { items: AdminVehicleItem[]; initialFilter: string }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState(FILTERS.some((f) => f.key === initialFilter) ? initialFilter : "all");
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();

  // Show the change instantly while the server saves it
  const [list, applyChange] = useOptimistic(items, (state, change: Change) =>
    "deleted" in change
      ? state.filter((v) => v.id !== change.id)
      : state.map((v) => (v.id === change.id ? { ...v, [change.flag]: change.value } : v)),
  );

  const visible = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return list.filter((v) => {
      if (filter === "available" && (v.sold || !v.published)) return false;
      if (filter === "sold" && !v.sold) return false;
      if (filter === "featured" && !v.featured) return false;
      if (filter === "hidden" && v.published) return false;
      if (filter === "slow" && !v.slow) return false;
      const hay = `${v.title} ${v.slug}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [list, q, filter]);

  function toggle(v: AdminVehicleItem, flag: VehicleFlag) {
    const value = !v[flag];
    setError("");
    startTransition(async () => {
      applyChange({ id: v.id, flag, value });
      const res = await setVehicleFlag(v.id, flag, value);
      if (!res.ok) setError(res.message ?? "Could not save");
    });
  }

  function remove(v: AdminVehicleItem) {
    if (!confirm(`Delete “${v.title}” and all its photos? This cannot be undone.`)) return;
    setError("");
    startTransition(async () => {
      applyChange({ id: v.id, deleted: true });
      const res = await deleteVehicle(v.id);
      if (!res.ok) setError(res.message ?? "Could not delete");
    });
  }

  const count = (key: string) =>
    key === "all"
      ? list.length
      : list.filter((v) =>
          key === "available" ? !v.sold && v.published : key === "sold" ? v.sold : key === "featured" ? v.featured : key === "slow" ? v.slow : !v.published,
        ).length;

  return (
    <div>
      <div className="relative mb-3">
        <IconSearch className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mist" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search brand, model or year"
          aria-label="Search vehicles"
          className="field pl-11"
        />
      </div>

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
              filter === f.key ? "border-gold bg-gold/15 text-gold-light" : "border-line text-cream/70 hover:text-cream"
            }`}
          >
            {f.label} <span className="text-mist">{count(f.key)}</span>
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-10 text-center text-mist">No vehicles found.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {visible.map((v) => (
            <li key={v.id} className={`overflow-hidden rounded-2xl border bg-panel ${v.published ? "border-line" : "border-dashed border-cream/25"}`}>
              <Link href={`/admin/vehicles/${v.id}`} className="flex gap-3 p-3">
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-ink">
                  {v.image && (
                    <Image src={v.image} alt="" fill sizes="112px" className={`object-cover ${v.sold ? "grayscale" : ""}`} />
                  )}
                  {v.sold && <span className="absolute inset-x-0 bottom-0 bg-cream py-0.5 text-center text-[0.65rem] font-semibold text-ink uppercase">Sold</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm leading-snug font-medium">{v.title}</p>
                  <p className="mt-1 text-sm text-gold-light">Rs. {formatNumber(v.price)}</p>
                  <p className="mt-1 flex flex-wrap gap-x-2 text-xs text-mist">
                    <span>{formatNumber(v.mileage)} km</span>
                    <span className={v.slow ? "text-amber-200" : undefined}>· {v.days} days in stock</span>
                    {v.featured && <span className="text-gold">· Featured</span>}
                    {!v.published && <span className="text-amber-300">· Hidden</span>}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-mist">
                    <span title={`${v.views7d} this week`}>{formatNumber(v.views)} {v.views === 1 ? "view" : "views"}</span>
                    <span>· {formatNumber(v.inquiries)} {v.inquiries === 1 ? "inquiry" : "inquiries"}</span>
                    {v.slow && (
                      <span className="rounded-full border border-amber-300/40 px-2 py-px text-[0.65rem] text-amber-200">Slow seller</span>
                    )}
                  </p>
                </div>
              </Link>
              <div className="grid grid-cols-5 border-t border-line text-[0.7rem]">
                <ActionButton onClick={() => toggle(v, "sold")} active={v.sold} label={v.sold ? "Sold" : "Mark sold"}>
                  <IconTag width={18} height={18} />
                </ActionButton>
                <ActionButton onClick={() => toggle(v, "featured")} active={v.featured} label="Featured">
                  <IconStar width={18} height={18} filled={v.featured} />
                </ActionButton>
                <ActionButton onClick={() => toggle(v, "published")} active={v.published} label={v.published ? "Visible" : "Hidden"}>
                  {v.published ? <IconEye width={18} height={18} /> : <IconEyeOff width={18} height={18} />}
                </ActionButton>
                <Link href={`/admin/vehicles/${v.id}`} className="flex flex-col items-center gap-0.5 py-2.5 text-cream/70 hover:text-cream">
                  <IconEdit width={18} height={18} /> Edit
                </Link>
                <ActionButton onClick={() => remove(v)} label="Delete" danger>
                  <IconTrash width={18} height={18} />
                </ActionButton>
              </div>
              {v.published && (
                <a
                  href={`/en/inventory/${v.slug}`}
                  target="_blank"
                  className="flex items-center justify-center gap-1.5 border-t border-line py-2 text-xs text-mist hover:text-cream"
                >
                  <IconExternal width={14} height={14} /> View on website
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ActionButton({
  onClick,
  active,
  danger,
  label,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  danger?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex flex-col items-center gap-0.5 py-2.5 transition-colors ${
        danger ? "text-red-300/80 hover:text-red-200" : active ? "text-gold-light" : "text-cream/70 hover:text-cream"
      }`}
    >
      {children}
      {label}
    </button>
  );
}
