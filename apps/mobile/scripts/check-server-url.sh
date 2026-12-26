#!/bin/sh
# Stops a cloud build without a server address. The app would look for the server on the phone.
case "${EXPO_PUBLIC_PB_URL:-}" in
  https://*) echo "Server: $EXPO_PUBLIC_PB_URL" ;;
  *) echo "Set EXPO_PUBLIC_PB_URL to the https address of the badiu server. See README.md." >&2; exit 1 ;;
esac
