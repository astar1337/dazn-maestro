#!/usr/bin/env bash
# Picks the physical Android device to test on and checks it is usable.
# Prints ONLY the serial on stdout; all diagnostics go to stderr.
#
#   tools/pick_device.sh                    # uses $DEVICE_SERIAL if set
#   tools/pick_device.sh R3CY20S5QWN        # explicit serial
#   APP_ID=com.dazn tools/pick_device.sh    # also checks the app is installed
#   tools/pick_device.sh 100.82.85.33:5555  # network adb (Tailscale); connect first with adb connect
#   EXPECT_HW_SERIAL=R3CY20S5QWN ...        # also checks it is THAT phone (ro.serialno)
#
# Rules: the preferred serial must be connected and authorised. With no preference,
# exactly one physical (non-emulator) device must be connected.
set -euo pipefail

WANT="${1:-${DEVICE_SERIAL:-}}"
fail() { echo "::error::$*" >&2; exit 1; }
warn() { echo "::warning::$*" >&2; }

command -v adb >/dev/null || fail "adb not found on PATH (on the runner: add Android platform-tools to PATH)"
adb start-server >/dev/null 2>&1 || true

LIST="$(adb devices | tail -n +2 | awk 'NF')"
echo "adb devices:" >&2; printf '%s\n' "${LIST:-  (none)}" | sed 's/^/  /' >&2

state_of() { printf '%s\n' "$LIST" | awk -v s="$1" '$1==s {print $2}'; }

if [[ -n "$WANT" ]]; then
  case "$(state_of "$WANT")" in
    device)       SERIAL="$WANT" ;;
    unauthorized) fail "$WANT is connected but unauthorised: unlock the phone and accept the USB debugging prompt" ;;
    offline)      fail "$WANT is offline: reconnect the cable or run 'adb kill-server && adb start-server'" ;;
    "")           if [[ "$WANT" == *:* ]]; then
                    fail "$WANT is not connected over the network. Check: Tailscale connected on the phone, 'adb tcpip 5555' still active (it resets on reboot), phone awake on Wi-Fi"
                  else
                    fail "$WANT is not connected. Plug in the phone (data cable, USB debugging on)"
                  fi ;;
    *)            fail "$WANT is in state '$(state_of "$WANT")'" ;;
  esac
else
  PHYSICAL="$(printf '%s\n' "$LIST" | awk '$2=="device" && $1 !~ /^emulator-/ {print $1}')"
  COUNT="$(printf '%s\n' "$PHYSICAL" | awk 'NF' | wc -l | tr -d ' ')"
  [[ "$COUNT" -eq 1 ]] || fail "expected exactly one physical device, found $COUNT. Set DEVICE_SERIAL to choose one"
  SERIAL="$PHYSICAL"
fi

# Network serials (ip:port) say nothing about which phone it is: check the hardware serial
if [[ -n "${EXPECT_HW_SERIAL:-}" ]]; then
  HW="$(adb -s "$SERIAL" shell getprop ro.serialno 2>/dev/null | tr -d '\r')"
  [[ "$HW" == "$EXPECT_HW_SERIAL" ]] || fail "$SERIAL is device '$HW', expected $EXPECT_HW_SERIAL. Wrong IP in PHONE_TS_IP?"
fi

# Wake the screen; warn (not fail) if the lock screen is showing, since that check varies by vendor
adb -s "$SERIAL" shell input keyevent KEYCODE_WAKEUP >/dev/null 2>&1 || true
if adb -s "$SERIAL" shell dumpsys window 2>/dev/null | grep -qE "mDreamingLockscreen=true|mShowingLockscreen=true|isKeyguardShowing=true"; then
  warn "$SERIAL looks locked. Unlock it (or set Screen lock to None/Swipe on the test phone)"
fi

if [[ -n "${APP_ID:-}" ]]; then
  adb -s "$SERIAL" shell pm path "$APP_ID" >/dev/null 2>&1 \
    || fail "$APP_ID is not installed on $SERIAL. Install it from the Play Store"
fi

MODEL="$(adb -s "$SERIAL" shell getprop ro.product.model 2>/dev/null | tr -d '\r')"
ANDROID="$(adb -s "$SERIAL" shell getprop ro.build.version.release 2>/dev/null | tr -d '\r')"
echo "Using $SERIAL (${MODEL:-?}, Android ${ANDROID:-?})" >&2
echo "$SERIAL"
