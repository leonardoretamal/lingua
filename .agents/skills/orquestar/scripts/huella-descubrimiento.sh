#!/usr/bin/env bash
# huella-descubrimiento.sh <checkout> [archivo-extra ...]
#
# Generic for ANY repo. Prints a fingerprint of the files whose content decides what /orquestar
# discovers in Fase 1: git hooks, CI workflows, PR/issue templates, contributing and agent docs,
# container build/compose files, task runners. If the fingerprint matches the one stored in the
# repo profile ("Caché de descubrimiento"), the discovery results can be reused; if not, only what
# changed is rediscovered.
#
# Tracked files are listed with `git ls-files` (so node_modules, build output and vendored trees
# are never walked). A few well-known files that repos often keep out of git (the index document
# AGENTS.md, the legacy leonardo-flow.md, .infisical.json) are added when present. Only CONTENT
# hashes are used and file contents are never printed. The index document and the repo's mandatory docs are STILL read in
# full on every run: the cache never replaces reading.
#
# Output: one line per file ("<sha256-16> <path>") and a last line "HUELLA <sha256> (<n> archivos)".

set -euo pipefail

REPO="${1:?usage: $0 <checkout> [extra-file ...]}"
shift || true
[ -d "$REPO" ] || { echo "error: $REPO is not a directory" >&2; exit 1; }
cd "$REPO"

declare -A seen=()
files=()
add() {
  [ -f "$1" ] || return 0
  [ -n "${seen[$1]:-}" ] && return 0
  seen[$1]=1
  files+=("$1")
}

# Tracked files that shape discovery (hooks, CI, templates, docs, containers, task runners).
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  while IFS= read -r -d '' f; do add "$f"; done < <(git ls-files -z -- \
    'lefthook.yml' 'lefthook.yaml' '.lefthook.yml' '.pre-commit-config.yaml' '.husky/*' '.githooks/*' \
    '.github/workflows/*' '.github/PULL_REQUEST_TEMPLATE*' '.github/ISSUE_TEMPLATE/*' '.github/CODEOWNERS' \
    '.gitlab-ci.yml' 'Jenkinsfile' '.circleci/config.yml' \
    'CONTRIBUTING.md' 'AGENTS.md' 'CLAUDE.md' 'docs/AGENT-GUIDELINES.md' \
    '*Dockerfile*' '*docker-compose*.yml' '*docker-compose*.yaml' '*compose.yml' '*compose.yaml' \
    'Procfile' 'Makefile' 'justfile' 'nx.json' 'turbo.json')
fi
# Commonly untracked but decisive.
for f in AGENTS.md leonardo-flow.md .infisical.json; do add "$f"; done
for f in "$@"; do add "$f"; done

[ "${#files[@]}" -gt 0 ] || { echo "error: no discovery files found in $REPO" >&2; exit 1; }

list="$(for f in "${files[@]}"; do printf '%s %s\n' "$(sha256sum "$f" | cut -c1-16)" "$f"; done | sort -k2)"
printf '%s\n' "$list"
printf 'HUELLA %s (%s archivos)\n' "$(printf '%s\n' "$list" | sha256sum | cut -c1-32)" "${#files[@]}"
