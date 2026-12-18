#!/usr/bin/env bash
# Plate probes — run a census over the 336 plates of worlds 1..12 (see README.md).
#
#   bash .claude/probes/run.sh audit            # the working tree
#   bash .claude/probes/run.sh audit 78f8d3f    # the same probe on an older commit (for before/after)
#   bash .claude/probes/run.sh ab               # per-plate A/B: which plates HEAD -> working tree moved
#   bash .claude/probes/run.sh ab 78f8d3f       # ...or <rev> -> working tree
set -euo pipefail
P="$(cd "$(dirname "$0")" && (pwd -W 2>/dev/null || pwd))"
R="$(cd "$P/../.." && (pwd -W 2>/dev/null || pwd))"
mkdir -p "$P/out"
cd "$R"

bundle() { # <entry.ts> <out.mjs> — packages resolve from the repo even for a snapshot with no node_modules
  NODE_PATH="$R/node_modules" npx esbuild "$1" --bundle --platform=node --format=esm --outfile="$2" --log-level=warning
}
at_rev() { # <probe> <rev> -> path of a copy of the probe that imports the snapshot of <rev>
  rm -rf "$P/rev" && mkdir -p "$P/rev"
  git archive "$2" src | tar -x -C "$P/rev"
  sed "s#$R/src/#$P/rev/src/#g" "$P/$1.ts" > "$P/out/$1_rev.ts"
  echo "$P/out/$1_rev.ts"
}

probe="${1:?usage: run.sh <probe>|ab [rev]}"
rev="${2:-}"
if [ "$probe" = ab ]; then
  src="$(at_rev platehash "${rev:-HEAD}")"
  bundle "$src" "$P/out/platehash_rev.mjs" && node "$P/out/platehash_rev.mjs" > "$P/out/ph_head.json"
  bundle "$P/platehash.ts" "$P/out/platehash.mjs" && node "$P/out/platehash.mjs" > "$P/out/ph_new.json"
  node "$P/phdiff.cjs" "$P/out"
elif [ -n "$rev" ] && grep -q '/probes/rev/src/' "$P/$probe.ts"; then
  # a two-tree probe (chronproof) imports the snapshot itself, next to the working tree: no path rewrite
  rm -rf "$P/rev" && mkdir -p "$P/rev"
  git archive "$rev" src | tar -x -C "$P/rev"
  bundle "$P/$probe.ts" "$P/out/$probe.mjs" && node "$P/out/$probe.mjs"
elif [ -n "$rev" ]; then
  src="$(at_rev "$probe" "$rev")"
  bundle "$src" "$P/out/${probe}_rev.mjs" && node "$P/out/${probe}_rev.mjs"
else
  bundle "$P/$probe.ts" "$P/out/$probe.mjs" && node "$P/out/$probe.mjs"
fi
