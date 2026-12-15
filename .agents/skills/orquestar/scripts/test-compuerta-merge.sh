#!/usr/bin/env bash
# test-compuerta-merge.sh: pruebas de compuerta-merge.sh sin red, con un `gh` falso en el PATH que responde por endpoint
# con JSON preparado y registra las llamadas (PUT de merge, gh pr ready).
#
# Uso:  test-compuerta-merge.sh
#
# Escenarios: merge ok, head distinto (6), review CHANGES_REQUESTED de lithqube (7) y luego APPROVED (pasa), CI rojo (2),
# CI pendiente (2), sin evidencia de CI (9) y con --sin-ci (pasa), conflicto (5), base movida con solape (8) y sin solape
# (aviso y merge), ya mergeado, cerrado sin merge (3), dry-run sin PUT, rutas sensibles (informa y no bloquea),
# PUT 409 (6) y 405 (5), borrador, candado ocupado (4).
# Imprime una linea PASA/FALLA por comprobacion y una linea final `RESULTADO: TODO_OK` (codigo 0) o `RESULTADO: FALLAS=<n>` (codigo 1).
set -u
export LC_ALL=C

AQUI="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$AQUI/compuerta-merge.sh"
RAIZ="$(mktemp -d "${TMPDIR:-/tmp}/compuerta-merge-test.XXXXXX")" || { echo "error: no pude crear la carpeta temporal"; echo "RESULTADO: FALLAS=1"; exit 1; }
trap 'rm -rf -- "$RAIZ"' EXIT

TOTAL=0; FALLOS=0; SALIDA=""; CODIGO=0; FIX=""
GH_LOG="$RAIZ/gh.log"; : >"$GH_LOG"
CACHE="$RAIZ/cache"; mkdir -p "$CACHE"

HEAD=aaaa1111; MB=bbbb2222; MSHA=cccc3333

BIN="$RAIZ/bin"; mkdir -p "$BIN"
cat >"$BIN/gh" <<'SHIM'
#!/usr/bin/env bash
set -u
printf '%s\n' "$*" >>"${GH_LOG:-/dev/null}"
if [ "${1:-}" = pr ]; then exit 0; fi
metodo=GET; ruta=""
for a in "$@"; do
  case "$a" in
    PUT) metodo=PUT ;;
    repos/*) ruta="${a#repos/*/*/}"; ruta="${ruta%%\?*}" ;;
  esac
done
if [ "$metodo" = PUT ]; then
  if [ -e "$GH_FIX/put_falla" ]; then cat "$GH_FIX/put_falla" >&2; exit 1; fi
  : >"$GH_FIX/put_hecho"; echo '{"merged":true}'; exit 0
fi
sirve() { [ -e "$GH_FIX/$1" ] && cat "$GH_FIX/$1" || { echo "gh: Not Found (HTTP 404)" >&2; exit 1; }; }
case "$ruta" in
  pulls/*/reviews) n=$(cat "$GH_FIX/reviews_n" 2>/dev/null || echo 0); n=$((n + 1)); echo "$n" >"$GH_FIX/reviews_n"
                   if [ "$n" -ge 2 ] && [ -e "$GH_FIX/reviews_tarde.json" ]; then sirve reviews_tarde.json; else sirve reviews.json; fi ;;
  pulls/*/files) sirve files.json ;;
  pulls/*) if [ -e "$GH_FIX/put_hecho" ] && [ -e "$GH_FIX/pull_despues.json" ]; then sirve pull_despues.json; else sirve pull.json; fi ;;
  commits/*/check-runs) sirve checks.json ;;
  commits/*/status) sirve status.json ;;
  compare/main...*) sirve compare_base_head.json ;;
  compare/bbbb2222...main) sirve compare_mb_base.json ;;
  compare/cccc3333...main) sirve compare_merge.json ;;
  *) echo '{}' ;;
esac
SHIM
chmod +x "$BIN/gh"

paso() { TOTAL=$((TOTAL + 1)); echo "PASA $1"; }
fallo() { TOTAL=$((TOTAL + 1)); FALLOS=$((FALLOS + 1)); echo "FALLA $1"; printf '%s\n' "$SALIDA" | sed 's/^/    | /'; }
tiene() { if printf '%s\n' "$SALIDA" | grep -qF -- "$2"; then paso "$1"; else fallo "$1 (falta: $2)"; fi; }
no_tiene() { if printf '%s\n' "$SALIDA" | grep -qF -- "$2"; then fallo "$1 (sobra: $2)"; else paso "$1"; fi; }
codigo() { if [ "$CODIGO" -eq "$2" ]; then paso "$1 (codigo $2)"; else fallo "$1 (codigo $CODIGO, esperado $2)"; fi; }
hubo_put() { grep -q -- '-X PUT' "$GH_LOG"; }

PULL_OK='{"state":"open","merged":false,"draft":false,"mergeable":true,"mergeable_state":"clean","head":{"sha":"'$HEAD'"},"base":{"ref":"main"}}'
PULL_DESPUES='{"state":"closed","merged":true,"merge_commit_sha":"'$MSHA'","head":{"sha":"'$HEAD'"},"base":{"ref":"main"}}'
CHECKS_OK='{"check_runs":[{"name":"build","status":"completed","conclusion":"success"},{"name":"lint","status":"completed","conclusion":"skipped"}]}'
STATUS_VACIO='{"state":"pending","statuses":[]}'
COMPARE_AL_DIA='{"behind_by":0,"status":"ahead","merge_base_commit":{"sha":"'$MB'"}}'
FILES_OK='[{"filename":"src/app/page.tsx"},{"filename":"README.md"}]'

# escenario <nombre>: deja un caso feliz en $FIX; luego cada caso sobreescribe lo suyo
escenario() {
  FIX="$RAIZ/fix-$1"; rm -rf "$FIX"; mkdir -p "$FIX"
  printf '%s' "$PULL_OK" >"$FIX/pull.json"
  printf '%s' "$PULL_DESPUES" >"$FIX/pull_despues.json"
  printf '%s' '[]' >"$FIX/reviews.json"
  printf '%s' "$CHECKS_OK" >"$FIX/checks.json"
  printf '%s' "$STATUS_VACIO" >"$FIX/status.json"
  printf '%s' "$COMPARE_AL_DIA" >"$FIX/compare_base_head.json"
  printf '%s' '{"files":[]}' >"$FIX/compare_mb_base.json"
  printf '%s' '{"status":"behind"}' >"$FIX/compare_merge.json"
  printf '%s' "$FILES_OK" >"$FIX/files.json"
}
poner() { printf '%s' "$2" >"$FIX/$1"; }

correr() {
  : >"$GH_LOG"
  SALIDA="$(env GH_FIX="$FIX" GH_LOG="$GH_LOG" ORQUESTAR_CACHE="$CACHE" ORQUESTAR_POLL=0 PATH="$BIN:$PATH" \
    bash "$SCRIPT" --repo o/r --pr 5 --expect-head "$HEAD" "$@" 2>&1)"
  CODIGO=$?
}

# 1. merge ok
escenario ok; correr --subject "feat: algo"
codigo "merge ok" 0
tiene "merge ok: resultado" "RESULTADO: MERGEADO $MSHA"
if hubo_put && grep -q "sha=$HEAD" "$GH_LOG" && grep -q "commit_title=feat: algo" "$GH_LOG"; then paso "merge ok: PUT con sha y titulo"; else fallo "merge ok: PUT con sha y titulo"; fi
if [ -d "$CACHE/merge-o-r-main.lock" ]; then fallo "el candado se libera"; else paso "el candado se libera"; fi

# 2. head distinto
escenario head; poner pull.json '{"state":"open","merged":false,"mergeable":true,"head":{"sha":"dddd4444"},"base":{"ref":"main"}}'; correr
codigo "head distinto" 6; tiene "head distinto: resultado" "RESULTADO: HEAD_DISTINTO"
hubo_put && fallo "head distinto no hace PUT" || paso "head distinto no hace PUT"

# 3. review CHANGES_REQUESTED y luego APPROVED
escenario rev; poner reviews.json '[{"user":{"login":"lithqube"},"state":"CHANGES_REQUESTED"},{"user":{"login":"otro"},"state":"APPROVED"}]'; correr
codigo "CHANGES_REQUESTED de lithqube bloquea" 7; tiene "review: detalle" "BLOQUEADA_POR_REVIEW lithqube"
escenario rev2; poner reviews.json '[{"user":{"login":"lithqube"},"state":"CHANGES_REQUESTED"},{"user":{"login":"lithqube"},"state":"COMMENTED"},{"user":{"login":"lithqube"},"state":"APPROVED"}]'; correr
codigo "APPROVED posterior desbloquea" 0
escenario rev3; poner reviews.json '[{"user":{"login":"otro"},"state":"CHANGES_REQUESTED"}]'; correr
codigo "CHANGES_REQUESTED de otro no bloquea" 0
escenario rev4; poner reviews.json '[{"user":{"login":"lithqube"},"state":"CHANGES_REQUESTED"}]'; correr --bloquea-review nadie
codigo "--bloquea-review cambia el revisor" 0
# 3b. review que llega DURANTE la espera del CI (25-nov-2026: #485): la segunda lectura, justo antes del merge, lo ve y no hay PUT
escenario revt; poner reviews_tarde.json '[{"user":{"login":"lithqube"},"state":"CHANGES_REQUESTED"}]'; correr
codigo "CHANGES_REQUESTED tardio bloquea antes del PUT" 7; tiene "tardio: detalle" "BLOQUEADA_POR_REVIEW lithqube"
hubo_put && fallo "tardio: sin PUT" || paso "tardio: sin PUT"
if [ "$(cat "$FIX/reviews_n")" -ge 2 ]; then paso "los reviews se leen dos veces"; else fallo "los reviews se leen dos veces"; fi
escenario revt2; poner reviews_tarde.json '[{"user":{"login":"lithqube"},"state":"CHANGES_REQUESTED"},{"user":{"login":"lithqube"},"state":"APPROVED"}]'; correr
codigo "APPROVED tardio tras CHANGES_REQUESTED no bloquea" 0
# 3c. review COMMENTED: no bloquea pero avisa una sola vez
escenario revc; poner reviews.json '[{"user":{"login":"lithqube"},"state":"COMMENTED","submitted_at":"2026-11-25T18:16:51Z","commit_id":"fd8ac2e4ffff"}]'; correr
codigo "COMMENTED de lithqube no bloquea" 0
tiene "COMMENTED: aviso" "AVISO lithqube dejo un review COMMENTED (2026-11-25T18:16:51Z sobre fd8ac2e4)"
if [ "$(printf '%s\n' "$SALIDA" | grep -c 'AVISO lithqube dejo un review COMMENTED')" -eq 1 ]; then paso "COMMENTED avisa una sola vez"; else fallo "COMMENTED avisa una sola vez"; fi

# 4. CI
escenario ci; poner checks.json '{"check_runs":[{"name":"build","status":"completed","conclusion":"failure"},{"name":"lint","status":"completed","conclusion":"success"}]}'; correr
codigo "CI rojo" 2; tiene "CI rojo: nombres" "CI_FALLA build"
escenario ci2; poner status.json '{"state":"failure","statuses":[{"context":"vercel","state":"failure"}]}'; correr
codigo "status rojo" 2; tiene "status rojo: nombre" "CI_FALLA vercel"
escenario ci3; poner checks.json '{"check_runs":[{"name":"build","status":"in_progress","conclusion":null}]}'; correr --ci-timeout 1
codigo "CI pendiente agota el tiempo" 2; tiene "CI pendiente" "CI_PENDIENTE"
escenario ci4; poner checks.json '{"check_runs":[]}'; correr
codigo "sin evidencia de CI" 9; tiene "sin evidencia: resultado" "RESULTADO: SIN_EVIDENCIA_CI"
escenario ci5; poner checks.json '{"check_runs":[]}'; correr --sin-ci
codigo "--sin-ci continua" 0; tiene "--sin-ci avisa" "AVISO sin CI"

# 5. conflicto
escenario conf; poner pull.json '{"state":"open","merged":false,"mergeable":false,"mergeable_state":"dirty","head":{"sha":"'$HEAD'"},"base":{"ref":"main"}}'; correr
codigo "conflicto" 5; tiene "conflicto: resultado" "RESULTADO: CONFLICTO"

# 6. base movida
escenario beh; poner compare_base_head.json '{"behind_by":3,"status":"diverged","merge_base_commit":{"sha":"'$MB'"}}'; poner compare_mb_base.json '{"files":[{"filename":"README.md"},{"filename":"otro.txt"}]}'; correr
codigo "base movida con solape" 8; tiene "solape: archivos" "BASE_SE_MOVIO_CON_SOLAPE README.md"
hubo_put && fallo "solape no hace PUT" || paso "solape no hace PUT"
escenario beh2; poner compare_base_head.json '{"behind_by":3,"status":"diverged","merge_base_commit":{"sha":"'$MB'"}}'; poner compare_mb_base.json '{"files":[{"filename":"otro.txt"}]}'; correr
codigo "base movida sin solape mergea" 0; tiene "sin solape: aviso" "AVISO base adelantada sin solape (3 commits)"; tiene "sin solape: mergeado" "RESULTADO: MERGEADO"

# 7. ya mergeado / cerrado
escenario ya; poner pull.json "$PULL_DESPUES"; correr
codigo "ya mergeado" 0; tiene "ya mergeado: resultado" "RESULTADO: YA_MERGEADO $MSHA"
hubo_put && fallo "ya mergeado no hace PUT" || paso "ya mergeado no hace PUT"
escenario cer; poner pull.json '{"state":"closed","merged":false,"head":{"sha":"'$HEAD'"},"base":{"ref":"main"}}'; correr
codigo "cerrado sin merge" 3

# 8. dry-run
escenario dry; correr --dry-run
codigo "dry-run" 0; tiene "dry-run: resultado" "RESULTADO: LISTA_PARA_MERGE"
hubo_put && fallo "dry-run no hace PUT" || paso "dry-run no hace PUT"

# 9. rutas sensibles: informan y no bloquean
escenario sen; poner files.json '[{"filename":"db/migrations/001_x.sql"},{"filename":"src/lib/auth/session.ts"},{"filename":"src/payments/stripe.ts"},{"filename":"README.md"}]'; correr
codigo "rutas sensibles no bloquean" 0
tiene "sensible: migraciones" "SENSIBLE: migraciones db/migrations/001_x.sql"
tiene "sensible: auth" "SENSIBLE: auth/permisos src/lib/auth/session.ts"
tiene "sensible: pagos" "SENSIBLE: pagos src/payments/stripe.ts"
no_tiene "README no es sensible" "SENSIBLE: auth/permisos README.md"

# 10. errores del PUT
escenario p409; echo "gh: Conflict (HTTP 409)" >"$FIX/put_falla"; correr
codigo "PUT 409" 6
escenario p405; echo "gh: Method Not Allowed (HTTP 405)" >"$FIX/put_falla"; correr
codigo "PUT 405" 5
escenario p500; echo "gh: boom (HTTP 500)" >"$FIX/put_falla"; correr
codigo "PUT otro error" 69

# 11. borrador
escenario bor; poner pull.json '{"state":"open","merged":false,"draft":true,"mergeable":true,"mergeable_state":"clean","head":{"sha":"'$HEAD'"},"base":{"ref":"main"}}'; correr
codigo "borrador se marca listo y mergea" 0
if grep -q "^pr ready 5 --repo o/r" "$GH_LOG"; then paso "borrador: gh pr ready"; else fallo "borrador: gh pr ready"; fi
escenario bor2; poner pull.json '{"state":"open","merged":false,"draft":true,"mergeable":true,"mergeable_state":"clean","head":{"sha":"'$HEAD'"},"base":{"ref":"main"}}'; correr --dry-run
if grep -q "^pr ready" "$GH_LOG"; then fallo "dry-run no marca listo"; else paso "dry-run no marca listo"; fi

# 12. candado ocupado
escenario lock; mkdir -p "$CACHE/merge-o-r-main.lock"; correr --lock-timeout 1
codigo "candado ocupado agota el tiempo" 4; tiene "candado: resultado" "RESULTADO: LOCK_TIMEOUT"
[ -d "$CACHE/merge-o-r-main.lock" ] && paso "no borra un candado ajeno" || fallo "no borra un candado ajeno"
touch -d '3 hours ago' "$CACHE/merge-o-r-main.lock"; correr --stale-after 60
codigo "candado viejo se recupera" 0

# 13. uso
escenario uso; correr --base develop
codigo "base distinta" 64

if [ "$FALLOS" -eq 0 ]; then echo "RESULTADO: TODO_OK"; exit 0; fi
echo "RESULTADO: FALLAS=$FALLOS"; exit 1
