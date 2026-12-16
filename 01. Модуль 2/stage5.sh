#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cat queries/common/*.js queries/student/*.js queries/teacher/*.js queries/dean/*.js queries/run.js > "$tmp/run.js"
docker compose exec -T -e ONLY="${1:-}" -e PARAMS="${2:-}" mongo mongosh --quiet hse_academic --file /dev/stdin < "$tmp/run.js" > "$tmp/log" || { tail -20 "$tmp/log"; exit 1; }
if [ -n "${1:-}" ]; then cat "$tmp/log"; exit 0; fi
mkdir -p results/stage5
awk -v path="$tmp/" '/^@@[a-z_0-9]+.json$/ {file=path substr($0,3); next} file {print > file}' "$tmp/log"
cp "$tmp"/*.json results/stage5/
cat "$tmp/checks.json"
grep -q '"failed": \[\]' "$tmp/checks.json" || exit 1
