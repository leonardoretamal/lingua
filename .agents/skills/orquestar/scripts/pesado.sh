#!/usr/bin/env bash
# pesado.sh: ejecuta un comando PESADO (build de produccion, suite completa, E2E, integracion
# completa) dentro de un "turno", para que varios lideres no saturen la maquina a la vez.
#
#   pesado.sh [-t SEGUNDOS] [-s SLOTS] [-q] -- <comando> [args...]
#
#   -t  tope en segundos del comando, contado DESPUES de obtener el turno (la espera del
#       turno no cuenta). Sin -t no hay tope.
#   -s  cuantos comandos pesados a la vez como maximo en toda la maquina. Por defecto se
#       calcula con las especificaciones REALES de esta maquina cada vez que se llama
#       (nunca un numero fijo): min(nucleos/2, RAM_GB/3), minimo 1. Tambien vale la variable
#       ORQUESTAR_SLOTS.
#   -q  no escribe avisos de espera.
#
# El comando corre con prioridad baja (nice 10, ionice clase 3 si existe) para que la maquina
# siga respondiendo. Devuelve el codigo de salida del comando (124 si se acabo el tope).
# La espera es por condicion (un candado libre), no por tiempo fijo.
set -uo pipefail

limit=""
slots="${ORQUESTAR_SLOTS:-}"
quiet=0
while getopts "t:s:q" opt; do
  case "$opt" in
    t) limit="$OPTARG" ;;
    s) slots="$OPTARG" ;;
    q) quiet=1 ;;
    *) echo "uso: pesado.sh [-t SEG] [-s SLOTS] [-q] -- comando..." >&2; exit 2 ;;
  esac
done
shift $((OPTIND - 1))
[ "${1:-}" = "--" ] && shift
[ "$#" -ge 1 ] || { echo "pesado.sh: falta el comando" >&2; exit 2; }

if [ -z "$slots" ]; then
  cores="$(nproc 2>/dev/null || echo 2)"
  ram_gb="$(awk '/MemTotal/ {printf "%d", $2/1024/1024}' /proc/meminfo 2>/dev/null || echo 4)"
  by_cpu=$((cores / 2))
  by_ram=$((ram_gb / 3))
  slots=$((by_cpu < by_ram ? by_cpu : by_ram))
  [ "$slots" -ge 1 ] || slots=1
fi

dir="${ORQUESTAR_SLOTS_DIR:-$HOME/.cache/orquestar/slots}"
mkdir -p "$dir"

# Toma el primer slot libre; si todos estan ocupados espera a que alguno se libere.
fd=""
announced=0
while :; do
  i=0
  while [ "$i" -lt "$slots" ]; do
    exec {fd}>"$dir/pesado.$i.lock"
    if flock -n "$fd"; then
      break 2
    fi
    exec {fd}>&-
    i=$((i + 1))
  done
  if [ "$quiet" -eq 0 ] && [ "$announced" -eq 0 ]; then
    echo "pesado: esperando turno ($slots a la vez como maximo): $*" >&2
    announced=1
  fi
  sleep 1
done

[ "$announced" -eq 1 ] && [ "$quiet" -eq 0 ] && echo "pesado: turno obtenido (slot $i)" >&2

runner=(nice -n 10)
command -v ionice >/dev/null 2>&1 && runner=(ionice -c 3 nice -n 10)
if [ -n "$limit" ]; then
  runner+=(timeout "$limit")
fi
"${runner[@]}" "$@"
exit $?
