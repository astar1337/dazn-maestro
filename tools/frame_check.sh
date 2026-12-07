#!/usr/bin/env bash
# Pixel playback check for NON-DRM content (DRM surfaces screenshot as black).
# Two checks on the cropped video area:
#   1. frame_b is not black       -> renderer works
#   2. frame_a and frame_b differ -> video is moving, not frozen
# Usage: tools/frame_check.sh <frames_dir> [WxH+X+Y]
set -euo pipefail

DIR="${1:?frames dir}"
BOX="${2:-}"
MIN_MEAN="${MIN_MEAN:-0.05}"      # 0..1 mean luminance; below = black
MIN_DIFF_PX="${MIN_DIFF_PX:-1000}" # changed pixels required between frames

if command -v magick >/dev/null; then IM="magick"; CMP="magick compare"
elif command -v convert >/dev/null; then IM="convert"; CMP="compare"
else echo "ImageMagick not installed" >&2; exit 2; fi

A="$DIR/frame_a.png"; B="$DIR/frame_b.png"
[[ -f "$A" && -f "$B" ]] || { echo "frame_check: screenshots missing in $DIR" >&2; exit 1; }

crop() { if [[ -n "$BOX" ]]; then $IM "$1" -crop "$BOX" +repage "$2"; else cp "$1" "$2"; fi; }
crop "$A" "$DIR/a_video.png"
crop "$B" "$DIR/b_video.png"

MEAN=$($IM "$DIR/b_video.png" -colorspace Gray -format "%[fx:mean]" info:)
DIFF=$($CMP -metric AE -fuzz 5% "$DIR/a_video.png" "$DIR/b_video.png" null: 2>&1 || true)
DIFF=${DIFF%% *}

echo "frame_check: mean=$MEAN (min $MIN_MEAN), changed_px=$DIFF (min $MIN_DIFF_PX)"

awk -v m="$MEAN" -v t="$MIN_MEAN" 'BEGIN{exit !(m > t)}' \
  || { echo "FAIL: video area is black. DRM content, or renderer failed." >&2; exit 1; }
awk -v d="$DIFF" -v t="$MIN_DIFF_PX" 'BEGIN{exit !(d > t)}' \
  || { echo "FAIL: frames identical. Video frozen, or a static scene (raise the gap)." >&2; exit 1; }

echo "PASS: video is rendering and moving"
