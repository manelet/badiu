#!/bin/sh
# Starts the local server. Reads secrets from server/.env when it exists.
set -eu
cd "$(dirname "$0")/.."
sh scripts/get-pocketbase.sh .bin
if [ -f .env ]; then set -a; . ./.env; set +a; fi
exec .bin/pocketbase serve --http "${BADIU_HTTP:-0.0.0.0:8090}"
