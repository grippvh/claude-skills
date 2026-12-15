#!/usr/bin/env bash
# Checks install.sh against a throwaway HOME and a copy of the repo whose path contains spaces.
set -u
here=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
repo="$tmp/repo with spaces"
mkdir -p "$repo" && cp "$here/install.sh" "$repo/" && for d in "$here"/*/; do cp -R "${d%/}" "$repo/"; done
run() { HOME="$tmp/home" "$repo/install.sh" "$@" >"$tmp/out" 2>&1; echo $?; }
fail=0
check() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1 (got '$2', want '$3')"; cat "$tmp/out"; fail=1; fi; }

check "fresh install exits 0"          "$(run)" 0
check "links point into the repo"      "$(readlink "$tmp/home/.agents/skills/bring")" "$repo/bring"
check "claude link too"                "$(readlink "$tmp/home/.claude/skills/find-doctor")" "$repo/find-doctor"
check "rerun is idempotent"            "$(run bring)" 0
check "unknown skill exits 1"          "$(run nope)" 1
check "path traversal is refused"      "$(run ../repo)" 1
mkdir -p "$tmp/home2/.claude/skills/compare-buy" && echo keep >"$tmp/home2/.claude/skills/compare-buy/mine"
check "conflict exits 1"               "$(HOME="$tmp/home2" "$repo/install.sh" compare-buy >"$tmp/out" 2>&1; echo $?)" 1
check "conflicting folder untouched"   "$(cat "$tmp/home2/.claude/skills/compare-buy/mine")" keep
exit $fail
