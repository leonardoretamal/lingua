#!/usr/bin/env bash
# puerta-carga.sh: compuerta de carga antes de lanzar OTRO lider. Lee los valores REALES de la
# maquina (nunca numeros fijos de un proyecto) y dice si hay sitio para una unidad mas.
#
# Uso exacto:
#   puerta-carga.sh [--activos N] [--max M] [--min-libre-gb G] [--max-swap-pct P]
#                   [--max-carga-por-nucleo C] [--esperar SEG]
#
#   --activos N            lideres que ya estan corriendo (por defecto 0).
#   --max M                lideres a la vez como maximo. Por defecto
#                          min(3, floor(nucleos/2), floor(RAM_GB/2.5)), minimo 1.
#   --min-libre-gb G       GB de RAM disponible minima (MemAvailable). Por defecto 2.5.
#   --max-swap-pct P       porcentaje maximo de swap USADA. Por defecto 50.
#   --max-carga-por-nucleo C  load1 maximo por nucleo. Por defecto 1.5.
#   --esperar SEG          sondea hasta SEG segundos (cada 15 s) esperando que se abra; 0 = sin espera.
#
# Datos: MemTotal, MemAvailable, SwapTotal, SwapFree y loadavg salen de /proc/meminfo y
# /proc/loadavg; los nucleos de nproc. No usa red ni escribe nada.
#
# Variables de entorno (para pruebas): ORQ_PROC_DIR (carpeta con meminfo y loadavg),
# ORQ_NPROC (nucleos) y ORQ_PUERTA_INTERVALO (segundos entre sondeos, por defecto 15).
#
# Abre si se cumplen TODAS: activos < max, libre_gb >= G, swap_pct <= P y carga <= nucleos*C.
# Salida (una linea):
#   PUERTA_ABIERTA activos=<n> max=<m> libre_gb=<x> swap_pct=<y> carga=<z>
#   PUERTA_CERRADA <motivos separados por ;> activos=<n> max=<m> libre_gb=<x> swap_pct=<y> carga=<z>
#   PUERTA_TIMEOUT
# Motivos posibles: lideres_al_maximo, ram_libre_baja, swap_alto, carga_alta.
# Codigos: 0 abierta, 1 cerrada, 2 se acabo --esperar, 4 error de uso o de lectura de los datos.
set -uo pipefail
export LC_ALL=C

uso_texto() {
  cat <<'TXT'
uso: puerta-carga.sh [--activos N] [--max M] [--min-libre-gb G] [--max-swap-pct P]
                     [--max-carga-por-nucleo C] [--esperar SEG]

  --activos N              lideres corriendo ahora (defecto 0)
  --max M                  lideres a la vez (defecto min(3, nucleos/2, RAM_GB/2.5), minimo 1)
  --min-libre-gb G         GB de MemAvailable minima (defecto 2.5)
  --max-swap-pct P         % de swap usada maximo (defecto 50)
  --max-carga-por-nucleo C load1 maximo por nucleo (defecto 1.5)
  --esperar SEG            sondea cada 15 s hasta SEG segundos (defecto: sin espera)
  -h, --help               muestra esta ayuda

Salida: PUERTA_ABIERTA|PUERTA_CERRADA <motivos> <numeros>|PUERTA_TIMEOUT.
Codigos: 0 abierta, 1 cerrada, 2 timeout, 4 error de uso o datos.
TXT
}

error_datos() { # error_datos <mensaje>
  echo "error: $1" >&2
  exit 4
}

es_entero() { [[ "${1:-}" =~ ^[0-9]+$ ]]; }
es_decimal() { [[ "${1:-}" =~ ^[0-9]+([.][0-9]+)?$ ]]; }

activos=0
max=""
libre_min="2.5"
swap_max="50"
carga_max="1.5"
esperar=""

while [ "$#" -gt 0 ]; do
  case "$1" in
    --activos) [ "$#" -ge 2 ] || { uso_texto >&2; exit 4; }; activos="$2"; shift 2 ;;
    --activos=*) activos="${1#*=}"; shift ;;
    --max) [ "$#" -ge 2 ] || { uso_texto >&2; exit 4; }; max="$2"; shift 2 ;;
    --max=*) max="${1#*=}"; shift ;;
    --min-libre-gb) [ "$#" -ge 2 ] || { uso_texto >&2; exit 4; }; libre_min="$2"; shift 2 ;;
    --min-libre-gb=*) libre_min="${1#*=}"; shift ;;
    --max-swap-pct) [ "$#" -ge 2 ] || { uso_texto >&2; exit 4; }; swap_max="$2"; shift 2 ;;
    --max-swap-pct=*) swap_max="${1#*=}"; shift ;;
    --max-carga-por-nucleo) [ "$#" -ge 2 ] || { uso_texto >&2; exit 4; }; carga_max="$2"; shift 2 ;;
    --max-carga-por-nucleo=*) carga_max="${1#*=}"; shift ;;
    --esperar) [ "$#" -ge 2 ] || { uso_texto >&2; exit 4; }; esperar="$2"; shift 2 ;;
    --esperar=*) esperar="${1#*=}"; shift ;;
    -h|--help) uso_texto; exit 0 ;;
    *) echo "error: opcion desconocida: $1" >&2; uso_texto >&2; exit 4 ;;
  esac
done

es_entero "$activos" || error_datos "--activos debe ser un entero >= 0: '$activos'"
es_entero "$max" || { [ -z "$max" ] || error_datos "--max debe ser un entero >= 0: '$max'"; }
es_decimal "$libre_min" || error_datos "--min-libre-gb debe ser un numero >= 0: '$libre_min'"
es_decimal "$swap_max" || error_datos "--max-swap-pct debe ser un numero >= 0: '$swap_max'"
es_decimal "$carga_max" || error_datos "--max-carga-por-nucleo debe ser un numero >= 0: '$carga_max'"
[ -z "$esperar" ] || { es_entero "$esperar" || error_datos "--esperar debe ser un entero >= 0: '$esperar'"; }
intervalo="${ORQ_PUERTA_INTERVALO:-15}"
es_decimal "$intervalo" || error_datos "ORQ_PUERTA_INTERVALO debe ser un numero > 0: '$intervalo'"

PROC="${ORQ_PROC_DIR:-/proc}"
meminfo="$PROC/meminfo"
loadavg="$PROC/loadavg"
[ -r "$meminfo" ] || error_datos "no puedo leer $meminfo"
[ -r "$loadavg" ] || error_datos "no puedo leer $loadavg"

if [ -n "${ORQ_NPROC:-}" ]; then
  nucleos="$ORQ_NPROC"
else
  command -v nproc >/dev/null 2>&1 || error_datos "falta nproc en el PATH"
  nucleos="$(nproc 2>/dev/null)" || error_datos "nproc fallo"
fi
es_entero "$nucleos" && [ "$nucleos" -ge 1 ] || error_datos "numero de nucleos invalido: '$nucleos'"

valor_meminfo() { # valor_meminfo <Clave>  -> kB (falla si no esta)
  awk -v k="$1" 'BEGIN { encontrado = 0 }
    $1 == k":" { print $2; encontrado = 1; exit }
    END { if (!encontrado) exit 1 }' "$meminfo"
}

leer_metricas() {
  mem_total="$(valor_meminfo MemTotal)" || error_datos "falta MemTotal en $meminfo"
  mem_avail="$(valor_meminfo MemAvailable)" || error_datos "falta MemAvailable en $meminfo"
  swap_total="$(valor_meminfo SwapTotal)" || error_datos "falta SwapTotal en $meminfo"
  swap_free="$(valor_meminfo SwapFree)" || error_datos "falta SwapFree en $meminfo"
  load1="$(awk 'NR == 1 { print $1; exit }' "$loadavg")" || error_datos "no pude leer $loadavg"
  es_entero "$mem_total" || error_datos "MemTotal no es un numero de kB: '$mem_total'"
  es_entero "$mem_avail" || error_datos "MemAvailable no es un numero de kB: '$mem_avail'"
  es_entero "$swap_total" || error_datos "SwapTotal no es un numero de kB: '$swap_total'"
  es_entero "$swap_free" || error_datos "SwapFree no es un numero de kB: '$swap_free'"
  es_decimal "$load1" || error_datos "loadavg invalido: '$load1'"
}

leer_metricas

if [ -z "$max" ]; then
  ram_gb=$((mem_total / 1048576))
  max="$(awk -v c="$nucleos" -v r="$ram_gb" 'BEGIN {
    m = int(c / 2); if (m > 3) m = 3
    p = int(r / 2.5); if (p < m) m = p
    if (m < 1) m = 1
    printf "%d", m
  }')"
fi
es_entero "$max" || error_datos "no pude calcular --max"

# Deja en las variables estado/motivos/libre_gb/swap_pct/carga el veredicto de este sondeo.
evaluar() {
  local salida
  salida="$(awk -v activos="$activos" -v max="$max" -v gmin="$libre_min" -v pmax="$swap_max" \
    -v cmax="$carga_max" -v nucleos="$nucleos" -v mt="$mem_total" -v ma="$mem_avail" \
    -v st="$swap_total" -v sf="$swap_free" -v l1="$load1" 'BEGIN {
    libre = ma / 1048576
    swap = (st > 0) ? (st - sf) * 100 / st : 0
    limite = nucleos * cmax
    motivos = ""
    if (activos + 0 >= max + 0) motivos = "lideres_al_maximo"
    if (libre + 0 < gmin + 0) motivos = (motivos == "" ? "" : motivos ";") "ram_libre_baja"
    if (swap + 0 > pmax + 0) motivos = (motivos == "" ? "" : motivos ";") "swap_alto"
    if (l1 + 0 > limite + 0) motivos = (motivos == "" ? "" : motivos ";") "carga_alta"
    printf "%s|%s|%.1f|%.1f|%.2f\n", (motivos == "" ? "ABIERTA" : "CERRADA"), motivos, libre, swap, l1
  }')" || error_datos "fallo al evaluar las metricas"
  IFS='|' read -r estado motivos libre_gb swap_pct carga <<<"$salida"
}

numeros() {
  printf 'activos=%s max=%s libre_gb=%s swap_pct=%s carga=%s' "$activos" "$max" "$libre_gb" "$swap_pct" "$carga"
}

empezar="$(date +%s)"
while :; do
  leer_metricas
  evaluar
  if [ "$estado" = "ABIERTA" ]; then
    echo "PUERTA_ABIERTA $(numeros)"
    exit 0
  fi
  if [ -z "$esperar" ]; then
    echo "PUERTA_CERRADA $motivos $(numeros)"
    exit 1
  fi
  ahora="$(date +%s)"
  transcurrido=$((ahora - empezar))
  if [ "$transcurrido" -ge "$esperar" ]; then
    echo "PUERTA_TIMEOUT"
    exit 2
  fi
  # Duerme el intervalo, nunca mas alla del tiempo que queda.
  pausa="$(awk -v a="$intervalo" -v b=$((esperar - transcurrido)) 'BEGIN { print (a + 0 < b + 0) ? a : b }')"
  sleep "$pausa"
done
