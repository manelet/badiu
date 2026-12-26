#!/bin/sh
# Starts the local server. Reads secrets from apps/server/.env when it exists.
set -eu
cd "$(dirname "$0")/.."
sh scripts/get-pocketbase.sh .bin
if [ -f .env ]; then set -a; . ./.env; set +a; fi
# The watcher can leave the server without answers on macOS. Restart by hand after a change in pb_hooks.
exec .bin/pocketbase serve --http="${BADIU_HTTP:-0.0.0.0:8190}" --dir="${BADIU_DATA:-pb_data}" \
  --hooksDir=pb_hooks --migrationsDir=pb_migrations --automigrate=false --hooksWatch=false
