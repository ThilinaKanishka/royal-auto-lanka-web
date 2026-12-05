"use client";

import { createBrowserSupabase } from "@/lib/supabase/browser";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { compressImage, extensionFor } from "./compress-image";

const MAX_INPUT_BYTES = 30 * 1024 * 1024;

/**
 * Compresses an image in the browser and uploads it to the public media bucket
 * (admins only, enforced by Storage policies). Returns the public URL.
 */
export async function uploadImageToMedia(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file");
  if (file.size > MAX_INPUT_BYTES) throw new Error("File is larger than 30 MB");
  const blob = await compressImage(file);
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensionFor(blob)}`;
  const supabase = createBrowserSupabase();
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, blob, { contentType: blob.type || "image/jpeg", cacheControl: "31536000", upsert: false });
  if (error) throw new Error(error.message);
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}
