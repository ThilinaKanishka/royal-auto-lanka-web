import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { getDashboard, SLOW_DAYS, SLOW_VIEWS_7D } from "@/lib/admin/dashboard";
import { formatNumber } from "@/lib/vehicles";
import { IconPlus } from "@/components/admin/icons";
import ColumnChart from "@/components/admin/charts/ColumnChart";
import RankedBars from "@/components/admin/charts/RankedBars";
import NeedsReview from "@/components/admin/specs/NeedsReview";
import { listNeedsReview } from "@/lib/admin/specs";
import { listThemesForAdmin } from "@/lib/admin/themes";
import ThemeDateReminder from "@/components/admin/ThemeDateReminder";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  await requireAdmin();
  const [d, review, themes] = await Promise.all([
    getDashboard(),
    listNeedsReview().catch(() => ({ items: [], models: [] })),
    listThemesForAdmin().catch(() => []),
  ]);

  const cards = [
    { label: "Available vehicles", value: d.cards.available, href: "/admin/vehicles?filter=available" },
    { label: "Sold this month", value: d.cards.soldThisMonth, href: "/admin/vehicles?filter=sold" },
    { label: "New requests", value: d.cards.newRequests, href: "/admin/inbox?status=new", alert: d.cards.newRequests > 0 },
    { label: "Upcoming test drives", value: d.cards.upcomingTestDrives, href: "/admin/test-drives" },
    { label: "Views this week", value: d.cards.viewsThisWeek, href: "/admin/vehicles" },
  ];

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">Dashboard</h1>
        <Link href="/admin/vehicles/new" className="btn btn-gold hidden sm:inline-flex">
          <IconPlus /> <span className="btn-label">Add vehicle</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className={`rounded-2xl border bg-panel p-4 transition-colors hover:border-gold/40 sm:p-5 ${c.alert ? "border-gold/40" : "border-line"}`}
          >
            <p className="text-xs text-mist sm:text-sm">{c.label}</p>
            <p className="mt-2 font-display text-3xl text-gold-light tabular-nums">{formatNumber(c.value)}</p>
          </Link>
        ))}
      </div>

      <ThemeDateReminder themes={themes} />

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <ColumnChart
          title="Vehicle views"
          unit={["view", "views"]}
          columns={d.days.map((x) => ({ day: x.day, value: x.views }))}
          empty="No views yet"
        />
        <ColumnChart
          title="Inquiries"
          unit={["inquiry", "inquiries"]}
          columns={d.days.map((x) => ({ day: x.day, value: x.inquiries }))}
          empty="No inquiries yet"
        />
      </div>
      <p className="mt-2 text-xs text-mist">
        Inquiries are WhatsApp clicks, call clicks and form submissions. Views count each visitor once per vehicle per day; bots and logged-in admins are not counted.
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <RankedBars title="Most viewed vehicles" description="Top 5, all time" items={d.topViewed} empty="No views yet." />
        <RankedBars title="Most inquiries" description="Top 5 vehicles by WhatsApp, call and form inquiries" items={d.topInquired} empty="No inquiries yet." />
        <RankedBars title="Most searched models" description="Grade comparison, vehicle comparison and fuel calculator, last 30 days" items={d.models} empty="No searches yet." />
        <RankedBars title="Most searched chassis codes" description="Manufacture year check, last 30 days" items={d.chassisCodes} empty="No searches yet." />
      </div>

      <section className="mt-6 rounded-2xl border border-line bg-panel p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-medium">
            Vehicle specs: needs review{" "}
            {review.items.length + review.models.length > 0 && <span className="ml-1 rounded-full bg-amber-400/15 px-2 py-0.5 text-xs text-amber-200">{review.items.length + review.models.length}</span>}
          </h2>
          <Link href="/admin/tools/models" className="text-sm text-gold hover:text-gold-light">
            Models & grades →
          </Link>
        </div>
        <NeedsReview items={review.items} models={review.models} />
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-panel p-4 sm:p-6">
        <h2 className="mb-1 font-medium">Slow sellers</h2>
        <p className="mb-4 text-sm text-mist">
          In stock {SLOW_DAYS}+ days with fewer than {SLOW_VIEWS_7D} views this week. Consider a new price, better photos or featuring them.
        </p>
        {d.slow.length === 0 ? (
          <p className="text-sm text-mist">None right now.</p>
        ) : (
          <ul className="divide-y divide-line">
            {d.slow.map((v) => (
              <li key={v.id}>
                <Link href={`/admin/vehicles/${v.id}`} className="flex items-center gap-3 py-3">
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-ink">
                    {v.image && <Image src={v.image} alt="" fill sizes="64px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{v.title}</p>
                    <p className="text-xs text-mist">
                      Rs. {formatNumber(v.price)} · {v.views7d} {v.views7d === 1 ? "view" : "views"} this week · {v.inquiries} {v.inquiries === 1 ? "inquiry" : "inquiries"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-amber-300/40 px-2.5 py-1 text-xs text-amber-200">{v.days} days</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
