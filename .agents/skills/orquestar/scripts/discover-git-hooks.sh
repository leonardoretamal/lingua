#!/usr/bin/env bash
# discover-git-hooks.sh [checkout]
#
# Reports which git hooks (pre-commit, pre-push, commit-msg...) a repo runs, which
# tool manages them, what their configuration says, and which prerequisites this
# checkout currently lacks (dependencies installed, Docker, Python venv).
# Read-only: it never runs a hook and never modifies anything. It only prints
# tracked hook configs (lefthook, husky, pre-commit) and simple status lines.

set -uo pipefail
cd "${1:-.}" || { echo "error: cannot cd to ${1:-.}" >&2; exit 1; }
git rev-parse --git-dir >/dev/null 2>&1 || { echo "error: not a git checkout" >&2; exit 1; }

hooks_path="$(git config core.hooksPath || true)"
common_dir="$(git rev-parse --git-common-dir)"
hooks_dir="${hooks_path:-$common_dir/hooks}"

echo "== core.hooksPath: ${hooks_path:-(not set, hooks live in the common git dir shared by all worktrees)}"
echo "== active git hooks in $hooks_dir:"
active="$(ls "$hooks_dir" 2>/dev/null | grep -v '\.sample$' || true)"
if [ -n "$active" ]; then echo "$active" | sed 's/^/   /'; else echo "   (none installed)"; fi

echo "== hook managers detected:"
found=0
configs=()
for f in lefthook.yml .lefthook.yml lefthook.yaml .lefthook.yaml lefthook-local.yml .pre-commit-config.yaml; do
  [ -f "$f" ] && { echo "   $f"; configs+=("$f"); found=1; }
done
[ -d .husky ] && { echo "   .husky/"; found=1; }
[ -d .githooks ] && { echo "   .githooks/"; found=1; }
if [ -f package.json ] && grep -q -E '"(husky|simple-git-hooks|lint-staged)"' package.json; then
  echo "   package.json mentions husky / simple-git-hooks / lint-staged"; found=1
fi
[ "$found" -eq 0 ] && echo "   (no manager config found; check the hook files above)"
[ -f package.json ] && grep -n -E '"(prepare|postinstall)"' package.json | sed 's/^/   package.json: /'

for f in "${configs[@]}"; do
  echo "== contents of $f (tracked config):"
  sed -n '1,150p' "$f" | sed 's/^/   | /'
done
if [ -d .husky ]; then
  for h in .husky/*; do
    [ -f "$h" ] || continue
    echo "== $h:"
    sed -n '1,60p' "$h" | sed 's/^/   | /'
  done
fi

echo "== tools the hooks appear to need (grep of the configs above, review by hand):"
{ for f in "${configs[@]}"; do cat "$f"; done; [ -d .husky ] && cat .husky/* 2>/dev/null; } \
  | grep -o -i -E 'docker|python3? -m [a-z]+|ruff|pytest|shellcheck|bunx? [a-z]+|npx [a-z@-]+|pnpm [a-z]+|yarn [a-z]+|nx |uv |infisical|supabase|commitlint|prettier|eslint' \
  | tr 'A-Z' 'a-z' | sort | uniq -c | sort -rn | sed 's/^/   /'

echo "== state of THIS checkout:"
if [ -d node_modules ]; then echo "   node_modules: present"; else echo "   node_modules: MISSING (hooks that call bunx/npx/pnpm/yarn will fail)"; fi
docker_v="$(docker version --format '{{.Server.Version}}' 2>/dev/null || true)"
if echo "$docker_v" | grep -q -E '^[0-9]+\.'; then echo "   docker: responding ($docker_v)"; else echo "   docker: NOT responding (hooks or tests that need containers will fail; WSL native engine is socket-activated, so check 'systemctl is-active docker.socket' and 'journalctl -u docker -n 30'; see references/hooks-y-entorno.md; daemon units can be managed with 'wsl.exe -u root -- systemctl ...', any other root action is an escalation)"; fi
echo "   python venv active in this shell: ${VIRTUAL_ENV:-none} (Python hooks call 'python3 -m ruff' / pytest; check the repo docs for the shared venv)"
echo "== reminder: never bypass a hook (--no-verify, -n, HUSKY=0, LEFTHOOK=0, SKIP=..., core.hooksPath override)."
