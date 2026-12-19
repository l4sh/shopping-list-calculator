#!/bin/sh
# Render the PNG icons from the SVG sources. Needs `resvg` on PATH. Output is committed.
set -eu
cd "$(dirname "$0")/.."
resvg -w 192 -h 192 assets/icon.svg public/icons/icon-192.png
resvg -w 512 -h 512 assets/icon.svg public/icons/icon-512.png
resvg -w 512 -h 512 assets/icon-maskable.svg public/icons/icon-maskable-512.png
resvg -w 180 -h 180 assets/icon-maskable.svg public/icons/apple-touch-icon.png
cp assets/icon.svg public/icons/icon.svg
