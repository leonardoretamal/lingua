#!/usr/bin/env bash
# test-ci-agotado.sh: pruebas de ci-agotado.sh sin red, con un `gh` falso en el PATH que devuelve
# JSON preparado para cada escenario.
#
# Uso:  test-ci-agotado.sh
#
# Escenarios: sin corridas, todo en verde, anotacion de pagos/spending limit, fallo rapido (menos
# de 5 s), fallo lento (no consulta anotaciones), corrida mas nueva en curso, api que falla en cada
# paso, JSON invalido, gh ausente, --rama (se envia codificada) y errores de uso.
# Imprime una linea PASA/FALLA por comprobacion y una linea final `RESULTADO: TODO_OK` (codigo 0)
# o `RESULTADO: FALLAS=<n>` (codigo 1).

set -u
export LC_ALL=C

AQUI="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$AQUI/ci-agotado.sh"
RAIZ="$(mktemp -d "${TMPDIR:-/tmp}/ci-agotado-test.XXXXXX")" || {
  echo "error: no pude crear la carpeta temporal"
  echo "RESULTADO: FALLAS=1"
  exit 1
}
trap 'rm -rf -- "$RAIZ"' EXIT

TOTAL=0
FALLOS=0
SALIDA=""
CODIGO=0
FIX=""
GH_LOG="$RAIZ/gh.log"
: >"$GH_LOG"

BIN="$RAIZ/bin"
mkdir -p "$BIN"
cat >"$BIN/gh" <<'SHIM'
#!/usr/bin/env bash
set -u
printf '%s\n' "$*" >>"${GH_LOG:-/dev/null}"
ruta="${2:-}"
case "$ruta" in
  */check-runs/*/annotations)
    [ -e "$GH_FIX/fallar_anotaciones" ] && exit 1
    cat "$GH_FIX/anotaciones.json"
    ;;
  */actions/runs/*/jobs)
    [ -e "$GH_FIX/fallar_jobs" ] && exit 1
    cat "$GH_FIX/jobs.json"
    ;;
  */actions/runs[?]*)
    [ -e "$GH_FIX/fallar_runs" ] && exit 1
    cat "$GH_FIX/runs.json"
    ;;
  *)
    echo '{}'
    ;;
esac
SHIM
chmod +x "$BIN/gh"

# PATH minimo (sin gh) para el escenario de gh ausente
MIN="$RAIZ/min"
mkdir -p "$MIN"
for t in python3 mktemp rm; do ln -s "$(command -v "$t")" "$MIN/$t"; done

paso() { TOTAL=$((TOTAL + 1)); echo "PASA $1"; }
fallo() {
  TOTAL=$((TOTAL + 1))
  FALLOS=$((FALLOS + 1))
  echo "FALLA $1"
  printf '%s\n' "$SALIDA" | sed 's/^/    | /'
}
tiene() { if printf '%s\n' "$SALIDA" | grep -qF -- "$2"; then paso "$1"; else fallo "$1 (falta: $2)"; fi; }
no_tiene() { if printf '%s\n' "$SALIDA" | grep -qF -- "$2"; then fallo "$1 (sobra: $2)"; else paso "$1"; fi; }
codigo() { if [ "$CODIGO" -eq "$2" ]; then paso "$1 (codigo $2)"; else fallo "$1 (codigo $CODIGO, esperado $2)"; fi; }

# escenario <nombre> <runs.json> <jobs.json> <anotaciones.json>
escenario() {
  FIX="$RAIZ/fix-$1"
  mkdir -p "$FIX"
  printf '%s' "$2" >"$FIX/runs.json"
  printf '%s' "$3" >"$FIX/jobs.json"
  printf '%s' "$4" >"$FIX/anotaciones.json"
}

correr() {
  : >"$GH_LOG"
  SALIDA="$(env GH_FIX="$FIX" GH_LOG="$GH_LOG" PATH="$BIN:$PATH" bash "$SCRIPT" "$@" 2>&1)"
  CODIGO=$?
}

RUNS_UNO='{"total_count":1,"workflow_runs":[{"id":1234,"status":"completed","conclusion":"failure"}]}'
RUNS_VERDE='{"total_count":2,"workflow_runs":[{"id":1236,"status":"completed","conclusion":"success"},{"id":1235,"status":"completed","conclusion":"success"}]}'
JOB_CERO='{"jobs":[{"id":99,"name":"build","conclusion":"failure","started_at":"2026-11-20T10:00:00Z","completed_at":"2026-11-20T10:00:00Z","steps":[]}]}'
JOB_RAPIDO='{"jobs":[{"id":99,"name":"build","conclusion":"failure","started_at":"2026-11-20T10:00:00Z","completed_at":"2026-11-20T10:00:02Z","steps":[{"name":"Checkout","status":"completed","conclusion":"failure"}]}]}'
JOB_LENTO='{"jobs":[{"id":99,"name":"build","conclusion":"failure","started_at":"2026-11-20T10:00:00Z","completed_at":"2026-11-20T10:05:00Z","steps":[{"name":"Checkout","status":"completed","conclusion":"success"}]}]}'
ANOT_PAGOS='[{"message":"The job was not started because recent account payments have failed or your spending limit needs to be increased."}]'
ANOT_LIMITE='[{"message":"Your spending limit needs to be increased."}]'
ANOT_PAGOS2='[{"message":"We could not start this job because payments have failed."}]'
ANOT_NORMAL='[{"message":"Process completed with exit code 1."}]'
ANOT_VACIO='[]'

# ---------- 0. startup_failure: los workflows ni arrancan ----------
RUNS_ARRANQUE='{"total_count":3,"workflow_runs":[{"id":2001,"status":"completed","conclusion":"startup_failure"},{"id":2000,"status":"completed","conclusion":"startup_failure"},{"id":1999,"status":"completed","conclusion":"success"}]}'
RUNS_ARRANQUE_UNO='{"total_count":2,"workflow_runs":[{"id":2003,"status":"completed","conclusion":"startup_failure"},{"id":2002,"status":"completed","conclusion":"success"}]}'
RUNS_ARRANQUE_SOLO='{"total_count":1,"workflow_runs":[{"id":2004,"status":"completed","conclusion":"startup_failure"}]}'
escenario arranque "$RUNS_ARRANQUE" "$JOB_CERO" "$ANOT_VACIO"
correr owner/repo
codigo "dos startup_failure sale 11" 11
tiene "dos startup_failure: CI_NO_ARRANCA con el run mas reciente" "CI_NO_ARRANCA run=2001"
escenario arranque-uno "$RUNS_ARRANQUE_UNO" "$JOB_CERO" "$ANOT_VACIO"
correr owner/repo
codigo "un startup_failure con exito previo sale 0" 0
tiene "un startup_failure con exito previo: CI_OK" "CI_OK"
escenario arranque-solo "$RUNS_ARRANQUE_SOLO" "$JOB_CERO" "$ANOT_VACIO"
correr owner/repo
codigo "unica corrida en startup_failure sale 11" 11
tiene "unica corrida en startup_failure: CI_NO_ARRANCA" "CI_NO_ARRANCA run=2004"

# ---------- 1. sin corridas ----------
escenario sin-corridas '{"total_count":0,"workflow_runs":[]}' "$JOB_CERO" "$ANOT_PAGOS"
correr owner/repo
codigo "sin corridas sale 0" 0
tiene "sin corridas lo dice" "CI_SIN_CORRIDAS"
no_tiene "sin corridas no consulta jobs" "CI_AGOTADO"

# ---------- 2. todo en verde ----------
escenario verde "$RUNS_VERDE" "$JOB_CERO" "$ANOT_PAGOS"
correr owner/repo
codigo "todas exitosas sale 0" 0
tiene "todas exitosas: CI_OK" "CI_OK"
if grep -q "runs/1234/jobs" "$GH_LOG"; then fallo "sin fallos no consulta jobs"; else paso "sin fallos no consulta jobs"; fi

# ---------- 3. agotado por pagos ----------
escenario pagos "$RUNS_UNO" "$JOB_CERO" "$ANOT_PAGOS"
correr owner/repo
codigo "pagos fallidos sale 10" 10
tiene "pagos fallidos: CI_AGOTADO con el run" "CI_AGOTADO run=1234"
if grep -q "check-runs/99/annotations" "$GH_LOG"; then paso "consulta las anotaciones del job sin steps"; else fallo "consulta las anotaciones del job sin steps"; fi

# ---------- 4. variantes de frase ----------
escenario limite "$RUNS_UNO" "$JOB_CERO" "$ANOT_LIMITE"
correr owner/repo
codigo "spending limit sale 10" 10
tiene "spending limit: CI_AGOTADO" "CI_AGOTADO run=1234"

escenario pagos2 "$RUNS_UNO" "$JOB_CERO" "$ANOT_PAGOS2"
correr owner/repo
codigo "payments have failed sale 10" 10
tiene "payments have failed: CI_AGOTADO" "CI_AGOTADO run=1234"

# ---------- 5. fallo rapido (2 s) ----------
escenario rapido "$RUNS_UNO" "$JOB_RAPIDO" "$ANOT_PAGOS"
correr owner/repo
codigo "fallo en 2 s con pagos sale 10" 10
tiene "fallo en 2 s: CI_AGOTADO" "CI_AGOTADO run=1234"

escenario rapido-normal "$RUNS_UNO" "$JOB_RAPIDO" "$ANOT_NORMAL"
correr owner/repo
codigo "fallo rapido sin la frase sale 0" 0
tiene "fallo rapido sin la frase: CI_OK" "CI_OK"

# ---------- 6. fallo lento: no consulta anotaciones ----------
escenario lento "$RUNS_UNO" "$JOB_LENTO" "$ANOT_PAGOS"
correr owner/repo
codigo "fallo lento sale 0" 0
tiene "fallo lento: CI_OK" "CI_OK"
if grep -q "check-runs" "$GH_LOG"; then fallo "un fallo lento no consulta anotaciones"; else paso "un fallo lento no consulta anotaciones"; fi

escenario vacio "$RUNS_UNO" "$JOB_CERO" "$ANOT_VACIO"
correr owner/repo
codigo "job sin steps y sin anotaciones sale 0" 0
tiene "job sin steps y sin anotaciones: CI_OK" "CI_OK"

# ---------- 7. la mas nueva esta en curso ----------
escenario en-curso '{"total_count":2,"workflow_runs":[{"id":2000,"status":"in_progress","conclusion":null},{"id":1234,"status":"completed","conclusion":"failure"}]}' "$JOB_CERO" "$ANOT_PAGOS"
correr owner/repo
codigo "ignora la corrida en curso y usa la fallida" 10
tiene "corrida en curso: CI_AGOTADO run=1234" "CI_AGOTADO run=1234"

# ---------- 8. fallos de API ----------
escenario falla-runs "$RUNS_UNO" "$JOB_CERO" "$ANOT_PAGOS"
touch "$FIX/fallar_runs"
correr owner/repo
codigo "api de corridas caida no bloquea" 0
tiene "api de corridas caida: CI_DESCONOCIDO api_runs" "CI_DESCONOCIDO api_runs"

escenario falla-jobs "$RUNS_UNO" "$JOB_CERO" "$ANOT_PAGOS"
touch "$FIX/fallar_jobs"
correr owner/repo
codigo "api de jobs caida no bloquea" 0
tiene "api de jobs caida: CI_DESCONOCIDO api_jobs" "CI_DESCONOCIDO api_jobs"

escenario falla-anot "$RUNS_UNO" "$JOB_CERO" "$ANOT_PAGOS"
touch "$FIX/fallar_anotaciones"
correr owner/repo
codigo "api de anotaciones caida no bloquea" 0
tiene "api de anotaciones caida: CI_DESCONOCIDO api_annotations" "CI_DESCONOCIDO api_annotations"

escenario json-malo 'esto no es json' "$JOB_CERO" "$ANOT_PAGOS"
correr owner/repo
codigo "json invalido no bloquea" 0
tiene "json invalido: CI_DESCONOCIDO json_runs" "CI_DESCONOCIDO json_runs"

# ---------- 9. gh ausente ----------
FIX="$RAIZ/fix-sin-gh"
SALIDA="$(env PATH="$MIN" "$BASH" "$SCRIPT" owner/repo 2>&1)"
CODIGO=$?
codigo "sin gh sale 0" 0
tiene "sin gh: CI_DESCONOCIDO gh_ausente" "CI_DESCONOCIDO gh_ausente"

# ---------- 10. --rama se envia codificada ----------
escenario rama "$RUNS_UNO" "$JOB_CERO" "$ANOT_PAGOS"
correr owner/repo --rama feat/x
codigo "--rama funciona" 10
if grep -q "branch=feat%2Fx" "$GH_LOG"; then paso "--rama se envia codificada"; else fallo "--rama se envia codificada"; fi

# ---------- 11. uso ----------
SALIDA="$(bash "$SCRIPT" --help 2>&1)"
CODIGO=$?
codigo "--help sale 0" 0
tiene "--help explica el uso" "uso: ci-agotado.sh"
SALIDA="$(bash "$SCRIPT" 2>&1)"
CODIGO=$?
codigo "sin argumentos sale 4" 4
SALIDA="$(bash "$SCRIPT" "sin-barra" 2>&1)"
CODIGO=$?
codigo "repo sin owner/ sale 4" 4
SALIDA="$(bash "$SCRIPT" owner/repo --rama 2>&1)"
CODIGO=$?
codigo "--rama sin valor sale 4" 4
SALIDA="$(bash "$SCRIPT" owner/repo --otra 2>&1)"
CODIGO=$?
codigo "opcion desconocida sale 4" 4

# ---------- resultado ----------
if [ "$FALLOS" -eq 0 ]; then
  echo "RESULTADO: TODO_OK"
  exit 0
fi
echo "RESULTADO: FALLAS=$FALLOS"
exit 1
