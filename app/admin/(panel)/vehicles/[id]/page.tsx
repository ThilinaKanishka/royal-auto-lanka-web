import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { getBatteryCheckForAdmin, getInspectionForAdmin, getVehicleForAdmin } from "@/lib/admin/vehicles";
import { toLocalized } from "@/lib/i18n-content";
import VehicleForm from "@/components/admin/VehicleForm";
import InspectionForm from "@/components/admin/InspectionForm";
import BatteryForm from "@/components/admin/BatteryForm";
import ReelMaker from "@/components/admin/reels/ReelMaker";
import { listReelMusic } from "@/lib/admin/reel-music";
import { reelTexts } from "@/lib/reels/text";

export const metadata: Metadata = { title: "Edit vehicle" };

export default async function EditVehiclePage({ params }: PageProps<"/admin/vehicles/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const v = await getVehicleForAdmin(id);
  if (!v) notFound();
  const inspection = await getInspectionForAdmin(v.id);
  const hasBattery = v.fuel === "hybrid" || v.fuel === "electric";
  const battery = hasBattery ? await getBatteryCheckForAdmin(v.id) : null;
  const music = await listReelMusic();

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="mb-5 font-display text-2xl tracking-[0.06em] uppercase sm:text-3xl">Edit vehicle</h1>
      <VehicleForm
        key={v.updated_at}
        folder={`vehicles/${v.id}`}
        initial={{
          id: v.id,
          slug: v.slug,
          brand: v.brand,
          model: v.model,
          manufacture_year: v.manufacture_year,
          registration_year: v.registration_year,
          mileage_km: v.mileage_km,
          engine_cc: v.engine_cc,
          fuel_economy_kmpl: v.fuel_economy_kmpl === null ? null : Number(v.fuel_economy_kmpl),
          fuel: v.fuel,
          transmission: v.transmission,
          colour: toLocalized(v.colour),
          owners: v.owners,
          price: Number(v.price),
          negotiable: v.negotiable,
          sold: v.sold,
          featured: v.featured,
          published: v.published,
          added_date: v.added_date,
          images: v.images,
          description: toLocalized(v.description),
          condition_notes: toLocalized(v.condition_notes),
        }}
      />

      {/* Separate form: saving the inspection doesn't touch the vehicle details */}
      <section id="inspection" className="mt-10 scroll-mt-24 rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Royal Certified inspection</h2>
        <p className="mt-2 mb-5 text-sm text-mist">
          Fill in every item, the inspector and the date. The badge and the public report appear when the inspection is complete.
        </p>
        <InspectionForm key={inspection.updatedAt ?? "new"} initial={inspection} folder={`vehicles/${v.id}/inspection`} />
      </section>

      {hasBattery && (
        <section id="battery" className="mt-8 scroll-mt-24 rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
          <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Battery health ({v.fuel === "electric" ? "electric" : "hybrid"})</h2>
          <p className="mt-2 mb-5 text-sm text-mist">Shown on the vehicle page as a “Battery health” card with a gauge.</p>
          <BatteryForm key={battery?.updatedAt ?? "new"} vehicleId={v.id} fuel={v.fuel === "electric" ? "electric" : "hybrid"} initial={battery} folder={`vehicles/${v.id}/battery`} />
        </section>
      )}

      <section id="reel" className="mt-8 scroll-mt-24 rounded-2xl border border-line bg-panel/50 p-4 sm:p-6">
        <h2 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">Social media reel</h2>
        <p className="mt-2 mb-5 text-sm text-mist">
          Uses the saved details and photos (save the vehicle first if you changed them). Nothing is uploaded: the video is made and downloaded in this browser.
        </p>
        <ReelMaker key={v.updated_at} slug={v.slug} photos={v.images} texts={reelTexts(v)} music={music.tracks} musicError={music.error} />
      </section>
    </div>
  );
}
