import { siteConfig } from "@/config/site";

/** Full URL for an image stored either in Supabase Storage (already absolute) or in /public. */
export function absoluteImageUrl(src: string) {
  return /^https?:\/\//.test(src) ? src : `${siteConfig.url}${src.startsWith("/") ? "" : "/"}${src}`;
}
