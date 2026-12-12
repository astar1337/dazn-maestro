#!/usr/bin/env bash
# CI only: env/<region>.env = committed template + credentials from GitHub secrets.
set -euo pipefail
REGION="${1:?usage: write_env.sh <region>}"
SRC="env/${REGION}.env.example"
DST="env/${REGION}.env"
[[ -f "$SRC" ]] || { echo "Missing $SRC (template must be committed)" >&2; exit 1; }
: "${DAZN_EMAIL:?secret DAZN_EMAIL_${REGION^^} is not set}"
: "${DAZN_PASSWORD:?secret DAZN_PASSWORD_${REGION^^} is not set}"

grep -vE '^(DAZN_EMAIL|DAZN_PASSWORD)=' "$SRC" > "$DST"
printf "DAZN_EMAIL='%s'\nDAZN_PASSWORD='%s'\n" "$DAZN_EMAIL" "$DAZN_PASSWORD" >> "$DST"
echo "Built $DST from template + secrets"