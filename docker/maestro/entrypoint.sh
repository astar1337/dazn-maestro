#!/usr/bin/env bash
# Runs inside the maestro container: wait for emulator, set locale, install app, run.
set -euo pipefail
cd /work
TARGET="${TARGET:-demo}"
set -a; source "env/${TARGET}-${REGION}.env"; set +a

SERIAL="localhost:5555"   # android container shares this network namespace

echo "⏳ waiting for emulator adb at $SERIAL"
adb start-server >/dev/null
for _ in $(seq 1 90); do
  adb connect "$SERIAL" >/dev/null 2>&1 || true
  if adb -s "$SERIAL" get-state 2>/dev/null | grep -q device; then break; fi
  sleep 5
done
adb -s "$SERIAL" wait-for-device

boot_wait() {
  until [[ "$(adb -s "$SERIAL" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == "1" ]]; do
    sleep 5
  done
}
boot_wait
echo "✅ emulator booted"

# The same emulator usually shows up twice: adb auto-discovers it on the shared localhost
# ports as emulator-5554, and we also connected it as localhost:5555. Maestro does not
# accept the localhost:5555 entry ("requested, but it is not connected"), so prefer the
# emulator-* serial and drop the duplicate connection.
echo "adb devices:"; adb devices -l | sed 's/^/  /'
EMU_SERIAL="$(adb devices | awk '$1 ~ /^emulator-[0-9]+$/ && $2 == "device" {print $1; exit}')"
DEVICE_ARGS=()
if [[ -n "$EMU_SERIAL" ]]; then
  adb disconnect "$SERIAL" >/dev/null 2>&1 || true
  SERIAL="$EMU_SERIAL"
  DEVICE_ARGS=(--device "$SERIAL")
fi
# Without an emulator-* entry, let Maestro pick the single connected device itself
echo "📱 using device $SERIAL ${DEVICE_ARGS[*]:+(passed to Maestro)}"

# Locale: de_DE -> de-DE. Needs a rootable (google_apis) image. Skipped when already right.
WANT_LOCALE="${LOCALE//_/-}"
CUR_LOCALE="$(adb -s "$SERIAL" shell getprop persist.sys.locale | tr -d '\r')"
# An unset locale on a stock image is en-US; don't restart Android for nothing
[[ -z "$CUR_LOCALE" ]] && CUR_LOCALE="$(adb -s "$SERIAL" shell getprop ro.product.locale | tr -d '\r')"
[[ -z "$CUR_LOCALE" ]] && CUR_LOCALE="en-US"
if [[ -n "$WANT_LOCALE" && "$CUR_LOCALE" != "$WANT_LOCALE" ]]; then
  echo "🌍 setting locale $WANT_LOCALE (was '${CUR_LOCALE:-default}')"
  adb -s "$SERIAL" root >/dev/null 2>&1 || true
  sleep 3
  adb connect "$SERIAL" >/dev/null 2>&1 || true
  adb -s "$SERIAL" shell "setprop persist.sys.locale $WANT_LOCALE; setprop ctl.restart zygote"
  sleep 10
  boot_wait
fi

# Install whatever is mounted at /apps/app: one APK, or base + split APKs together.
shopt -s nullglob
APKS=(/apps/app/*.apk)
if [[ ${#APKS[@]} -gt 0 ]]; then
  echo "📦 installing ${#APKS[@]} APK(s): ${APKS[*]##*/}"
  adb -s "$SERIAL" install-multiple -r -g "${APKS[@]}"
else
  echo "⚠️  no APKs mounted at /apps/app; assuming the app is already installed"
fi

exec ./run.sh --target "$TARGET" --platform android --region "$REGION" \
  --tags "${TAGS:-smoke}" ${DEVICE_ARGS[@]+"${DEVICE_ARGS[@]}"} ${FLOW:+--flow "$FLOW"}
