import Link from "next/link";
import { addDays, sriLankaToday, upcomingRun, type ThemeRow } from "@/lib/themes";

const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/**
 * Vesak, Poson and other themes that do not repeat yearly follow the moon,
 * so their dates must be set every year. Shown on the dashboard when the
 * dates have passed, or when the theme is coming up in the next 4 months.
 */
export default function ThemeDateReminder({ themes }: { themes: ThemeRow[] }) {
  const today = sriLankaToday();
  const soon = addDays(today, 120);
  const items = themes
    .filter((t) => !t.repeat_yearly && t.kind !== "banner")
    .map((t) => ({ t, next: upcomingRun({ start: t.start_date, end: t.end_date, repeatYearly: false }, today) }))
    .filter(({ next }) => !next || next.start <= soon);
  if (!items.length) return null;

  return (
    <section className="mt-6 rounded-2xl border border-amber-400/30 bg-amber-400/5 p-4 sm:p-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-medium">Seasonal themes: check this year’s dates</h2>
        <Link href="/admin/themes" className="text-sm text-gold hover:text-gold-light">Open seasonal themes →</Link>
      </div>
      <p className="mb-3 text-sm text-mist">Vesak and Poson follow the full moon, so their dates change every year. Check them against this year’s poya calendar.</p>
      <ul className="space-y-1.5 text-sm">
        {items.map(({ t, next }) => (
          <li key={t.id}>
            <strong>{t.name}:</strong>{" "}
            {next ? (
              <span className="text-cream/85">set to {fmt(next.start)} – {fmt(next.end)}{t.enabled ? "" : " (switched off)"}.</span>
            ) : (
              <span className="text-amber-200">the dates ({fmt(t.end_date)}) have passed. Set this year’s dates.</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
