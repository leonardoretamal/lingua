#!/usr/bin/env bash
# ci-agotado.sh: preflight de minutos de GitHub Actions AGOTADOS antes de esperar un CI que nunca
# va a arrancar. Solo LEE la API con `gh api` (nunca escribe ni dispara nada) y nunca bloquea: si no
# puede saberlo, lo dice y devuelve 0.
#
# Uso exacto:
#   ci-agotado.sh <owner/repo> [--rama <rama>]
#
# Que hace:
#   1. Pide las 3 ultimas corridas de workflow (repos/<repo>/actions/runs?per_page=3, con &branch=
#      si se pasa --rama) y toma la mas reciente TERMINADA con conclusion failure.
#   2. Lista sus jobs (repos/<repo>/actions/runs/<id>/jobs) y se queda con los que no tienen ningun
#      step o que fallaron en menos de 5 s (sintoma de que GitHub ni los arranco).
#   3. Lee sus anotaciones (repos/<repo>/check-runs/<job>/annotations) y si alguna menciona
#      «recent account payments have failed», «spending limit» o «payments have failed», avisa.
#
# Salida (una linea):
#   CI_AGOTADO run=<id>            hay minutos agotados o limite de gasto (codigo 10).
#   CI_NO_ARRANCA run=<id>         las ultimas corridas terminan en startup_failure: los workflows ni arrancan (archivo de
#                                  workflow invalido, politica de Actions o facturacion; la causa exacta pide permisos de admin)
#                                  (codigo 11). Se trata como CI no disponible: los e2e de la unidad se corren en local antes de
#                                  empujar y el merge solo con la decision del usuario («sin CI»).
#   CI_SIN_CORRIDAS                el repo no tiene corridas (codigo 0).
#   CI_OK                          no hay senal de agotamiento (codigo 0).
#   CI_DESCONOCIDO <causa>         falta gh, la API fallo o el JSON no se pudo leer (codigo 0).
# Causas: gh_ausente, sin_python3, sin_mktemp, sin_temporal, api_runs, json_runs, api_jobs,
# json_jobs, api_annotations, json_annotations.
# Codigos: 0 sin senal (o no se pudo saber), 10 agotado, 11 no arranca (startup_failure), 4 error de uso.

set -uo pipefail
export LC_ALL=C

uso_texto() {
  cat <<'TXT'
uso: ci-agotado.sh <owner/repo> [--rama <rama>]

  <owner/repo>  repositorio a revisar (solo lectura con gh api)
  --rama        limita la busqueda a esa rama
  -h, --help    muestra esta ayuda

Salida: CI_AGOTADO run=<id> (codigo 10), CI_NO_ARRANCA run=<id> (codigo 11), CI_SIN_CORRIDAS, CI_OK o CI_DESCONOCIDO <causa> (codigo 0).
TXT
}

desconocido() { # desconocido <causa>
  echo "CI_DESCONOCIDO $1"
  exit 0
}

repo=""
rama=""
while [ "$#" -gt 0 ]; do
  case "$1" in
    --rama) [ "$#" -ge 2 ] || { uso_texto >&2; exit 4; }; rama="$2"; shift 2 ;;
    --rama=*) rama="${1#*=}"; shift ;;
    -h|--help) uso_texto; exit 0 ;;
    -*) echo "error: opcion desconocida: $1" >&2; uso_texto >&2; exit 4 ;;
    *)
      [ -z "$repo" ] || { echo "error: sobra el argumento: $1" >&2; uso_texto >&2; exit 4; }
      repo="$1"
      shift
      ;;
  esac
done

[ -n "$repo" ] || { uso_texto >&2; exit 4; }
[[ "$repo" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || {
  echo "error: el repositorio debe ser owner/repo: '$repo'" >&2
  exit 4
}

command -v gh >/dev/null 2>&1 || desconocido gh_ausente
command -v python3 >/dev/null 2>&1 || desconocido sin_python3
command -v mktemp >/dev/null 2>&1 || desconocido sin_mktemp

# Pedido de solo lectura con tope de 30 s: un gh colgado no debe frenar la corrida.
pedir_api() { # pedir_api <ruta>
  if command -v timeout >/dev/null 2>&1; then
    timeout 30 gh api "$1" 2>/dev/null
  else
    gh api "$1" 2>/dev/null
  fi
}

TMP="$(mktemp -d "${TMPDIR:-/tmp}/ci-agotado.XXXXXX")" || desconocido sin_temporal
# shellcheck disable=SC2064  # queremos el valor de ahora, no una variable futura
trap "rm -rf -- '$TMP'" EXIT

ruta="repos/$repo/actions/runs?per_page=3"
if [ -n "$rama" ]; then
  rama_enc="$(python3 -I -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1], safe=""))' "$rama" 2>/dev/null)" ||
    desconocido sin_python3
  ruta="$ruta&branch=$rama_enc"
fi

json="$(pedir_api "$ruta")" || desconocido api_runs
printf '%s' "$json" >"$TMP/runs.json"

corridas="$(python3 -I - "$TMP/runs.json" <<'PY' 2>/dev/null
import json, sys

try:
    with open(sys.argv[1], encoding="utf-8") as f:
        datos = json.load(f)
except Exception:
    sys.exit(3)
runs = datos.get("workflow_runs")
if not isinstance(runs, list):
    sys.exit(3)
print(len(runs))
for r in runs:
    print("%s\t%s\t%s" % (r.get("id", ""), r.get("status", ""), r.get("conclusion") or ""))
PY
)" || desconocido json_runs

total="$(printf '%s\n' "$corridas" | awk 'NR == 1 { print $1; exit }')"
case "$total" in
  ''|*[!0-9]*) desconocido json_runs ;;
esac
[ "$total" -gt 0 ] || { echo "CI_SIN_CORRIDAS"; exit 0; }

# startup_failure: los workflows ni arrancan (no hay jobs ni anotaciones que leer). Con 2 o mas de las ultimas
# corridas en startup_failure, o con la mas reciente terminada en startup_failure y ninguna exitosa, el CI no esta disponible.
arranque="$(printf '%s\n' "$corridas" | awk -F'\t' 'NR > 1 && $2 == "completed" && $3 == "startup_failure" { n++; if (id == "") id = $1 } NR > 1 && $2 == "completed" && $3 == "success" { ok++ } NR > 1 && $2 == "completed" { fin++; if (fin == 1) primero = $3 } END { if (n >= 2 || (n >= 1 && ok == 0 && primero == "startup_failure")) print id }')"
if [ -n "$arranque" ]; then
  echo "CI_NO_ARRANCA run=$arranque"
  exit 11
fi

run_id="$(printf '%s\n' "$corridas" | awk -F'\t' 'NR > 1 && $2 == "completed" && $3 == "failure" { print $1; exit }')"
[ -n "$run_id" ] || { echo "CI_OK"; exit 0; }

json="$(pedir_api "repos/$repo/actions/runs/$run_id/jobs")" || desconocido api_jobs
printf '%s' "$json" >"$TMP/jobs.json"

candidatos="$(python3 -I - "$TMP/jobs.json" <<'PY' 2>/dev/null
import json, sys
from datetime import datetime

def instante(texto):
    if not texto:
        return None
    try:
        return datetime.fromisoformat(texto.replace("Z", "+00:00"))
    except Exception:
        return None

try:
    with open(sys.argv[1], encoding="utf-8") as f:
        datos = json.load(f)
except Exception:
    sys.exit(3)
jobs = datos.get("jobs")
if not isinstance(jobs, list):
    sys.exit(3)
for job in jobs:
    steps = job.get("steps") or []
    candidato = len(steps) == 0
    if not candidato and (job.get("conclusion") or "") == "failure":
        inicio = instante(job.get("started_at"))
        fin = instante(job.get("completed_at"))
        if inicio is not None and fin is not None and (fin - inicio).total_seconds() < 5:
            candidato = True
    if candidato:
        print(job.get("id"))
PY
)" || desconocido json_jobs

for job in $candidatos; do
  case "$job" in
    ''|*[!0-9]*) continue ;;
  esac
  json="$(pedir_api "repos/$repo/check-runs/$job/annotations")" || desconocido api_annotations
  printf '%s' "$json" >"$TMP/annotations.json"
  if ! golpe="$(python3 -I - "$TMP/annotations.json" <<'PY' 2>/dev/null
import json, sys

FRASES = ("recent account payments have failed", "spending limit", "payments have failed")

try:
    with open(sys.argv[1], encoding="utf-8") as f:
        datos = json.load(f)
except Exception:
    sys.exit(3)
if isinstance(datos, dict):
    datos = [datos]
if not isinstance(datos, list):
    sys.exit(3)
for anotacion in datos:
    if not isinstance(anotacion, dict):
        continue
    mensaje = (anotacion.get("message") or "").lower()
    if any(frase in mensaje for frase in FRASES):
        print("1")
        break
else:
    print("0")
PY
  )"; then
    desconocido json_annotations
  fi
  if [ "$golpe" = "1" ]; then
    echo "CI_AGOTADO run=$run_id"
    exit 10
  fi
done

echo "CI_OK"
exit 0
