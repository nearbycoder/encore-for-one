#!/bin/sh
# Format conversion only. The renderer selects sprites with source rectangles.
set -eu
cd "$(dirname "$0")"
out=../../docs/art
mkdir -p "$out"
for stem in curtain-call midnight wings properties cast scenes morning matinee; do
  magick "$stem.png" -strip -quality 90 -define webp:method=6 "$out/$stem.webp"
done
