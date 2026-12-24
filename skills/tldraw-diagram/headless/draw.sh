#!/usr/bin/env bash
set -euo pipefail
dir=$(cd "$(dirname "$0")" && pwd)
if (( $# < 2 || $# > 3 )); then
  echo 'usage: bash draw.sh <body.js|ops.json> <output-stem> [maxpx]' >&2
  exit 2
fi
exec node "$dir/render.mjs" "$1" "$2.tldraw" "$2.png" "${3:-2000}"
