import fs from "node:fs";
import path from "node:path";
import type { FrameManifest } from "./frameSequence";

/**
 * Reads /public/frames/<name>/manifest.json at build time.
 * Returns null when that video has not been extracted yet, so the page shows
 * the animated placeholder instead (no failed network request in the browser).
 */
export function getFrameManifest(name: string): FrameManifest | null {
  try {
    const file = path.join(process.cwd(), "public", "frames", name, "manifest.json");
    const manifest = JSON.parse(fs.readFileSync(file, "utf8")) as FrameManifest;
    return manifest.frameCount > 0 ? manifest : null;
  } catch {
    return null;
  }
}
