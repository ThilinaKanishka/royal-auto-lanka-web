#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# Royal Auto Lanka — compress the logo intro (splash screen) video for the web
#
#   public/videos/logo-intro.mp4  ->  public/videos/logo-intro-web.mp4  (H.264)
#                                     public/videos/logo-intro-web.webm (VP9)
#
# Usage: npm run intro
# -----------------------------------------------------------------------------
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/public/videos/logo-intro.mp4"
OUT="$ROOT/public/videos/logo-intro-web"

if command -v ffmpeg >/dev/null 2>&1; then
  FFMPEG="ffmpeg"
else
  FFMPEG="$(cd "$ROOT" && node -p "require('ffmpeg-static')")"
fi

[ -f "$SRC" ] || { echo "✗ $SRC not found" >&2; exit 1; }

# Trim the thin white strips at the left/right edges of the source, scale to
# 720p, drop audio, web-optimise (moov atom first => playback starts fast).
FILTER="crop=iw-64:ih:32:0,scale=-2:720:flags=lanczos,format=yuv420p"

"$FFMPEG" -hide_banner -loglevel error -y -i "$SRC" -an \
  -vf "$FILTER" \
  -c:v libx264 -profile:v high -preset veryslow -crf 28 -movflags +faststart \
  "$OUT.mp4"

"$FFMPEG" -hide_banner -loglevel error -y -i "$SRC" -an \
  -vf "$FILTER" \
  -c:v libvpx-vp9 -b:v 0 -crf 40 -row-mt 1 -deadline good -cpu-used 2 \
  "$OUT.webm"

ls -la "$OUT".mp4 "$OUT".webm
