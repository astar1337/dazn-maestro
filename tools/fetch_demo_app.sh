#!/usr/bin/env bash
# Downloads the demo app APK from its public GitHub release into apps/demo/.
# Needs the GitHub CLI: locally `gh auth login`, in CI GH_TOKEN=${{ github.token }}.
#   tools/fetch_demo_app.sh            # repo/tag from env/demo-de.env(.example)
#   DEMO_APP_TAG=2.3.0 tools/fetch_demo_app.sh
set -euo pipefail
cd "$(dirname "$0")/.."

ENV_FILE="env/demo-de.env"; [[ -f "$ENV_FILE" ]] || ENV_FILE="env/demo-de.env.example"
set -a; source "$ENV_FILE"; set +a
REPO="${DEMO_APP_REPO:?DEMO_APP_REPO not set}"
TAG="${DEMO_APP_TAG:?DEMO_APP_TAG not set}"
OUT="${APK_DIR:-./apps/demo}"

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
gh release download "$TAG" -R "$REPO" -p '*.apk' -D "$TMP"

# The release carries the app plus test APKs; take the app, prefer the release build.
# (no mapfile: keeps this working on macOS's bash 3.2)
CANDIDATES="$(ls "$TMP"/*.apk | grep -viE 'androidtest|test-' || true)"
[[ -n "$CANDIDATES" ]] || { echo "No app APK in $REPO@$TAG: $(ls "$TMP")" >&2; exit 1; }
PICK="$(printf '%s\n' "$CANDIDATES" | grep -viE 'debug' | head -n1 || true)"
[[ -n "$PICK" ]] || PICK="$(printf '%s\n' "$CANDIDATES" | head -n1)"

mkdir -p "$OUT"; rm -f "$OUT"/*.apk
cp "$PICK" "$OUT/app.apk"
echo "Demo app: $REPO@$TAG -> $OUT/app.apk (from $(basename "$PICK"))"
