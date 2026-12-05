"use client";

/* eslint-disable @next/next/no-img-element -- previews of local files (blob: URLs) */

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import {
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { compressImage, extensionFor } from "@/lib/admin/compress-image";
import { IconGrip, IconImage, IconStar, IconTrash, IconUpload } from "./icons";

type Photo = {
  key: string;
  /** public URL once uploaded, blob: URL while uploading */
  src: string;
  url?: string;
  status: "uploading" | "done" | "error";
  error?: string;
};

type Props = {
  /** Submitted as a JSON array of public URLs in display order */
  name: string;
  /** Storage folder, e.g. "vehicles/<id>" */
  folder: string;
  defaultValue: string[];
  max?: number;
  error?: string;
  onBusyChange?: (busy: boolean) => void;
};

const MAX_INPUT_BYTES = 30 * 1024 * 1024;

export default function PhotoManager({ name, folder, defaultValue, max = 30, error, onBusyChange }: Props) {
  const [photos, setPhotos] = useState<Photo[]>(() =>
    defaultValue.map((url) => ({ key: url, src: url, url, status: "done" as const })),
  );
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const busy = photos.some((p) => p.status === "uploading");
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Phones: press and hold a photo briefly, then drag
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const update = (key: string, patch: Partial<Photo>) => setPhotos((list) => list.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const addFiles = useCallback(
    async (files: FileList | File[]) => {
      const room = max - photos.length;
      const selected = [...files].filter((f) => f.type.startsWith("image/")).slice(0, Math.max(0, room));
      if (selected.length === 0) return;

      const queued: { photo: Photo; file: File }[] = selected.map((file) => ({
        file,
        photo: { key: crypto.randomUUID(), src: URL.createObjectURL(file), status: "uploading" },
      }));
      setPhotos((list) => [...list, ...queued.map((q) => q.photo)]);

      const supabase = createBrowserSupabase();
      // Upload two at a time: fast, but gentle on a phone connection
      const queue = [...queued];
      const worker = async () => {
        for (let item = queue.shift(); item; item = queue.shift()) {
          const { photo, file } = item;
          try {
            if (file.size > MAX_INPUT_BYTES) throw new Error("File is larger than 30 MB");
            const blob = await compressImage(file);
            const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensionFor(blob)}`;
            const { error: upErr } = await supabase.storage
              .from(MEDIA_BUCKET)
              .upload(path, blob, { contentType: blob.type || "image/jpeg", cacheControl: "31536000", upsert: false });
            if (upErr) throw new Error(upErr.message);
            const url = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
            update(photo.key, { status: "done", url });
          } catch (e) {
            update(photo.key, { status: "error", error: (e as Error).message || "Upload failed" });
          }
        }
      };
      await Promise.all([worker(), worker()]);
    },
    [folder, max, photos.length],
  );

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setPhotos((list) => {
      const from = list.findIndex((p) => p.key === active.id);
      const to = list.findIndex((p) => p.key === over.id);
      return arrayMove(list, from, to);
    });
  }

  const makeCover = (key: string) =>
    setPhotos((list) => {
      const i = list.findIndex((p) => p.key === key);
      return i <= 0 ? list : arrayMove(list, i, 0);
    });

  const remove = (key: string) => setPhotos((list) => list.filter((p) => p.key !== key));

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  const urls = photos.filter((p) => p.status === "done" && p.url).map((p) => p.url!);

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(urls)} />
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm text-mist">
          Photos <span className="text-gold">*</span> <span className="text-xs">({photos.length}/{max})</span>
        </p>
        {photos.length > 1 && <p className="text-xs text-mist">Hold &amp; drag to reorder · first = cover</p>}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={photos.map((p) => p.key)} strategy={rectSortingStrategy}>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((p, i) => (
              <SortablePhoto key={p.key} photo={p} index={i} onCover={() => makeCover(p.key)} onRemove={() => remove(p.key)} />
            ))}
            {photos.length < max && (
              <li>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={onDrop}
                  className={`flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed text-sm transition-colors ${
                    dragOver ? "border-gold bg-gold/10 text-gold-light" : error ? "border-red-400/60 text-red-200" : "border-line text-cream/70 hover:border-gold/60 hover:text-cream"
                  }`}
                >
                  {photos.length === 0 ? <IconImage width={26} height={26} /> : <IconUpload width={22} height={22} />}
                  Add photos
                </button>
              </li>
            )}
          </ul>
        </SortableContext>
      </DndContext>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      {error && <p className="mt-2 text-sm text-red-300">{error}</p>}
      {busy && <p className="mt-2 text-xs text-gold-light">Compressing and uploading… please wait before saving.</p>}
    </div>
  );
}

function SortablePhoto({ photo, index, onCover, onRemove }: { photo: Photo; index: number; onCover: () => void; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: photo.key });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined }}
      className={`group relative aspect-[4/3] touch-manipulation overflow-hidden rounded-xl border bg-ink ${
        index === 0 ? "border-gold" : "border-line"
      } ${isDragging ? "scale-105 shadow-2xl shadow-black/60" : ""}`}
    >
      <div {...attributes} {...listeners} className="absolute inset-0 cursor-grab select-none active:cursor-grabbing" aria-label={`Photo ${index + 1}. Drag to reorder`}>
        <img src={photo.src} alt="" draggable={false} className={`h-full w-full object-cover ${photo.status !== "done" ? "opacity-50" : ""}`} />
      </div>

      {index === 0 && (
        <span className="pointer-events-none absolute top-1.5 left-1.5 rounded-full bg-gold px-2 py-0.5 text-[0.65rem] font-semibold text-ink uppercase">Cover</span>
      )}
      <span className="pointer-events-none absolute top-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-full bg-ink/70 text-cream/80">
        <IconGrip width={16} height={16} />
      </span>

      {photo.status === "uploading" && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center">
          <span className="h-8 w-8 animate-spin rounded-full border-2 border-cream/30 border-t-gold" />
        </span>
      )}
      {photo.status === "error" && (
        <span className="absolute inset-x-0 top-1/3 px-2 text-center text-xs text-red-200">{photo.error}</span>
      )}

      <div className="absolute inset-x-0 bottom-0 flex justify-between bg-linear-to-t from-ink/90 to-transparent p-1.5 pt-6">
        {index !== 0 && photo.status === "done" ? (
          <button type="button" onClick={onCover} className="flex items-center gap-1 rounded-full bg-ink/80 px-2 py-1 text-[0.7rem] text-cream hover:text-gold-light">
            <IconStar width={13} height={13} /> Cover
          </button>
        ) : (
          <span />
        )}
        <button type="button" onClick={onRemove} aria-label="Remove photo" className="grid h-7 w-7 place-items-center rounded-full bg-ink/80 text-red-200 hover:text-red-100">
          <IconTrash width={15} height={15} />
        </button>
      </div>
    </li>
  );
}
