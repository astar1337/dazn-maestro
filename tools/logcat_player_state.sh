#!/usr/bin/env bash
# Optional extra playback signal on Android: capture logcat during a run, then
# look for player state lines. Release builds often log little or nothing, so
# treat this as evidence when present, not as a gate.
#   tools/logcat_player_state.sh start            # before maestro test
#   tools/logcat_player_state.sh check [pattern]  # after; exits 1 if no match
set -euo pipefail
LOG="reports/logcat.txt"
PIDFILE="reports/.logcat.pid"
PATTERN="${2:-ExoPlayer|EventLogger|MediaCodec|playWhenReady|STATE_READY}"

case "${1:-}" in
  start)
    mkdir -p reports
    adb logcat -c
    adb logcat -v time > "$LOG" 2>&1 &
    echo $! > "$PIDFILE"
    echo "logcat capture started -> $LOG"
    ;;
  check)
    [[ -f "$PIDFILE" ]] && kill "$(cat "$PIDFILE")" 2>/dev/null || true
    rm -f "$PIDFILE"
    if grep -Eq "$PATTERN" "$LOG"; then
      echo "player state lines found:"; grep -E "$PATTERN" "$LOG" | tail -n 20
    else
      echo "no player state lines matching /$PATTERN/ in $LOG" >&2; exit 1
    fi
    ;;
  *) echo "usage: $0 start|check [pattern]" >&2; exit 2 ;;
esac
