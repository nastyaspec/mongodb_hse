#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p results
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cat scripts/01_schema.js scripts/02_indexes.js scripts/03_apply.js scripts/04_checks.js > "$tmp/run.js"
docker compose exec -T mongo mongosh --quiet --nodb --version > "$tmp/version"
docker compose exec -T mongo mongosh --quiet --file /dev/stdin < "$tmp/run.js" > "$tmp/checks.json"
cat "$tmp/checks.json"
mv "$tmp/checks.json" results/checks.json
{
 docker version --format 'Docker CLI {{.Client.Version}} Engine {{.Server.Version}}'
 docker compose version
 printf 'mongosh '
 cat "$tmp/version"
 docker image inspect mongo:8.0 --format 'mongo:8.0 {{json .RepoDigests}}'
} > results/versions.txt
