import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { daysInStock, listVehiclesForAdmin } from "@/lib/admin/vehicles";
import { formatNumber } from "@/lib/vehicles";
import { IconPlus } from "@/components/admin/icons";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  await requireAdmin();
  const vehicles = await listVehiclesForAdmin();

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const available = vehicles.filter((v) => !v.sold && v.published);
  const cards = [
    { label: "Available vehicles", value: available.length, href: "/admin/vehicles?filter=available" },
    { label: "Sold this month", value: vehicles.filter((v) => v.sold && v.sold_at && new Date(v.sold_at) >= monthStart).length, href: "/admin/vehicles?filter=sold" },
    { label: "Featured", value: vehicles.filter((v) => v.featured && !v.sold).length, href: "/admin/vehicles?filter=featured" },
    { label: "Hidden (drafts)", value: vehicles.filter((v) => !v.published).length, href: "/admin/vehicles?filter=hidden" },
  ];
  const oldest = [...available].sort((a, b) => daysInStock(b) - daysInStock(a)).slice(0, 5);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">Dashboard</h1>
        <Link href="/admin/vehicles/new" className="btn btn-gold hidden sm:inline-flex">
          <IconPlus /> <span className="btn-label">Add vehicle</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="rounded-2xl border border-line bg-panel p-4 transition-colors hover:border-gold/40 sm:p-5">
            <p className="text-xs text-mist sm:text-sm">{c.label}</p>
            <p className="mt-2 font-display text-3xl text-gold-light">{c.value}</p>
          </Link>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-panel p-4 sm:p-6">
        <h2 className="mb-1 font-medium">Longest in stock</h2>
        <p className="mb-4 text-sm text-mist">Consider updating the price or photos of these vehicles.</p>
        {oldest.length === 0 ? (
          <p className="text-sm text-mist">No available vehicles yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {oldest.map((v) => (
              <li key={v.id}>
                <Link href={`/admin/vehicles/${v.id}`} className="flex items-center gap-3 py-3">
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-ink">
                    {v.images[0] && <Image src={v.images[0]} alt="" fill sizes="64px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{v.manufacture_year} {v.brand} {v.model}</p>
                    <p className="text-xs text-mist">Rs. {formatNumber(Number(v.price))}</p>
                  </div>
                  <span className="shrink-0 rounded-full border border-line px-2.5 py-1 text-xs text-cream/80">{daysInStock(v)} days</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
