#!/bin/sh
set -eu
cd "$(dirname "$0")"
sh research/absence.sh
sh research/plans.sh
sh research/race.sh
if [ "${1:-}" = "--clean" ]; then sh research/clean.sh; fi
sh research/regress.sh
