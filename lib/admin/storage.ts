import { MEDIA_BUCKET } from "@/lib/supabase/env";

const PUBLIC_PREFIX = `/storage/v1/object/public/${MEDIA_BUCKET}/`;

/** "https://x.supabase.co/storage/v1/object/public/media/vehicles/a.webp" -> "vehicles/a.webp" */
export function storagePathFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const i = u.pathname.indexOf(PUBLIC_PREFIX);
    return i === -1 ? null : decodeURIComponent(u.pathname.slice(i + PUBLIC_PREFIX.length));
  } catch {
    return null; // a local /public path, not in storage
  }
}
