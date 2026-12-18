"use client";

/* eslint-disable @next/next/no-img-element -- small admin thumbnails */

import { useState, useTransition } from "react";
import Link from "next/link";
import { deleteStory, setStoryPublished } from "@/app/admin/actions/stories";
import type { CustomerStory } from "@/lib/stories";

export default function StoryAdminList({ stories }: { stories: CustomerStory[] }) {
  const [busy, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (stories.length === 0) {
    return <p className="rounded-2xl border border-dashed border-line p-10 text-center text-mist">No stories yet. Add your first delivered customer.</p>;
  }
  return (
    <div className="space-y-3">
      {error && <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</p>}
      <ul className="space-y-3">
        {stories.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-panel p-3 sm:p-4">
            <img src={s.photo} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {s.firstName}
                {s.town && <span className="text-mist"> · {s.town}</span>}
                <span className="ml-2 text-gold">{"★".repeat(s.rating)}</span>
              </p>
              <p className="truncate text-sm text-mist">{s.vehicle || "—"} · {s.deliveredOn}</p>
              <p className="mt-1 text-xs">
                {!s.permission ? (
                  <span className="text-red-300">No permission: not shown</span>
                ) : s.published ? (
                  <span className="text-emerald-300">Shown on the website</span>
                ) : (
                  <span className="text-mist">Hidden</span>
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {s.permission && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    start(async () => {
                      const r = await setStoryPublished(s.id, !s.published);
                      setError(r.ok ? null : (r.message ?? "Could not update."));
                    })
                  }
                  className="btn btn-ghost min-h-11 px-4"
                >
                  <span className="btn-label">{s.published ? "Hide" : "Show"}</span>
                </button>
              )}
              <Link href={`/admin/customers/${s.id}`} className="btn btn-ghost min-h-11 px-4">
                <span className="btn-label">Edit</span>
              </Link>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (!confirm(`Delete ${s.firstName}'s story and photo?`)) return;
                  start(async () => {
                    const r = await deleteStory(s.id);
                    setError(r.ok ? null : (r.message ?? "Could not delete."));
                  });
                }}
                className="btn btn-ghost min-h-11 px-4 text-red-300"
              >
                <span className="btn-label">Delete</span>
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
