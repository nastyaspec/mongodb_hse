#!/bin/sh
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cat scripts/05_generate.js scripts/06_audit.js scripts/07_statistics.js scripts/09_audit_probes.js scripts/08_load.js > "$tmp/run.js"
docker compose exec -T -e PREVIEW="${PREVIEW:-0}" mongo mongosh --quiet hse_academic --file /dev/stdin < "$tmp/run.js" > "$tmp/output"
awk -v path="$tmp/" '/^@@[a-z_]+.json$/ {file=path substr($0,3); next} file {print > file}' "$tmp/output"
cat "$tmp/audit.json"
if [ "${PREVIEW:-0}" = 1 ]; then cat "$tmp/summary.json"; exit 0; fi
mkdir -p results/stage4
cp "$tmp"/*.json results/stage4/
