"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { ShippingStatus } from "@/lib/tools";

export type ShippingView = {
  id: string;
  vessel: string;
  port: string;
  departure: string;
  departureText: string;
  eta: string | null;
  etaText: string;
  month: string;
  monthText: string;
  status: ShippingStatus;
  notes: string;
};

export const STATUS_STYLE: Record<ShippingStatus, string> = {
  scheduled: "border-sky-400/40 bg-sky-500/10 text-sky-200",
  departed: "border-gold/50 bg-gold/15 text-gold-light",
  arrived: "border-emerald-400/40 bg-emerald-500/10 text-emerald-200",
  delayed: "border-red-400/40 bg-red-500/10 text-red-200",
};

export default function ShippingTable({ rows }: { rows: ShippingView[] }) {
  const t = useTranslations("tools.shipping");
  const [port, setPort] = useState("");
  const [month, setMonth] = useState("");

  const ports = useMemo(() => [...new Set(rows.map((r) => r.port))].sort(), [rows]);
  const months = useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of rows) seen.set(r.month, r.monthText);
    return [...seen.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [rows]);
  const shown = rows.filter((r) => (!port || r.port === port) && (!month || r.month === month));

  const Badge = ({ s }: { s: ShippingStatus }) => (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${STATUS_STYLE[s]}`}>{t(`status.${s}`)}</span>
  );

  return (
    <div>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
        <label>
          <span className="mb-2 block text-xs text-mist">{t("port")}</span>
          <select value={port} onChange={(e) => setPort(e.target.value)} className="field">
            <option value="">{t("allPorts")}</option>
            {ports.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="mb-2 block text-xs text-mist">{t("month")}</span>
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="field">
            <option value="">{t("allMonths")}</option>
            {months.map(([key, text]) => (
              <option key={key} value={key}>{text}</option>
            ))}
          </select>
        </label>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-12 text-center text-mist">{rows.length ? t("noMatch") : t("empty")}</p>
      ) : (
        <>
          {/* Phones: cards */}
          <ul className="space-y-3 md:hidden">
            {shown.map((r) => (
              <li key={r.id} className="rounded-2xl border border-line bg-panel p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-lg leading-snug">{r.vessel}</p>
                  <Badge s={r.status} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-mist">{t("from")}</dt>
                    <dd>{r.port}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-mist">{t("departure")}</dt>
                    <dd>{r.departureText}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-xs text-mist">{t("eta")}</dt>
                    <dd className="text-gold-light">{r.etaText}</dd>
                  </div>
                </dl>
                {r.notes && <p className="mt-3 border-t border-line pt-3 text-xs text-cream/70">{r.notes}</p>}
              </li>
            ))}
          </ul>

          {/* Larger screens: table */}
          <div className="hidden overflow-hidden rounded-2xl border border-line md:block">
            <table className="w-full text-sm">
              <thead className="bg-panel text-left text-xs text-mist">
                <tr>
                  <th scope="col" className="p-4 font-medium">{t("vessel")}</th>
                  <th scope="col" className="p-4 font-medium">{t("from")}</th>
                  <th scope="col" className="p-4 font-medium">{t("departure")}</th>
                  <th scope="col" className="p-4 font-medium">{t("eta")}</th>
                  <th scope="col" className="p-4 font-medium">{t("statusLabel")}</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id} className="border-t border-line">
                    <td className="p-4">
                      <span className="font-medium text-cream">{r.vessel}</span>
                      {r.notes && <span className="mt-1 block text-xs text-mist">{r.notes}</span>}
                    </td>
                    <td className="p-4">{r.port}</td>
                    <td className="p-4 whitespace-nowrap">{r.departureText}</td>
                    <td className="p-4 whitespace-nowrap text-gold-light">{r.etaText}</td>
                    <td className="p-4"><Badge s={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
