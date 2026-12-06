"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { compressImage, extensionFor } from "@/lib/admin/compress-image";
import type { FormErrorCode } from "@/lib/requests";
import { Close, Upload } from "@/components/ui/icons";

type Photo = { id: string; file: File; url: string };

/** Total size the server accepts for one form (hosting limit is 4.5 MB). */
const MAX_TOTAL = 4 * 1024 * 1024;

/**
 * Pick up to `max` photos. Each one is resized and compressed in the browser
 * (phone photos become ~200–400 KB) before the form is sent.
 */
export default function PhotoPicker({
  id,
  max,
  error,
  onChange,
}: {
  id: string;
  max: number;
  error?: FormErrorCode;
  onChange: (files: File[]) => void;
}) {
  const t = useTranslations("forms");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);

  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);

  function update(next: Photo[]) {
    setPhotos(next);
    onChange(next.map((p) => p.file));
  }

  async function add(list: FileList | null) {
    if (!list?.length) return;
    setNotice(null);
    const room = max - photos.length;
    const chosen = [...list].filter((f) => f.type.startsWith("image/")).slice(0, room);
    if (list.length > room) setNotice(t("photosLimit", { max }));
    if (!chosen.length) return;
    setBusy(true);
    const added: Photo[] = [];
    for (const file of chosen) {
      try {
        // Smaller when many photos are sent, so the form stays under the size limit
        const blob = await compressImage(file, max > 4 ? 1400 : 1800, 0.78);
        const ext = extensionFor(blob);
        const type = blob.type === "image/webp" || blob.type === "image/png" ? blob.type : "image/jpeg";
        const out = new File([blob], `photo.${ext}`, { type });
        const url = URL.createObjectURL(out);
        urls.current.push(url);
        added.push({ id: crypto.randomUUID(), file: out, url });
      } catch {
        setNotice(t("photoUnreadable"));
      }
    }
    let next = [...photos, ...added];
    while (next.reduce((s, p) => s + p.file.size, 0) > MAX_TOTAL && next.length > photos.length) {
      next = next.slice(0, -1);
      setNotice(t("photosTooBig"));
    }
    update(next);
    setBusy(false);
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {photos.map((p, i) => (
          <div key={p.id} className="relative aspect-[4/3] overflow-hidden rounded-lg border border-line bg-ink">
            {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a file that isn't uploaded yet */}
            <img src={p.url} alt={t("photoN", { n: i + 1 })} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => update(photos.filter((x) => x.id !== p.id))}
              aria-label={t("removePhoto", { n: i + 1 })}
              className="absolute top-1 right-1 grid h-8 w-8 place-items-center rounded-full bg-ink/80 text-cream hover:bg-red-500/80"
            >
              <Close width={16} height={16} />
            </button>
          </div>
        ))}
        {photos.length < max && (
          <label
            htmlFor={id}
            className={`flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-2 text-center text-xs transition-colors hover:border-gold hover:text-cream ${
              error ? "border-red-400/70 text-red-200" : "border-line text-mist"
            }`}
          >
            <Upload width={22} height={22} />
            {busy ? t("compressing") : t("addPhotos")}
          </label>
        )}
      </div>
      <input
        ref={input}
        id={id}
        type="file"
        accept="image/*"
        multiple
        disabled={busy}
        onChange={(e) => add(e.target.files)}
        className="sr-only"
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="mt-1.5 text-xs text-mist">
        {t("photosCount", { count: photos.length, max })}
      </p>
      {notice && <p className="mt-1 text-xs text-gold-light">{notice}</p>}
    </div>
  );
}
