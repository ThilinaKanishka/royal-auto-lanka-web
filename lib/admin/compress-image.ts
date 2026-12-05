/**
 * Resizes and compresses a photo in the browser before upload, so phone photos
 * (often 4–8 MB) become ~200–400 KB WebP files. Keeps the orientation from EXIF.
 */
export async function compressImage(file: File, maxSize = 1920, quality = 0.82): Promise<Blob> {
  const source = await loadImage(file);
  const scale = Math.min(1, maxSize / Math.max(source.width, source.height));
  const width = Math.round(source.width * scale);
  const height = Math.round(source.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source.image, 0, 0, width, height);
  if ("close" in source.image) source.image.close();

  const toBlob = (type: string, q: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, q));
  let blob = await toBlob("image/webp", quality);
  // Older Safari cannot encode WebP and silently returns PNG: use JPEG instead
  if (!blob || blob.type !== "image/webp") blob = await toBlob("image/jpeg", 0.85);
  if (!blob) return file;
  // Never make a small, already-compressed file bigger
  return blob.size < file.size ? blob : file;
}

async function loadImage(file: File): Promise<{ image: ImageBitmap | HTMLImageElement; width: number; height: number }> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { image: bitmap, width: bitmap.width, height: bitmap.height };
  } catch {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
      await img.decode();
      return { image: img, width: img.naturalWidth, height: img.naturalHeight };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export function extensionFor(blob: Blob) {
  return blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
}
