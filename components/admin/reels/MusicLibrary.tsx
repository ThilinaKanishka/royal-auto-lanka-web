"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { REEL_MUSIC_ACCEPT, REEL_MUSIC_BUCKET, REEL_MUSIC_MAX_BYTES, titleFromFileName, type ReelMusic } from "@/lib/reels/music";
import { addReelMusic, deleteReelMusic, renameReelMusic } from "@/app/admin/actions/reel-music";
import { EmptyState } from "../ui";
import { IconEdit, IconTrash, IconUpload } from "../icons";

const EXT = /\.(mp3|m4a|aac|ogg|wav|webm|flac)$/i;

export default function MusicLibrary({ tracks }: { tracks: ReelMusic[] }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setMessage(null);
    const supabase = createBrowserSupabase();
    let added = 0;
    for (const file of [...files]) {
      if (!file.type.startsWith("audio/") && !EXT.test(file.name)) {
        setMessage({ ok: false, text: `${file.name}: not an audio file.` });
        continue;
      }
      if (file.size > REEL_MUSIC_MAX_BYTES) {
        setMessage({ ok: false, text: `${file.name}: larger than 20 MB.` });
        continue;
      }
      setUploading(file.name);
      const ext = (file.name.match(EXT)?.[1] ?? "mp3").toLowerCase();
      const path = `tracks/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from(REEL_MUSIC_BUCKET)
        .upload(path, file, { contentType: file.type || "audio/mpeg", cacheControl: "31536000", upsert: false });
      if (error) {
        setMessage({ ok: false, text: `${file.name}: ${error.message}` });
        continue;
      }
      const r = await addReelMusic(titleFromFileName(file.name), path);
      if (!r.ok) setMessage({ ok: false, text: `${file.name}: ${r.message}` });
      else added++;
    }
    setUploading(null);
    if (inputRef.current) inputRef.current.value = "";
    if (added) {
      setMessage((m) => m ?? { ok: true, text: added === 1 ? "Track added." : `${added} tracks added.` });
      router.refresh();
    }
  }

  function rename(t: ReelMusic) {
    const title = prompt("Track title", t.title);
    if (title === null || title.trim() === t.title) return;
    startTransition(async () => {
      const r = await renameReelMusic(t.id, title);
      setMessage(r.ok ? null : { ok: false, text: r.message ?? "Could not rename" });
      router.refresh();
    });
  }

  function remove(t: ReelMusic) {
    if (!confirm(`Delete “${t.title}”?`)) return;
    startTransition(async () => {
      const r = await deleteReelMusic(t.id);
      setMessage(r.ok ? { ok: true, text: "Track deleted." } : { ok: false, text: r.message ?? "Could not delete" });
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-dashed border-line p-5 text-center">
        <input ref={inputRef} type="file" accept={REEL_MUSIC_ACCEPT} multiple className="sr-only" id="reel-music-file" onChange={(e) => upload(e.target.files)} />
        <label htmlFor="reel-music-file" className={`btn btn-gold min-h-11 cursor-pointer px-6 ${uploading ? "pointer-events-none opacity-60" : ""}`}>
          <IconUpload /> <span className="btn-label">{uploading ? `Uploading ${uploading}…` : "Upload music"}</span>
        </label>
        <p className="mt-2 text-xs text-mist">MP3, M4A, AAC, OGG, WAV or FLAC, up to 20 MB each. Only use music you have the right to use (royalty-free).</p>
      </div>

      {message && (
        <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${message.ok ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200" : "border-red-400/30 bg-red-500/10 text-red-200"}`}>
          {message.text}
        </p>
      )}

      {tracks.length === 0 ? (
        <EmptyState>No music yet. Reels can be made without music too.</EmptyState>
      ) : (
        <ul className={`divide-y divide-line rounded-2xl border border-line bg-panel/50 ${pending ? "opacity-70" : ""}`}>
          {tracks.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
              <p className="min-w-0 flex-1 truncate font-medium">{t.title}</p>
              <audio controls preload="none" src={t.url} className="h-9 w-full sm:w-64" />
              <div className="flex gap-1">
                <button type="button" onClick={() => rename(t)} className="btn btn-ghost min-h-10 px-3" aria-label={`Rename ${t.title}`}>
                  <IconEdit />
                </button>
                <button type="button" onClick={() => remove(t)} className="btn btn-ghost min-h-10 px-3" aria-label={`Delete ${t.title}`}>
                  <IconTrash />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
