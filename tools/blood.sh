#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
# Blood requires its database to live outside the checkout.
if [ -z "${ENCORE_CACHE:-}" ]; then
    ENCORE_CACHE=$(mktemp -d "${TMPDIR:-/tmp}/encore-blood.XXXXXXXX")
    trap 'rm -rf "$ENCORE_CACHE"' EXIT
fi
export XDG_CACHE_HOME="$ENCORE_CACHE/xdg" TMPDIR="$ENCORE_CACHE/tmp" BLOOD_DB="$ENCORE_CACHE/store"
mkdir -p "$XDG_CACHE_HOME" "$TMPDIR"
if [ -z "${BLOOD_BIN:-}" ]; then
    BLOOD_BIN="$HOME/.blood/toolchains/v0.0.28/blood"
    if [ ! -x "$BLOOD_BIN" ]; then BLOOD_BIN=blood; fi
fi
if [ "$#" = 0 ]; then
    set -- build sim --emit cdylib --target wasm32-unknown-unknown -o ../docs/play/game.wasm
fi
node tools/bindings.mjs
cd sim
"$BLOOD_BIN" "$@"
