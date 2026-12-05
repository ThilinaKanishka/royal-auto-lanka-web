"use client";

/* eslint-disable @next/next/no-img-element -- preview of an uploaded image */

import { useEffect, useRef, useState } from "react";
import { uploadImageToMedia } from "@/lib/admin/upload";
import { IconImage, IconTrash, IconUpload } from "./icons";

/**
 * One image (e.g. an article cover): compressed in the browser and uploaded to
 * the media bucket. Submitted as a hidden input with the public URL.
 */
export default function ImageField({
  name,
  label,
  folder,
  defaultValue,
  required,
  error,
  hint,
  aspect = "aspect-[16/9]",
  onBusyChange,
  onChange,
}: {
  name: string;
  label: string;
  folder: string;
  defaultValue?: string | null;
  required?: boolean;
  error?: string;
  hint?: string;
  aspect?: string;
  onBusyChange?: (busy: boolean) => void;
  /** Called with the new URL ("" when removed) */
  onChange?: (url: string) => void;
}) {
  const [url, setUrlState] = useState(defaultValue ?? "");
  const setUrl = (next: string) => {
    setUrlState(next);
    onChange?.(next);
  };
  const [busy, setBusy] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Report upload state; the callback may change on every render, so keep it in a ref
  const busyCallback = useRef(onBusyChange);
  useEffect(() => {
    busyCallback.current = onBusyChange;
  });
  useEffect(() => busyCallback.current?.(busy), [busy]);

  async function choose(file: File) {
    setUploadError("");
    setBusy(true);
    try {
      setUrl(await uploadImageToMedia(file, folder));
    } catch (e) {
      setUploadError((e as Error).message || "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  const shownError = uploadError || error;

  return (
    <div>
      <p className="mb-1.5 text-sm text-mist">
        {label}
        {required && <span className="text-gold"> *</span>}
      </p>
      <input type="hidden" name={name} value={url} />
      <div className={`relative ${aspect} w-full max-w-xl overflow-hidden rounded-xl border-2 ${url ? "border-line" : "border-dashed"} ${shownError ? "border-red-400/60" : "border-line"} bg-ink`}>
        {url ? (
          <>
            <img src={url} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-end gap-2 bg-linear-to-t from-ink/90 to-transparent p-2 pt-8">
              <button type="button" onClick={() => inputRef.current?.click()} className="flex items-center gap-1.5 rounded-full bg-ink/80 px-3 py-1.5 text-xs text-cream hover:text-gold-light">
                <IconUpload width={14} height={14} /> Replace
              </button>
              <button type="button" onClick={() => setUrl("")} aria-label="Remove image" className="grid h-8 w-8 place-items-center rounded-full bg-ink/80 text-red-200">
                <IconTrash width={15} height={15} />
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-cream/70 hover:text-cream"
          >
            <IconImage width={28} height={28} />
            Choose image
          </button>
        )}
        {busy && (
          <span className="absolute inset-0 grid place-items-center bg-ink/60">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-cream/30 border-t-gold" />
          </span>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) choose(file);
          e.target.value = "";
        }}
      />
      {shownError ? <p className="mt-1.5 text-sm text-red-300">{shownError}</p> : hint ? <p className="mt-1.5 text-xs text-mist">{hint}</p> : null}
    </div>
  );
}
