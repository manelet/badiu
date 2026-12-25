#!/bin/sh
# Starts the local server. Reads secrets from server/.env when it exists.
set -eu
cd "$(dirname "$0")/.."
sh scripts/get-pocketbase.sh .bin
if [ -f .env ]; then set -a; . ./.env; set +a; fi
# The watcher can leave the server without answers on macOS. Restart by hand after a change in pb_hooks.
exec .bin/pocketbase serve --hooksWatch=false --http "${BADIU_HTTP:-0.0.0.0:8090}"
