#!/usr/bin/env bash
# Single entry point for local, Docker and CI runs.
#   ./run.sh --platform android --region de --tags smoke
#   ./run.sh --platform ios --region uk --tags smoke,regression --device <UDID>
set -euo pipefail
cd "$(dirname "$0")"

PLATFORM=android
REGION=de
TAGS=smoke
DEVICE=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --platform) PLATFORM="$2"; shift 2 ;;
    --region)   REGION="$2";   shift 2 ;;
    --tags)     TAGS="$2";     shift 2 ;;
    --device)   DEVICE="$2";   shift 2 ;;
    -h|--help)  sed -n '2,5p' "$0"; exit 0 ;;
    *) echo "Unknown arg: $1" >&2; exit 2 ;;
  esac
done

ENV_FILE="env/${REGION}.env"
[[ -f "$ENV_FILE" ]] || { echo "Missing $ENV_FILE (copy env/${REGION}.env.example)" >&2; exit 2; }
set -a; source "$ENV_FILE"; set +a

case "$PLATFORM" in
  android) APP_ID="$ANDROID_APP_ID"; EXCLUDE="flaky" ;;
  ios)     APP_ID="$IOS_APP_ID";     EXCLUDE="flaky,android-only" ;;
  *) echo "--platform must be android or ios" >&2; exit 2 ;;
esac

# Pixel checks are opt-in: only run when explicitly tagged
[[ ",$TAGS," == *",pixels,"* ]] || EXCLUDE="$EXCLUDE,pixels"

# Every var the flows may reference. Unset ones are passed empty on purpose.
VARS=(REGION COUNTRY_CODE LOCALE REGION_GATE GEO_URL GEO_FIELD
      DAZN_EMAIL DAZN_PASSWORD TEST_EVENT_DEEPLINK TEST_VOD_DEEPLINK
      TEST_CLEAR_CONTENT_DEEPLINK SEARCH_TERM
      API_BASE AUTH_PATH TOKEN_FIELD ENTITLEMENTS_PATH ENTITLED_FIELD
      RAILS_PATH RAIL_TITLE_FIELD)
ENV_ARGS=(-e "APP_ID=$APP_ID")
for v in "${VARS[@]}"; do ENV_ARGS+=(-e "$v=${!v:-}"); done

RUN_ID="${PLATFORM}-${REGION}"
mkdir -p reports/frames "reports/debug/$RUN_ID"
rm -f reports/frames/*.png

DEVICE_ARGS=()
[[ -n "$DEVICE" ]] && DEVICE_ARGS=(--device "$DEVICE")

echo "▶ $PLATFORM | region=$REGION ($COUNTRY_CODE) | tags=$TAGS | exclude=$EXCLUDE"
set +e
# ${arr[@]+...} form: safe with set -u on macOS's bash 3.2
maestro ${DEVICE_ARGS[@]+"${DEVICE_ARGS[@]}"} test flows \
  "${ENV_ARGS[@]}" \
  --include-tags "$TAGS" \
  --exclude-tags "$EXCLUDE" \
  --format junit \
  --output "reports/junit-${RUN_ID}.xml" \
  --debug-output "reports/debug/${RUN_ID}"
STATUS=$?
set -e

if [[ ",$TAGS," == *",pixels,"* ]]; then
  tools/frame_check.sh reports/frames "${VIDEO_BOX:-}" || STATUS=1
fi

exit $STATUS
