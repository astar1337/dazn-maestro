#!/usr/bin/env bash
# Run Toolshop (Practice Software Testing by Testsmith) locally in Docker.
#
#   ./toolshop.sh up      # start (first time ~5 min), wait until API + UI answer, seed the DB
#   ./toolshop.sh reset   # wipe and re-seed the database (seconds)
#   ./toolshop.sh down    # stop and remove the containers
#
# The app is not ours and its licence forbids redistributing it, so it is never committed:
# we fetch only its docker-compose.prod.yml, at a pinned commit, into .toolshop/ (gitignored),
# and the prebuilt images come from Docker Hub.
#
# UI http://localhost:4200   API http://localhost:8091   Swagger http://localhost:8091/api/documentation
# Needs host ports 4200, 8091, 8000 and 3306 free (stop a local MySQL first).
set -euo pipefail
cd "$(dirname "$0")"

REPO="https://github.com/testsmith-io/practice-software-testing"
REF="${TOOLSHOP_REF:-c78f7ed6bb0bd30ad1b3cbd91c5193210f404d1b}"   # bump on purpose, not by accident
export SPRINT="${SPRINT:-sprint5}" DISABLE_LOGGING="${DISABLE_LOGGING:-true}"
API_URL="${API_URL:-http://localhost:8091}"
WEB_URL="${WEB_URL:-http://localhost:4200}"
DIR=.toolshop

compose() { docker compose -p toolshop -f "$DIR/docker-compose.prod.yml" "$@"; }

fetch_compose() {
  [[ "$(cat "$DIR/REF" 2>/dev/null)" == "$REF" ]] && return
  rm -rf "$DIR"; mkdir -p "$DIR"
  git -C "$DIR" init -q
  git -C "$DIR" remote add origin "$REPO"
  git -C "$DIR" sparse-checkout set --no-cone /docker-compose.prod.yml
  git -C "$DIR" fetch -q --depth 1 --filter=blob:none origin "$REF"
  git -C "$DIR" checkout -q FETCH_HEAD
  echo "$REF" > "$DIR/REF"
}

wait_for() {  # wait_for <name> <url> <tries> <seconds between>
  local i
  for ((i = 1; i <= $3; i++)); do
    if [[ "$(curl -s -o /dev/null -w '%{http_code}' "$2")" == 200 ]]; then echo "$1 is up ($2)"; return 0; fi
    echo "  waiting for $1 ($i/$3)"; sleep "$4"
  done
  echo "::error::$1 did not answer at $2"; return 1
}

seed() {  # retried: MariaDB takes a while to accept connections on first start
  local i
  for ((i = 1; i <= 30; i++)); do
    if compose exec -T laravel-api php artisan migrate:fresh --seed --force >/dev/null 2>&1; then echo "Database seeded"; return 0; fi
    echo "  database not ready ($i/30)"; sleep 5
  done
  compose exec -T laravel-api php artisan migrate:fresh --seed --force   # show the real error
}

case "${1:-}" in
  up)
    fetch_compose
    compose up --pull missing -d mariadb laravel-api web angular-ui   # not cron: the tests don't need it
    wait_for API "$API_URL/status" 60 5
    seed
    wait_for UI "$WEB_URL" 120 5     # ng serve compiles on first start: can take minutes
    ;;
  reset) seed ;;
  down)  compose down -v ;;
  logs)  compose logs --tail=200 ;;
  *) echo "usage: $0 up|reset|down|logs"; exit 2 ;;
esac
