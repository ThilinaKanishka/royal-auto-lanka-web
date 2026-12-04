#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# Royal Auto Lanka — scroll-video frame extractor
#
# Converts every video in public/videos (except the logo intro) into an
# optimised WebP image sequence that the site draws on a <canvas> as you scroll.
#
#   public/videos/hero.mp4      ->  public/frames/hero/desktop/0001.webp ...
#                                   public/frames/hero/mobile/0001.webp ...
#                                   public/frames/hero/manifest.json
#
# Usage:   npm run frames                 (all videos)
#          bash scripts/extract-frames.sh showroom   (just one video)
#
# Uses `ffmpeg` from your PATH if installed, otherwise the copy that ships
# with the `ffmpeg-static` npm package (installed by `npm install`).
#
# Tuning (environment variables):
#   FPS=24            frames per second to keep (fewer = lighter, less smooth)
#   DESKTOP_WIDTH=1280   max width of desktop frames
#   MOBILE_WIDTH=720     max width of mobile frames
#   QUALITY=62        WebP quality 0-100
# -----------------------------------------------------------------------------
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VIDEO_DIR="$ROOT/public/videos"
FRAMES_DIR="$ROOT/public/frames"

FPS="${FPS:-24}"
DESKTOP_WIDTH="${DESKTOP_WIDTH:-1280}"
MOBILE_WIDTH="${MOBILE_WIDTH:-720}"
QUALITY="${QUALITY:-62}"

# Videos that are NOT scroll sequences
SKIP_PATTERN='^logo-intro'

# ---- locate ffmpeg ----------------------------------------------------------
if command -v ffmpeg >/dev/null 2>&1; then
  FFMPEG="ffmpeg"
elif FFMPEG="$(cd "$ROOT" && node -p "require('ffmpeg-static')" 2>/dev/null)" && [ -x "$FFMPEG" ]; then
  :
else
  echo "✗ ffmpeg not found. Run 'npm install' (installs ffmpeg-static) or install ffmpeg." >&2
  exit 1
fi
echo "Using ffmpeg: $FFMPEG"

extract() {
  local src="$1"
  local file name out
  file="$(basename "$src")"
  name="${file%.*}"
  out="$FRAMES_DIR/$name"

  echo ""
  echo "▶ $file  →  public/frames/$name/"
  rm -rf "$out"
  mkdir -p "$out/desktop" "$out/mobile"

  # Desktop: up to DESKTOP_WIDTH wide (never upscaled)
  "$FFMPEG" -hide_banner -loglevel error -y -i "$src" -an \
    -vf "fps=$FPS,scale='min($DESKTOP_WIDTH,iw)':-2:flags=lanczos" \
    -c:v libwebp -quality "$QUALITY" -compression_level 6 -preset photo \
    "$out/desktop/%04d.webp"

  # Mobile: lower resolution for phones
  "$FFMPEG" -hide_banner -loglevel error -y -i "$src" -an \
    -vf "fps=$FPS,scale='min($MOBILE_WIDTH,iw)':-2:flags=lanczos" \
    -c:v libwebp -quality "$((QUALITY - 4))" -compression_level 6 -preset photo \
    "$out/mobile/%04d.webp"

  local count
  count="$(find "$out/desktop" -name '*.webp' | wc -l | tr -d ' ')"

  # Read frame dimensions from the first frame of each set
  dims() {
    "$FFMPEG" -hide_banner -i "$1" 2>&1 | grep -oE '[0-9]{2,5}x[0-9]{2,5}' | head -1 || true
  }
  local dd md
  dd="$(dims "$out/desktop/0001.webp")"
  md="$(dims "$out/mobile/0001.webp")"

  cat > "$out/manifest.json" <<JSON
{
  "name": "$name",
  "version": "$(date +%s)",
  "frameCount": $count,
  "fps": $FPS,
  "desktop": { "width": ${dd%x*}, "height": ${dd#*x} },
  "mobile": { "width": ${md%x*}, "height": ${md#*x} }
}
JSON

  local size
  size="$(du -sh "$out" | cut -f1)"
  echo "  ✓ $count frames  (desktop ${dd}, mobile ${md})  total $size"
}

shopt -s nullglob nocaseglob
found=0
for src in "$VIDEO_DIR"/*.mp4 "$VIDEO_DIR"/*.mov "$VIDEO_DIR"/*.webm "$VIDEO_DIR"/*.m4v; do
  file="$(basename "$src")"
  name="${file%.*}"
  [[ "$name" =~ $SKIP_PATTERN ]] && continue
  [[ "$name" == *-web ]] && continue
  # optional filter: only process the named video
  if [ "$#" -gt 0 ] && [ "$1" != "$name" ]; then continue; fi
  extract "$src"
  found=1
done

if [ "$found" -eq 0 ]; then
  echo "No videos found in public/videos (hero.mp4, showroom.mp4 …)."
  exit 0
fi
echo ""
echo "Done. Restart 'npm run dev' if it is running, then scroll the home page."
