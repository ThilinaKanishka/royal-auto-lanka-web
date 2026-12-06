"use client";

/* eslint-disable @next/next/no-img-element -- previews of local files (blob: URLs) */

import { useRef, useState, useTransition, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { DndContext, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { MEDIA_BUCKET } from "@/lib/supabase/env";
import { compressImage, extensionFor } from "@/lib/admin/compress-image";
import { saveSpecImages } from "@/app/admin/actions/specs";
import type { AdminSpecImage } from "@/lib/admin/specs";
import { CATEGORY_LABEL, IMAGE_CATEGORIES, type ImageCategory } from "@/lib/specs";
import { Notice } from "../ui";
import { IconGrip, IconImage, IconTrash, IconUpload } from "../icons";

type Item = {
  key: string;
  id: string | null;
  src: string;
  url: string | null;
  status: "uploading" | "done" | "error";
  error?: string;
  category: ImageCategory;
  credit: string;
  license: string;
};

const MAX = 40;
const MAX_INPUT_BYTES = 30 * 1024 * 1024;

/**
 * Photos of a generation or grade. Files are resized (max 1920 px) and
 * compressed to WebP in the browser before upload. Each photo has a category
 * and optional credit + licence (needed for Wikimedia Commons photos).
 */
export default function SpecImageManager({ owner, initial }: { owner: { kind: "generation" | "grade"; id: string }; initial: AdminSpecImage[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>(() => initial.map((i) => ({ key: i.id, id: i.id, src: i.url, url: i.url, status: "done", category: i.category, credit: i.credit, license: i.license })));
  const [addAs, setAddAs] = useState<ImageCategory>("exterior_front");
  const [dirty, setDirty] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const busy = items.some((i) => i.status === "uploading");

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const update = (key: string, patch: Partial<Item>) => {
    setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));
    setDirty(true);
    setMsg(null);
  };

  async function addFiles(files: FileList | File[]) {
    const room = MAX - items.length;
    const selected = [...files].filter((f) => f.type.startsWith("image/")).slice(0, Math.max(0, room));
    if (!selected.length) return;
    const queued = selected.map((file) => ({
      file,
      item: { key: crypto.randomUUID(), id: null, src: URL.createObjectURL(file), url: null, status: "uploading" as const, category: addAs, credit: "", license: "" },
    }));
    setItems((list) => [...list, ...queued.map((q) => q.item)]);
    setDirty(true);
    const supabase = createBrowserSupabase();
    const queue = [...queued];
    const worker = async () => {
      for (let q = queue.shift(); q; q = queue.shift()) {
        try {
          if (q.file.size > MAX_INPUT_BYTES) throw new Error("File is larger than 30 MB");
          const blob = await compressImage(q.file);
          const path = `specs/${owner.kind}-${owner.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensionFor(blob)}`;
          const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, { contentType: blob.type || "image/jpeg", cacheControl: "31536000", upsert: false });
          if (error) throw new Error(error.message);
          update(q.item.key, { status: "done", url: supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl });
        } catch (e) {
          update(q.item.key, { status: "error", error: (e as Error).message || "Upload failed" });
        }
      }
    };
    await Promise.all([worker(), worker()]);
  }

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setItems((list) => arrayMove(list, list.findIndex((i) => i.key === active.id), list.findIndex((i) => i.key === over.id)));
    setDirty(true);
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  function save() {
    const ready = items.filter((i) => i.status === "done" && i.url);
    start(async () => {
      const res = await saveSpecImages(
        owner,
        ready.map((i) => ({ id: i.id, url: i.url!, category: i.category, credit: i.credit, license: i.license })),
      );
      setMsg({ ok: !!res.ok, text: res.message ?? (res.ok ? "Saved." : "Could not save") });
      if (res.ok) {
        setDirty(false);
        setItems((list) => list.filter((i) => i.status === "done"));
        router.refresh();
      }
    });
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-xs text-mist">New photos are added as</span>
          <select value={addAs} onChange={(e) => setAddAs(e.target.value as ImageCategory)} className="field min-h-10 w-auto py-1.5">
            {IMAGE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABEL[c]}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={save} disabled={pending || busy || !dirty} className="btn btn-gold min-h-10 px-6 disabled:opacity-50">
          <span className="btn-label">{pending ? "Saving…" : busy ? "Uploading…" : dirty ? "Save photos" : "Saved"}</span>
        </button>
      </div>
      {msg && <Notice tone={msg.ok ? "ok" : "error"}>{msg.text}</Notice>}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={items.map((i) => i.key)} strategy={rectSortingStrategy}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, n) => (
              <SortableImage key={item.key} item={item} index={n} onChange={(patch) => update(item.key, patch)} onRemove={() => { setItems((l) => l.filter((i) => i.key !== item.key)); setDirty(true); }} />
            ))}
            {items.length < MAX && (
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
                    dragOver ? "border-gold bg-gold/10 text-gold-light" : "border-line text-cream/70 hover:border-gold/60 hover:text-cream"
                  }`}
                >
                  {items.length === 0 ? <IconImage width={26} height={26} /> : <IconUpload width={22} height={22} />}
                  Add photos
                  <span className="text-xs text-mist">or drop them here</span>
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
      <p className="mt-2 text-xs text-mist">Drag to reorder: the first exterior and first interior photo are the main ones. Credit shows under the photo on the website.</p>
    </div>
  );
}

function SortableImage({ item, index, onChange, onRemove }: { item: Item; index: number; onChange: (patch: Partial<Item>) => void; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.key });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : undefined }}
      className={`overflow-hidden rounded-xl border border-line bg-panel ${isDragging ? "shadow-2xl shadow-black/60" : ""}`}
    >
      <div className="relative aspect-[4/3] bg-ink">
        <div {...attributes} {...listeners} className="absolute inset-0 cursor-grab touch-manipulation select-none active:cursor-grabbing" aria-label={`Photo ${index + 1}. Drag to reorder`}>
          <img src={item.src} alt="" draggable={false} className={`h-full w-full object-cover ${item.status !== "done" ? "opacity-50" : ""}`} />
        </div>
        <span className="pointer-events-none absolute top-1.5 left-1.5 rounded-full bg-ink/80 px-2 py-0.5 text-[0.65rem] text-cream">{index + 1}</span>
        <span className="pointer-events-none absolute top-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-full bg-ink/70 text-cream/80">
          <IconGrip width={16} height={16} />
        </span>
        {item.status === "uploading" && (
          <span className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-cream/30 border-t-gold" />
          </span>
        )}
        {item.status === "error" && <span className="absolute inset-x-0 top-1/3 px-2 text-center text-xs text-red-200">{item.error}</span>}
        <button type="button" onClick={onRemove} aria-label="Remove photo" className="absolute right-1.5 bottom-1.5 grid h-8 w-8 place-items-center rounded-full bg-ink/80 text-red-200 hover:text-red-100">
          <IconTrash width={15} height={15} />
        </button>
      </div>
      <div className="space-y-1.5 p-2">
        <select value={item.category} onChange={(e) => onChange({ category: e.target.value as ImageCategory })} aria-label="Category" className="field min-h-9 py-1 text-sm">
          {IMAGE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABEL[c]}
            </option>
          ))}
        </select>
        <input value={item.credit} onChange={(e) => onChange({ credit: e.target.value })} maxLength={300} placeholder="Credit (optional), e.g. Photo: J. Doe / Wikimedia Commons" aria-label="Credit" className="field min-h-9 py-1 text-xs" />
        <input value={item.license} onChange={(e) => onChange({ license: e.target.value })} maxLength={120} placeholder="Licence (optional), e.g. CC BY-SA 4.0" aria-label="Licence" className="field min-h-9 py-1 text-xs" />
      </div>
    </li>
  );
}
