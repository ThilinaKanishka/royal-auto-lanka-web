/**
 * One-time import of the sample vehicles in data/vehicles.json into the
 * Supabase "vehicles" table. Photos in public/vehicles/<slug>/ are uploaded to
 * Supabase Storage so they can be managed (and deleted) from the admin panel.
 *
 *   npm run import:vehicles
 *
 * Safe to run more than once: vehicles are matched by slug and updated.
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env.local");
} catch {
  // variables may come from the shell instead
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });
const BUCKET = "media";

type JsonVehicle = {
  slug: string;
  brand: string;
  model: string;
  manufactureYear: number;
  registrationYear: number | null;
  mileageKm: number;
  engineCc: number | null;
  fuel: string;
  transmission: string;
  colour: Record<string, string>;
  owners: number;
  price: number;
  negotiable: boolean;
  sold: boolean;
  addedDate: string;
  images: string[];
  conditionNotes: Record<string, string>;
  description: Record<string, string>;
};

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

async function uploadImage(slug: string, localSrc: string, index: number): Promise<string> {
  if (/^https?:\/\//.test(localSrc)) return localSrc;
  const file = path.join(process.cwd(), "public", localSrc);
  const ext = path.extname(file).toLowerCase();
  const storagePath = `vehicles/${slug}/${index + 1}${ext}`;
  const body = await readFile(file);
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, body, { contentType: CONTENT_TYPES[ext] ?? "image/jpeg", upsert: true });
  if (error) throw new Error(`Upload failed for ${localSrc}: ${error.message}`);
  return supabase.storage.from(BUCKET).getPublicUrl(storagePath).data.publicUrl;
}

async function main() {
  const raw = await readFile(path.join(process.cwd(), "data", "vehicles.json"), "utf8");
  const vehicles = JSON.parse(raw) as JsonVehicle[];
  console.log(`Importing ${vehicles.length} vehicles into ${url} …`);

  for (const v of vehicles) {
    const images: string[] = [];
    for (const [i, src] of v.images.entries()) {
      try {
        images.push(await uploadImage(v.slug, src, i));
      } catch (e) {
        console.warn(`  ! ${(e as Error).message} — keeping the local path`);
        images.push(src);
      }
    }

    const row = {
      slug: v.slug,
      brand: v.brand,
      model: v.model,
      manufacture_year: v.manufactureYear,
      registration_year: v.registrationYear,
      mileage_km: v.mileageKm,
      engine_cc: v.engineCc,
      fuel: v.fuel,
      transmission: v.transmission,
      colour: v.colour,
      owners: v.owners,
      price: v.price,
      negotiable: v.negotiable,
      sold: v.sold,
      featured: false,
      published: true,
      added_date: v.addedDate,
      images,
      condition_notes: v.conditionNotes,
      description: v.description,
    };

    const { error } = await supabase.from("vehicles").upsert(row, { onConflict: "slug" });
    if (error) {
      console.error(`  ✗ ${v.slug}: ${error.message}`);
      process.exitCode = 1;
    } else {
      console.log(`  ✓ ${v.slug} (${images.length} photos)`);
    }
  }
  console.log("Done. Open the website — the vehicles now come from the database.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
