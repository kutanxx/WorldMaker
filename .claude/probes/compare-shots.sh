#!/bin/bash
# cmp every out/review/<before>-*.png with its out/review/<after>-*.png; pngdiff the pairs that differ.
# usage: bash .claude/probes/compare-shots.sh tok-after split-after
before="$1"; after="$2"
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/out/review" || exit 1
same=0; diff=0
for a in "$before"-*.png; do
  b="$after-${a#"$before"-}"
  if [ ! -f "$b" ]; then echo "MISSING $b"; continue; fi
  if cmp -s "$a" "$b"; then same=$((same+1)); echo "identical  $b"
  else diff=$((diff+1)); echo "DIFFERS    $b  $(powershell -NoProfile -File "$here/pngdiff.ps1" "$PWD" "$a" "$b" | tr '\n' ' ')"; fi
done
echo "identical: $same  differing: $diff"
