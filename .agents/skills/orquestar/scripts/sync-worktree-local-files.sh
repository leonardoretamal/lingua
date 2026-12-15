#!/usr/bin/env bash
# sync-worktree-local-files.sh <main-checkout> <worktree> [--force]
#
# Copies the git-ignored local files a worktree needs to run (env files,
# Infisical link, local instructions) from the main checkout, so every worktree
# starts with everything necessary to work.
#
# It NEVER reads, prints or logs file contents: it only copies bytes with cp and
# prints file NAMES and counts. That is deliberate. The team rule in
# .claude/settings.json denies Claude's Read tool on .env files so secrets never
# reach the conversation; copying a file without opening it does not touch that
# rule (user clarification, 2026-09-25).
#
# Includes infrastructure/nats/keys/dev/* (NKey seeds and dev.env, git-ignored): without them
# `bun run dev` / docker compose in a worktree makes Docker create empty root-owned DIRECTORIES in
# place of the seed files and every service loops on restart (found 2026-10-08, BridgeLATAM).
# Existing files in the worktree are kept unless --force is given. Only files
# that git itself reports as ignored (untracked) are considered, so tracked files
# and *.example templates are never touched.
# After copying, if the worktree has lefthook.yml, it generates lefthook-local.yml with
# gen-lefthook-lock.py (next to this script): heavy hooks still run, they only take a flock turn.
# A failure there is a warning, never an abort.

set -euo pipefail

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

SRC="${1:?usage: $0 <main-checkout> <worktree> [--force]}"
DST="${2:?usage: $0 <main-checkout> <worktree> [--force]}"
FORCE="${3:-}"

[ -d "$SRC/.git" ] || [ -f "$SRC/.git" ] || { echo "error: $SRC is not a git checkout" >&2; exit 1; }
[ -d "$DST" ] || { echo "error: $DST does not exist" >&2; exit 1; }
[ "$(cd "$SRC" && pwd -P)" != "$(cd "$DST" && pwd -P)" ] || { echo "error: source and destination are the same directory" >&2; exit 1; }

copied=0
kept=0
failed=0

# Ignored files only, matched by name. -z keeps odd file names safe.
while IFS= read -r -d '' rel; do
  case "$rel" in
    *.example|*.sample|*.template) continue ;;
  esac
  src_file="$SRC/$rel"
  dst_file="$DST/$rel"
  [ -f "$src_file" ] || continue

  if [ -e "$dst_file" ] && [ "$FORCE" != "--force" ]; then
    kept=$((kept + 1))
    echo "kept    $rel"
    continue
  fi

  mkdir -p "$(dirname "$dst_file")"
  if cp -p "$src_file" "$dst_file" && cmp -s "$src_file" "$dst_file"; then
    copied=$((copied + 1))
    echo "copied  $rel"
  else
    failed=$((failed + 1))
    echo "FAILED  $rel" >&2
  fi
done < <(git -C "$SRC" ls-files -z --others --ignored --exclude-standard -- \
  '.env' '.env.*' '**/.env' '**/.env.*' \
  '.infisical.json' 'CLAUDE.local.md' 'skills-lock.json' \
  '.claude/settings.local.json' \
  'infrastructure/nats/keys/dev/*')

# Order the heavy lefthook commands (typecheck/lint/test/build/tsc/vue-tsc) across worktrees with
# flock: the hook still runs, it only waits its turn (see gen-lefthook-lock.py). A failure here is
# a warning, never a reason to leave the worktree half-prepared.
if [ -f "$DST/lefthook.yml" ] && [ -f "$AQUI/gen-lefthook-lock.py" ]; then
  if salida_lock="$(python3 -I "$AQUI/gen-lefthook-lock.py" "$DST" 2>&1)"; then
    printf '%s\n' "$salida_lock"
  else
    echo "AVISO lefthook-lock: no pude generar lefthook-local.yml ($salida_lock)" >&2
  fi
fi

echo "summary: copied=$copied kept=$kept failed=$failed (contents were not read or printed)"
[ "$failed" -eq 0 ]
