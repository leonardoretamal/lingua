#!/usr/bin/env bash
# test-gen-lefthook-lock.sh: pruebas de gen-lefthook-lock.py con repos git temporales (sin red).
#
# Uso:  test-gen-lefthook-lock.sh
#
# Comprueba: el lefthook.yml real de un repo con pre-commit paralelo (typecheck, lint, prettier con
# glob y shellcheck en bloque plegado) y pre-push test; que solo se envuelvan typecheck, lint y test
# con flock y mkdir -p; que prettier y shellcheck queden intactos (fuera del archivo local); el
# bloque plegado, los comandos con operadores de shell (sh -c) y los {staged_files}; idempotencia;
# la linea en <git-common-dir>/info/exclude; --quitar; SIN_LEFTHOOK; SIN_COMANDOS; errores.
# Si hay lefthook instalado se comprueba ademas que `lefthook dump` mezcle el archivo local.
# Imprime una linea PASA/FALLA por comprobacion y una linea final `RESULTADO: TODO_OK` (codigo 0)
# o `RESULTADO: FALLAS=<n>` (codigo 1).

set -u
export LC_ALL=C

AQUI="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$AQUI/gen-lefthook-lock.py"
RAIZ="$(mktemp -d "${TMPDIR:-/tmp}/lefthook-lock-test.XXXXXX")" || {
  echo "error: no pude crear la carpeta temporal"
  echo "RESULTADO: FALLAS=1"
  exit 1
}
trap 'rm -rf -- "$RAIZ"' EXIT

export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@example.com GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@example.com
export GIT_TERMINAL_PROMPT=0
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_OBJECT_DIRECTORY GIT_COMMON_DIR GIT_ALTERNATE_OBJECT_DIRECTORIES GIT_NAMESPACE GIT_PREFIX

TOTAL=0
FALLOS=0
SALIDA=""
CODIGO=0

paso() { TOTAL=$((TOTAL + 1)); echo "PASA $1"; }
fallo() {
  TOTAL=$((TOTAL + 1))
  FALLOS=$((FALLOS + 1))
  echo "FALLA $1"
  printf '%s\n' "$SALIDA" | sed 's/^/    | /'
}
tiene() { if printf '%s\n' "$SALIDA" | grep -qF -- "$2"; then paso "$1"; else fallo "$1 (falta: $2)"; fi; }
archivo_tiene() { if grep -qF -- "$2" "$3" 2>/dev/null; then paso "$1"; else fallo "$1 (falta en $3: $2)"; fi; }
archivo_no_tiene() { if grep -qF -- "$2" "$3" 2>/dev/null; then fallo "$1 (sobra en $3: $2)"; else paso "$1"; fi; }
codigo() { if [ "$CODIGO" -eq "$2" ]; then paso "$1 (codigo $2)"; else fallo "$1 (codigo $CODIGO, esperado $2)"; fi; }

# repo <nombre>: crea un repo git vacio y deja el cwd dentro
repo() {
  local r="$RAIZ/$1"
  mkdir -p "$r" && cd "$r" || exit 1
}
correr() { # correr <worktree> [args...]
  local w="$1"
  shift
  SALIDA="$(python3 -I "$SCRIPT" "$w" "$@" 2>&1)"
  CODIGO=$?
}

# ---------- 1. lefthook.yml real de un repo con pre-commit y pre-push ----------
repo repo1
git init -q -b main .
cat >lefthook.yml <<'YML'
pre-commit:
  parallel: true
  commands:
    typecheck:
      run: bun run typecheck
    lint:
      run: bun run lint
    prettier:
      glob: '**/*.{ts,vue,json,md,yml,yaml}'
      exclude: '^(\.claude/skills|\.claude/agents|node_modules)/.*'
      run: bunx prettier --check {staged_files}
    shellcheck:
      glob: 'scripts/**/*.sh'
      run: >
        $(command -v shellcheck || echo /opt/homebrew/bin/shellcheck)
        --severity=warning {staged_files}

pre-push:
  commands:
    test:
      # Integration tests (testcontainers/NATS) require Docker — run separately with bun run test:integration
      run: bun run test --exclude tests/integration
YML
LOCKS="$RAIZ/locks"
correr "$RAIZ/repo1" --lock-dir "$LOCKS"
codigo "genera el archivo local" 0
tiene "resume cuantos comandos envuelve" "LOCK_OK 3 comandos envueltos"
LOCAL="$RAIZ/repo1/lefthook-local.yml"
[ -f "$LOCAL" ] && paso "crea lefthook-local.yml" || fallo "crea lefthook-local.yml"
archivo_tiene "envuelve typecheck" "    typecheck:
      run: mkdir -p '$LOCKS' && flock '$LOCKS/typecheck.lock' bun run typecheck" "$LOCAL"
archivo_tiene "envuelve lint" "flock '$LOCKS/lint.lock' bun run lint" "$LOCAL"
archivo_tiene "envuelve test con sus argumentos" "flock '$LOCKS/test.lock' bun run test --exclude tests/integration" "$LOCAL"
if [ "$(grep -c 'run: .*flock' "$LOCAL")" -eq 3 ]; then paso "solo tres comandos con flock"; else fallo "solo tres comandos con flock"; fi
archivo_no_tiene "no envuelve prettier" "prettier" "$LOCAL"
archivo_no_tiene "no envuelve shellcheck" "shellcheck" "$LOCAL"
archivo_no_tiene "no copia glob" "glob:" "$LOCAL"
archivo_no_tiene "no copia parallel" "parallel" "$LOCAL"
if [ "$(grep -c 'run:' "$LOCAL")" -eq 3 ]; then paso "solo repite las lineas run"; else fallo "solo repite las lineas run"; fi
archivo_tiene "conserva el orden de los ganchos (pre-commit antes de pre-push)" "pre-push:
  commands:
    test:" "$LOCAL"
archivo_tiene "el candado se crea dentro del comando (mkdir -p)" "mkdir -p '$LOCKS'" "$LOCAL"

# ---------- 2. exclusion en info/exclude e idempotencia ----------
EXCLUDE="$RAIZ/repo1/.git/info/exclude"
archivo_tiene "agrega lefthook-local.yml a info/exclude" "lefthook-local.yml" "$EXCLUDE"
if [ "$(grep -c '^lefthook-local.yml$' "$EXCLUDE")" -eq 1 ]; then paso "una sola linea en info/exclude"; else fallo "una sola linea en info/exclude"; fi
if git -C "$RAIZ/repo1" status --porcelain | grep -q 'lefthook-local.yml'; then
  fallo "git status no lista lefthook-local.yml"
else
  paso "git status no lista lefthook-local.yml"
fi
antes="$(sha256sum "$LOCAL" | cut -d' ' -f1)"
correr "$RAIZ/repo1" --lock-dir "$LOCKS"
codigo "segunda corrida sale 0" 0
tiene "segunda corrida vuelve a reportar LOCK_OK" "LOCK_OK 3 comandos envueltos"
despues="$(sha256sum "$LOCAL" | cut -d' ' -f1)"
[ "$antes" = "$despues" ] && paso "es idempotente (mismo contenido)" || fallo "es idempotente (mismo contenido)"
if [ "$(grep -c '^lefthook-local.yml$' "$EXCLUDE")" -eq 1 ]; then paso "no duplica la linea de info/exclude"; else fallo "no duplica la linea de info/exclude"; fi

# ---------- 3. bloque plegado, operadores y {staged_files} ----------
repo repo2
git init -q -b main .
cat >lefthook.yml <<'YML'
pre-commit:
  commands:
    build:
      run: >
        bun run build
        --mode production
    typecheck:
      run: bun run tsc && bun run vue-tsc
    lint:
      glob: '**/*.ts'
      run: bun run lint {staged_files}
    prettier:
      run: bunx prettier --check {staged_files}
YML
correr "$RAIZ/repo2" --lock-dir "$RAIZ/locks2"
codigo "repo con bloque plegado y operadores sale 0" 0
tiene "envuelve tres comandos" "LOCK_OK 3 comandos envueltos"
LOCAL2="$RAIZ/repo2/lefthook-local.yml"
archivo_tiene "bloque plegado se une en una linea" "flock '$RAIZ/locks2/build.lock' bun run build --mode production" "$LOCAL2"
archivo_tiene "comando con && se protege con sh -c" "sh -c 'bun run tsc && bun run vue-tsc' sh" "$LOCAL2"
archivo_tiene "conserva {staged_files} sin comillas" "flock '$RAIZ/locks2/lint.lock' bun run lint {staged_files}" "$LOCAL2"
archivo_no_tiene "no envuelve prettier" "prettier" "$LOCAL2"

# ---------- 4. sin lefthook y sin comandos ----------
repo repo3
git init -q -b main .
correr "$RAIZ/repo3"
codigo "sin lefthook.yml sale 0" 0
tiene "sin lefthook.yml lo dice" "SIN_LEFTHOOK"
[ -f "$RAIZ/repo3/lefthook-local.yml" ] && fallo "sin lefthook.yml no escribe nada" || paso "sin lefthook.yml no escribe nada"

repo repo4
git init -q -b main .
printf 'pre-commit:\n  commands:\n    prettier:\n      run: bunx prettier --check {staged_files}\n' >lefthook.yml
correr "$RAIZ/repo4"
codigo "sin comandos que serializar sale 0" 0
tiene "sin comandos que serializar lo dice" "SIN_COMANDOS"
[ -f "$RAIZ/repo4/lefthook-local.yml" ] && fallo "SIN_COMANDOS no escribe archivo" || paso "SIN_COMANDOS no escribe archivo"

# ---------- 5. --quitar ----------
correr "$RAIZ/repo1" --quitar
codigo "--quitar sale 0" 0
tiene "--quitar lo reporta" "LOCK_QUITADO"
[ -e "$LOCAL" ] && fallo "--quitar borra lefthook-local.yml" || paso "--quitar borra lefthook-local.yml"
if grep -q '^lefthook-local.yml$' "$EXCLUDE"; then fallo "--quitar limpia info/exclude"; else paso "--quitar limpia info/exclude"; fi
correr "$RAIZ/repo1" --quitar
codigo "--quitar de nuevo sale 0" 0

# ---------- 6. errores ----------
SALIDA="$(python3 -I "$SCRIPT" --help 2>&1)"
CODIGO=$?
codigo "--help sale 0" 0
tiene "--help explica el uso" "gen-lefthook-lock.py"
SALIDA="$(python3 -I "$SCRIPT" "$RAIZ/no-existe" 2>&1)"
CODIGO=$?
codigo "directorio inexistente sale 3" 3
mkdir -p "$RAIZ/sin-git"
printf 'pre-commit:\n  commands:\n    lint:\n      run: bun run lint\n' >"$RAIZ/sin-git/lefthook.yml"
correr "$RAIZ/sin-git"
codigo "sin repo git sale 3" 3
tiene "sin repo git lo reporta" "FALLA git"
SALIDA="$(python3 -I "$SCRIPT" 2>&1)"
CODIGO=$?
codigo "sin argumentos sale 4" 4

# ---------- 7. sync-worktree-local-files.sh lo invoca ----------
MAIN="$RAIZ/main-sync"
WT="$RAIZ/wt-sync"
mkdir -p "$MAIN" && cd "$MAIN" && git init -q -b main .
printf 'pre-commit:\n  commands:\n    typecheck:\n      run: bun run typecheck\n    lint:\n      run: bun run lint\n' >lefthook.yml
printf '.env\n' >.gitignore
printf 'SECRETO=1\n' >.env
git add -A && git commit -qm base
git worktree add -q "$WT" -b wt >/dev/null 2>&1
SALIDA="$(bash "$AQUI/sync-worktree-local-files.sh" "$MAIN" "$WT" 2>&1)"
CODIGO=$?
codigo "sync-worktree-local-files.sh sale 0" 0
tiene "sync-worktree-local-files.sh reporta LOCK_OK" "LOCK_OK 2 comandos envueltos"
[ -f "$WT/lefthook-local.yml" ] && paso "sync deja lefthook-local.yml en el worktree" || fallo "sync deja lefthook-local.yml en el worktree"
if printf '%s\n' "$SALIDA" | grep -q '^summary: copied=1 '; then paso "sync sigue copiando los archivos locales"; else fallo "sync sigue copiando los archivos locales"; fi

# ---------- 8. lefthook dump (solo si esta instalado y funciona sin red) ----------
if command -v lefthook >/dev/null 2>&1; then
  correr "$RAIZ/repo2" --lock-dir "$RAIZ/locks2" >/dev/null 2>&1
  if (cd "$RAIZ/repo2" && timeout 20 lefthook dump >"$RAIZ/dump.txt" 2>/dev/null); then
    archivo_tiene "lefthook dump mezcla el archivo local (flock en typecheck)" "flock" "$RAIZ/dump.txt"
  else
    echo "AVISO lefthook no pudo volcar la config: se omite la comprobacion de dump"
  fi
else
  echo "AVISO lefthook no esta instalado: se omite la comprobacion de dump"
fi

# ---------- resultado ----------
cd "$AQUI" || true
if [ "$FALLOS" -eq 0 ]; then
  echo "RESULTADO: TODO_OK"
  exit 0
fi
echo "RESULTADO: FALLAS=$FALLOS"
exit 1
