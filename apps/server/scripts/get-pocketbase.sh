#!/bin/sh
# Downloads the pinned PocketBase and checks its SHA-256.
# Usage: get-pocketbase.sh [destination folder]
set -eu

VERSION=0.43.3
DEST=${1:-.bin}

case "$(uname -s)-$(uname -m)" in
  Darwin-arm64)               TARGET=darwin_arm64 SHA=e8adbd86a6cbd5893dab691979d7dd1884746b25a12666c90703f9fc3398271d ;;
  Darwin-x86_64)              TARGET=darwin_amd64 SHA=e18ed6c8e8335feb5a0808fb0624e3e31cf7f11300832247f68247dd4c3ee9c8 ;;
  Linux-aarch64|Linux-arm64)  TARGET=linux_arm64  SHA=003b7f6a7046bd6643df71cb9f467e452b64c0a57294ba84f71966e409a7e366 ;;
  Linux-x86_64)               TARGET=linux_amd64  SHA=9e34bd66faa6fbb972d17964f980a47947c1f1e8175edaecc9ad02845f07f607 ;;
  *) echo "No PocketBase build for $(uname -s) $(uname -m)" >&2; exit 1 ;;
esac

if [ -x "$DEST/pocketbase" ] && "$DEST/pocketbase" --version | grep -q " $VERSION\$"; then
  echo "PocketBase $VERSION is ready in $DEST"
  exit 0
fi

URL="https://ganigeorgiev.com/meta/pocketbase/pocketbase/download/v$VERSION/pocketbase_${VERSION}_$TARGET.zip"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

if command -v curl >/dev/null; then curl -fsSL -o "$TMP/pb.zip" "$URL"; else wget -q -O "$TMP/pb.zip" "$URL"; fi
if command -v sha256sum >/dev/null; then SUM=$(sha256sum "$TMP/pb.zip"); else SUM=$(shasum -a 256 "$TMP/pb.zip"); fi
if [ "${SUM%% *}" != "$SHA" ]; then
  echo "Checksum mismatch for $URL" >&2
  exit 1
fi

mkdir -p "$DEST"
unzip -o -q "$TMP/pb.zip" pocketbase -d "$DEST"
echo "PocketBase $VERSION is ready in $DEST"
