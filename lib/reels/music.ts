/** Background music for auto reels (bucket and table from the reel_music migration). */
export const REEL_MUSIC_BUCKET = "reel-music";

export const REEL_MUSIC_MAX_BYTES = 20 * 1024 * 1024;

export const REEL_MUSIC_ACCEPT = "audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,audio/wav,audio/x-wav,audio/webm,audio/flac,.mp3,.m4a,.aac,.ogg,.wav,.webm,.flac";

export type ReelMusic = { id: string; title: string; path: string; url: string; createdAt: string };

export type ReelMusicRow = { id: string; title: string; path: string; created_at: string };

/** "My Track (final).mp3" -> "My Track (final)" */
export function titleFromFileName(name: string) {
  return name.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_]+/g, " ").trim().slice(0, 80) || "Untitled";
}
