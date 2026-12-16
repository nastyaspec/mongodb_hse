#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ ! -e .env ]; then
  umask 077
  root=$(openssl rand -hex 24)
  project=$(openssl rand -hex 24)
  set -C
  sed -e "/^MONGO_INITDB_ROOT_PASSWORD=/s/$/$root/" -e "/^HSE_PASSWORD=/s/$/$project/" .env.example > .env
fi
docker compose config --quiet
docker compose up -d --wait --wait-timeout 120
docker compose ps
docker compose exec -T mongo mongosh --quiet hse_academic_records --eval '
if (!db.auth("hse_user", process.env.HSE_PASSWORD).ok) throw Error("auth");
printjson({version:db.version(),ping:db.runCommand({ping:1}),roles:db.runCommand({connectionStatus:1}).authInfo.authenticatedUserRoles,collections:db.getCollectionNames()})'
docker image inspect mongo:8.0 --format '{{json .RepoDigests}}'
