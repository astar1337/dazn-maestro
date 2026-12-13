#!/usr/bin/env bash
# CI: env/<target>-<region>.env = committed template, with credentials taken from the
# environment when provided (GitHub secrets). Templates that already hold public test
# users (demo) need no secrets.
#   TEST_EMAIL=... TEST_PASSWORD=... tools/write_env.sh dazn-pl
#   tools/write_env.sh demo-de
set -euo pipefail
NAME="${1:?usage: write_env.sh <target>-<region>   e.g. dazn-pl, demo-de}"
SRC="env/${NAME}.env.example"
DST="env/${NAME}.env"
[[ -f "$SRC" ]] || { echo "Missing $SRC (template must be committed)" >&2; exit 1; }

cp "$SRC" "$DST"
if [[ -n "${TEST_EMAIL:-}" || -n "${TEST_PASSWORD:-}" ]]; then
  grep -vE '^(TEST_EMAIL|TEST_PASSWORD)=' "$SRC" > "$DST"
  printf "TEST_EMAIL='%s'\nTEST_PASSWORD='%s'\n" "${TEST_EMAIL:-}" "${TEST_PASSWORD:-}" >> "$DST"
fi

# Fail here, clearly, rather than at the login step on a device
set -a; source "$DST"; set +a
[[ -n "${TEST_EMAIL:-}" ]]    || { echo "::error::$NAME: TEST_EMAIL is empty (set the secret or the template)" >&2; exit 1; }
[[ -n "${TEST_PASSWORD:-}" ]] || { echo "::error::$NAME: TEST_PASSWORD is empty (set the secret or the template)" >&2; exit 1; }
echo "Built $DST"
