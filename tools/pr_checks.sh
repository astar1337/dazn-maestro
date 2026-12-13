#!/usr/bin/env bash
# Critical static checks: every PR, ~30 s, no emulator or phone.
# Each check maps to something that has actually broken this repo before.
#
#   tools/pr_checks.sh          # run locally before pushing
#
# Runs every check, then fails if any of them failed, so one run shows every problem.
set -uo pipefail
cd "$(dirname "$0")/.."

FAILED=(); NFAILED=0
step() {  # step "<name>" <command...>
  local name="$1"; shift
  echo "::group::$name"
  if "$@"; then echo "OK: $name"; else echo "::error::FAILED: $name"; FAILED+=("$name"); NFAILED=$((NFAILED+1)); fi
  echo "::endgroup::"
}

TARGETS=()
for d in targets/*/; do TARGETS+=("$(basename "$d")"); done

# 1. Flow tree: referenced files exist and no flow is empty (the empty assert_region.yaml)
flow_tree() { local rc=0 t; for t in "${TARGETS[@]}"; do python3 tools/check_flows.py "$t" || rc=1; done; return $rc; }

# 2. Selectors: every output.sel.X / output.id.X used is defined, in every language block
selectors() { local rc=0 t; for t in "${TARGETS[@]}"; do node tools/check_selectors.js "$t" || rc=1; done; return $rc; }

# 3. Syntax: YAML parses, JS parses, shell parses
yaml_syntax() {
  git ls-files '*.yaml' '*.yml' | python3 -c '
import sys, yaml
bad = 0
for f in sys.stdin.read().split():
    try:
        list(yaml.safe_load_all(open(f)))
    except Exception as e:
        print(f"  {f}: {e}".replace("\n", " ")); bad += 1
print(f"{bad} bad YAML file(s)"); sys.exit(1 if bad else 0)'
}
js_syntax() {
  local rc=0 f
  while IFS= read -r f; do node --check "$f" >/dev/null 2>&1 || { echo "  $f"; node --check "$f" 2>&1 | head -5; rc=1; }; done \
    < <(git ls-files '*.js' ':!:api/node_modules/*')
  return $rc
}
sh_syntax() {
  local rc=0 f
  while IFS= read -r f; do bash -n "$f" || { echo "  $f"; rc=1; }; done < <(git ls-files '*.sh')
  return $rc
}

# 4. Exec bits: committed scripts must be executable (the write_env.sh "Permission denied")
exec_bits() {
  local bad
  bad="$(git ls-files -s -- '*.sh' | awk '$1 != "100755" {print "  " $4 " (mode " $1 "): git update-index --chmod=+x " $4}')"
  [[ -z "$bad" ]] || { echo "$bad"; return 1; }
}

# 5. Nothing that must never be committed: filled env files, VPN keys, app binaries
forbidden_files() {
  local bad
  bad="$(git ls-files | grep -E '^env/[^/]+\.env$|^docker/vpn/.+\.conf$|\.(apk|apks|aab|ipa|xapk|keystore|jks|p12)$' || true)"
  [[ -z "$bad" ]] || { echo "$bad" | sed 's/^/  /'; echo "  remove with: git rm --cached <file>"; return 1; }
}

# 6. No credentials in committed DAZN env templates (they must ship empty; CI fills them from secrets).
#    The demo templates are exempt: bod@example.com / 10203040 are the demo app's public test users.
no_credentials() {
  local bad
  bad="$(git grep -nE '^(TEST_|DAZN_)?(EMAIL|PASSWORD|PASS|TOKEN|API_KEY|SECRET)[A-Z_]*=[^[:space:]#]' -- 'env/*.example' ':!:env/demo-*' || true)"
  [[ -z "$bad" ]] || { echo "$bad" | sed -E 's/=.*/=<redacted>/; s/^/  /'; return 1; }
}

# 7. Every env template the workflows/run.sh rely on exists and has the required keys
env_templates() {
  local rc=0 f k
  for f in env/*.env.example; do
    for k in REGION COUNTRY_CODE LOCALE ANDROID_APP_ID; do
      grep -qE "^$k=" "$f" || { echo "  $f: missing $k"; rc=1; }
    done
  done
  return $rc
}

step "Flow tree (missing / empty flows)"     flow_tree
step "Selectors defined in every language"   selectors
step "YAML syntax"                           yaml_syntax
step "JS syntax"                             js_syntax
step "Shell syntax"                          sh_syntax
step "Scripts are executable"                exec_bits
step "No env files, VPN keys or APKs"        forbidden_files
step "No credentials in templates"           no_credentials
step "Env templates complete"                env_templates

echo
if (( NFAILED )); then
  echo "PR checks FAILED ($NFAILED):"; printf '  - %s\n' "${FAILED[@]}"
  exit 1
fi
echo "PR checks passed."
