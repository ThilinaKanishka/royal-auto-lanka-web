import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { listReelMusic } from "@/lib/admin/reel-music";
import MusicLibrary from "@/components/admin/reels/MusicLibrary";
import { Notice, PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Reel music" };

export default async function ReelMusicPage() {
  await requireAdmin();
  const { tracks, error } = await listReelMusic();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Reel music" />
      {error && <Notice tone="error">Could not load the music list: {error}. Has the reel_music migration been applied?</Notice>}
      <p className="mb-4 text-sm text-mist">
        Background music for the social media reels (Vehicles › Edit vehicle › Social media reel). Pick a track there when you make a reel.
      </p>
      <MusicLibrary tracks={tracks} />
    </div>
  );
}
