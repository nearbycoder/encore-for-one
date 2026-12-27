#!/bin/sh
set -eu
cd "$(dirname "$0")/../../docs/media"
mkdir -p thumbs
for name in moon workshop bobbin storm villain plan street light company; do
  magick "$name.jpg" -strip -resize 224x126 -quality 82 "thumbs/$name.webp"
done
# A frame of Vesper under the Moon Lens, as it appears in the actual cut.
ffmpeg -nostdin -v error -y -ss 38.48 -i encore.mp4 -frames:v 1 -q:v 2 poster.jpg
