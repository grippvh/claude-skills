#!/usr/bin/env bash
# Link skills from this repo into Claude Code (~/.claude/skills) and Codex (~/.agents/skills).
# Usage: ./install.sh [skill ...]    no arguments = every skill in the repo.
# Existing folders are never replaced: a conflict is reported and the script exits 1.
set -eu
repo=$(cd "$(dirname "$0")" && pwd)
if [ $# -eq 0 ]; then
  for f in "$repo"/*/SKILL.md; do [ -f "$f" ] && set -- "$@" "$(basename "$(dirname "$f")")"; done
fi
status=0
for name in "$@"; do
  case $name in */* | .* | '') echo "skip      '$name': not a skill name"; status=1; continue ;; esac
  src="$repo/$name"
  [ -f "$src/SKILL.md" ] || { echo "skip      $name: no such skill"; status=1; continue; }
  for dir in "$HOME/.claude/skills" "$HOME/.agents/skills"; do
    mkdir -p "$dir"
    dst="$dir/$name"
    if [ -L "$dst" ] && [ "$(readlink "$dst")" = "$src" ]; then
      echo "ok        $dst"
    elif [ -e "$dst" ] || [ -L "$dst" ]; then
      echo "CONFLICT  $dst already exists — move it away and rerun"; status=1
    else
      ln -s "$src" "$dst" && echo "linked    $dst"
    fi
  done
  if [ "$name" = bring ] && ! command -v uv >/dev/null; then
    echo "note      bring needs uv: brew install uv"
  fi
  if [ "$name" = subtitle-reader ] && ! command -v node >/dev/null; then
    echo "note      subtitle-reader needs Node: brew install node"
  fi
done
[ $status -eq 0 ] && echo "Done. Start a new Claude/Codex session to pick the skills up."
exit $status
