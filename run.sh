#!/usr/bin/env bash
# Single entry point for local, Docker and CI runs. One framework, several app targets.
#   ./run.sh --target dazn --platform android --region pl --tags smoke
#   ./run.sh --target demo --platform android --region de --tags smoke,regression
#   ./run.sh --target dazn --region pl --flow targets/dazn/flows/smoke/sign_in.yaml
#   ./run.sh --target demo --region de --device emulator-5554
#   (no --device: uses DEVICE_SERIAL from the env file, checked by tools/pick_device.sh)
set -euo pipefail
cd "$(dirname "$0")"

TARGET=dazn
PLATFORM=android
REGION=pl
TAGS=smoke
DEVICE=""
FLOW=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --target)   TARGET="$2";   shift 2 ;;
    --platform) PLATFORM="$2"; shift 2 ;;
    --region)   REGION="$2";   shift 2 ;;
    --tags)     TAGS="$2";     shift 2 ;;
    --device)   DEVICE="$2";   shift 2 ;;
    --flow)     FLOW="$2";     shift 2 ;;
    -h|--help)  sed -n '2,8p' "$0"; exit 0 ;;
    *) echo "Unknown arg: $1" >&2; exit 2 ;;
  esac
done

FLOWS_DIR="targets/${TARGET}/flows"
[[ -d "$FLOWS_DIR" ]] || { echo "Unknown target '$TARGET' (no $FLOWS_DIR). Targets: $(ls targets | tr '\n' ' ')" >&2; exit 2; }

ENV_FILE="env/${TARGET}-${REGION}.env"
[[ -f "$ENV_FILE" ]] || { echo "Missing $ENV_FILE (copy env/${TARGET}-${REGION}.env.example)" >&2; exit 2; }
set -a; source "$ENV_FILE"; set +a

case "$PLATFORM" in
  android) APP_ID="${ANDROID_APP_ID:-}"; EXCLUDE="flaky" ;;
  ios)     APP_ID="${IOS_APP_ID:-}";     EXCLUDE="flaky,android-only" ;;
  *) echo "--platform must be android or ios" >&2; exit 2 ;;
esac
[[ -n "$APP_ID" ]] || { echo "No app id for $PLATFORM in $ENV_FILE" >&2; exit 2; }

# No --device given: use DEVICE_SERIAL (env file or shell) via the same checks CI uses
if [[ -z "$DEVICE" && -n "${DEVICE_SERIAL:-}" && "$PLATFORM" == android ]]; then
  DEVICE="$(APP_ID="$APP_ID" tools/pick_device.sh "$DEVICE_SERIAL")" || exit 2
fi

# Pixel checks are opt-in: only run when explicitly tagged
[[ ",$TAGS," == *",pixels,"* ]] || EXCLUDE="$EXCLUDE,pixels"

# Every var any target's flows may reference. Unset ones are passed empty on purpose.
VARS=(REGION COUNTRY_CODE LOCALE REGION_GATE GEO_URL GEO_FIELD
      TEST_EMAIL TEST_PASSWORD LOCKED_OUT_EMAIL
      TEST_EVENT_DEEPLINK TEST_VOD_DEEPLINK TEST_CLEAR_CONTENT_DEEPLINK SEARCH_TERM
      API_BASE AUTH_PATH TOKEN_FIELD ENTITLEMENTS_PATH ENTITLED_FIELD
      RAILS_PATH RAIL_TITLE_FIELD)
ENV_ARGS=(-e "APP_ID=$APP_ID")
for v in "${VARS[@]}"; do ENV_ARGS+=(-e "$v=${!v:-}"); done

RUN_ID="${TARGET}-${PLATFORM}-${REGION}"

# --flow runs one file and ignores tags; otherwise run the target's workspace filtered by tags
if [[ -n "$FLOW" ]]; then
  [[ -f "$FLOW" ]] || { echo "Flow not found: $FLOW" >&2; exit 2; }
  [[ "$FLOW" == targets/${TARGET}/* ]] || { echo "Flow $FLOW does not belong to target '$TARGET'" >&2; exit 2; }
  TARGET_PATHS=("$FLOW")
  FILTER_ARGS=()
  RUN_ID="${RUN_ID}-$(basename "$FLOW" .yaml)"
  LABEL="flow=$FLOW"
else
  TARGET_PATHS=("$FLOWS_DIR")
  FILTER_ARGS=(--include-tags "$TAGS" --exclude-tags "$EXCLUDE")
  LABEL="tags=$TAGS | exclude=$EXCLUDE"
fi
mkdir -p reports/frames "reports/debug/$RUN_ID"
rm -f reports/frames/*.png
rm -rf reports/screenshots reports/index.html   # fresh screenshots per run

DEVICE_ARGS=()
[[ -n "$DEVICE" ]] && DEVICE_ARGS=(--device "$DEVICE")

echo "▶ target=$TARGET | $PLATFORM | region=$REGION (${COUNTRY_CODE:-?}) | $LABEL"
mkdir -p reports/screenshots
MARKER="$(mktemp)"   # screenshots newer than this belong to this run
set +e
# ${arr[@]+...} form: safe with set -u on macOS's bash 3.2
maestro ${DEVICE_ARGS[@]+"${DEVICE_ARGS[@]}"} test "${TARGET_PATHS[@]}" \
  "${ENV_ARGS[@]}" \
  ${FILTER_ARGS[@]+"${FILTER_ARGS[@]}"} \
  --format junit \
  --output "reports/junit-${RUN_ID}.xml" \
  --debug-output "reports/debug/${RUN_ID}"
STATUS=$?
set -e

# Flows save step screenshots to reports/screenshots/<flow>/<step>.png. Depending on the
# Maestro version they land relative to the working directory or inside Maestro's own
# output folders; gather any that went elsewhere so reports/ is complete either way.
find "$HOME/.maestro" reports/debug -type f -name '*.png' -newer "$MARKER" 2>/dev/null |
  while IFS= read -r f; do
    case "$f" in
      */reports/screenshots/*)
        rel="${f##*/reports/screenshots/}"
        mkdir -p "reports/screenshots/$(dirname "$rel")"
        [ -e "reports/screenshots/$rel" ] || cp -p "$f" "reports/screenshots/$rel" ;;
    esac
  done
rm -f "$MARKER"
SHOTS=$(find reports/screenshots -type f -name '*.png' | wc -l | tr -d ' ')
echo "📸 $SHOTS step screenshot(s) in reports/screenshots"

# HTML report (needs python3: present locally and on CI runners, not in the Docker image;
# CI builds it after the container exits)
if command -v python3 >/dev/null 2>&1; then
  python3 tools/build_report.py reports || true
fi

# Frame check runs for the pixels tag, or when --flow points at a pixels-tagged file
if { [[ -z "$FLOW" ]] && [[ ",$TAGS," == *",pixels,"* ]]; } ||
   { [[ -n "$FLOW" ]] && grep -qE '^[[:space:]]*-[[:space:]]*pixels\b' "$FLOW"; }; then
  tools/frame_check.sh reports/frames "${VIDEO_BOX:-}" || STATUS=1
fi

exit $STATUS
