#!/usr/bin/env bash
# test-puerta-carga.sh: pruebas de puerta-carga.sh con un /proc falso (sin red, sin tocar /proc real).
#
# Uso:  test-puerta-carga.sh
#
# Crea una carpeta temporal con meminfo y loadavg inventados, ejecuta el script con ORQ_PROC_DIR y
# ORQ_NPROC, y comprueba escenarios: abierto, poca RAM, swap alto, carga alta, demasiados lideres,
# limites propios, motivos combinados, timeout, sondeo que acaba abriendo y errores de uso.
# Imprime una linea PASA/FALLA por comprobacion y una linea final `RESULTADO: TODO_OK` (codigo 0)
# o `RESULTADO: FALLAS=<n>` (codigo 1).

set -u
export LC_ALL=C

AQUI="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$AQUI/puerta-carga.sh"
RAIZ="$(mktemp -d "${TMPDIR:-/tmp}/puerta-carga-test.XXXXXX")" || {
  echo "error: no pude crear la carpeta temporal"
  echo "RESULTADO: FALLAS=1"
  exit 1
}
trap 'rm -rf -- "$RAIZ"' EXIT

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
no_tiene() { if printf '%s\n' "$SALIDA" | grep -qF -- "$2"; then fallo "$1 (sobra: $2)"; else paso "$1"; fi; }
codigo() { if [ "$CODIGO" -eq "$2" ]; then paso "$1 (codigo $2)"; else fallo "$1 (codigo $CODIGO, esperado $2)"; fi; }

# procdir <nombre> <memtotal_kb> <memavail_kb> <swaptotal_kb> <swapfree_kb> <load1>
procdir() {
  local d="$RAIZ/$1"
  mkdir -p "$d"
  # se escribe aparte y se renombra: el sondeo de puerta-carga nunca lee un meminfo a medias
  printf 'MemTotal: %s kB\nMemFree: 1000 kB\nMemAvailable: %s kB\nBuffers: 10 kB\nSwapTotal: %s kB\nSwapFree: %s kB\n' \
    "$2" "$3" "$4" "$5" >"$d/meminfo.nuevo"
  printf '%s 0.20 0.10 1/100 4242\n' "$6" >"$d/loadavg.nuevo"
  mv "$d/meminfo.nuevo" "$d/meminfo"
  mv "$d/loadavg.nuevo" "$d/loadavg"
}

# correr <proc-dir> <nproc> [args...]
correr() {
  local d="$1" n="$2"
  shift 2
  SALIDA="$(env ORQ_PROC_DIR="$RAIZ/$d" ORQ_NPROC="$n" bash "$SCRIPT" "$@" 2>&1)"
  CODIGO=$?
}

KB_GB=1048576

# ---------- 1. abierta ----------
procdir abierta $((16 * KB_GB)) $((8 * KB_GB)) 0 0 0.50
correr abierta 8
codigo "equipo holgado abre" 0
tiene "equipo holgado: linea PUERTA_ABIERTA" "PUERTA_ABIERTA activos=0 max=3 libre_gb=8.0 swap_pct=0.0 carga=0.50"

# ---------- 2. demasiados lideres ----------
procdir lideres $((16 * KB_GB)) $((8 * KB_GB)) 0 0 0.50
correr lideres 8 --activos 3
codigo "activos == max cierra" 1
tiene "activos == max: motivo lideres_al_maximo" "PUERTA_CERRADA lideres_al_maximo activos=3 max=3"
correr lideres 8 --activos 2
codigo "activos < max abre" 0

# ---------- 3. poca RAM ----------
procdir ram $((16 * KB_GB)) $((1 * KB_GB)) 0 0 0.50
correr ram 8
codigo "poca RAM cierra" 1
tiene "poca RAM: motivo ram_libre_baja y libre_gb=1.0" "PUERTA_CERRADA ram_libre_baja activos=0 max=3 libre_gb=1.0"
correr ram 8 --min-libre-gb 0.5
codigo "poca RAM con umbral 0.5 abre" 0

# ---------- 4. swap alto ----------
procdir swap $((16 * KB_GB)) $((8 * KB_GB)) $((4 * KB_GB)) $((1 * KB_GB)) 0.50
correr swap 8
codigo "swap usado al 75% cierra" 1
tiene "swap alto: motivo swap_alto y swap_pct=75.0" "PUERTA_CERRADA swap_alto activos=0 max=3 libre_gb=8.0 swap_pct=75.0"
correr swap 8 --max-swap-pct 80
codigo "swap al 75% con tope 80 abre" 0
procdir sinswap $((16 * KB_GB)) $((8 * KB_GB)) 0 0 0.50
correr sinswap 8
tiene "sin swap configurada swap_pct=0.0" "PUERTA_ABIERTA"
tiene "sin swap: swap_pct=0.0" "swap_pct=0.0"

# ---------- 5. carga alta ----------
procdir carga $((16 * KB_GB)) $((8 * KB_GB)) 0 0 13.00
correr carga 8
codigo "carga 13 con tope 12 (8*1.5) cierra" 1
tiene "carga alta: motivo carga_alta y carga=13.00" "PUERTA_CERRADA carga_alta activos=0 max=3 libre_gb=8.0 swap_pct=0.0 carga=13.00"
correr carga 8 --max-carga-por-nucleo 2
codigo "carga 13 con tope 16 abre" 0

# ---------- 6. max por defecto ----------
procdir poca $((4 * KB_GB)) $((3 * KB_GB)) 0 0 0.10
correr poca 8
tiene "4 GB y 8 nucleos: max por defecto 1" "PUERTA_ABIERTA activos=0 max=1"
procdir mucha $((64 * KB_GB)) $((32 * KB_GB)) 0 0 0.10
correr mucha 2
tiene "64 GB y 2 nucleos: max por defecto 1" "max=1"
correr mucha 64
tiene "64 GB y 64 nucleos: max por defecto 3" "max=3"

# ---------- 7. motivos combinados en orden ----------
procdir todo $((16 * KB_GB)) $((1 * KB_GB)) $((4 * KB_GB)) $((1 * KB_GB)) 20.00
correr todo 4 --activos 9
codigo "todos los motivos cierran" 1
tiene "motivos en orden fijo separados por ;" "PUERTA_CERRADA lideres_al_maximo;ram_libre_baja;swap_alto;carga_alta"

# ---------- 8. timeout ----------
procdir cerrada $((16 * KB_GB)) $((1 * KB_GB)) 0 0 0.10
SALIDA="$(env ORQ_PROC_DIR="$RAIZ/cerrada" ORQ_NPROC=8 ORQ_PUERTA_INTERVALO=0.2 bash "$SCRIPT" --esperar 1 2>&1)"
CODIGO=$?
codigo "--esperar sin que abra sale 2" 2
tiene "--esperar sin que abra imprime PUERTA_TIMEOUT" "PUERTA_TIMEOUT"
no_tiene "timeout no imprime veredicto de puerta" "PUERTA_ABIERTA"

# ---------- 9. sondeo que acaba abriendo ----------
procdir cambia $((16 * KB_GB)) $((1 * KB_GB)) 0 0 0.10
( sleep 0.4; procdir cambia $((16 * KB_GB)) $((8 * KB_GB)) 0 0 0.50 >/dev/null 2>&1 ) &
SALIDA="$(env ORQ_PROC_DIR="$RAIZ/cambia" ORQ_NPROC=8 ORQ_PUERTA_INTERVALO=0.2 bash "$SCRIPT" --esperar 10 2>&1)"
CODIGO=$?
wait
codigo "el sondeo abre cuando la maquina se libera" 0
tiene "el sondeo imprime PUERTA_ABIERTA" "PUERTA_ABIERTA"

# ---------- 10. uso y datos ----------
SALIDA="$(bash "$SCRIPT" --help 2>&1)"
CODIGO=$?
codigo "--help sale 0" 0
tiene "--help explica el uso" "uso: puerta-carga.sh"
SALIDA="$(bash "$SCRIPT" --inventado 2>&1)"
CODIGO=$?
codigo "opcion desconocida sale 4" 4
SALIDA="$(env ORQ_PROC_DIR="$RAIZ" ORQ_NPROC=8 bash "$SCRIPT" 2>&1)"
CODIGO=$?
codigo "sin meminfo sale 4" 4
tiene "sin meminfo lo dice" "no puedo leer"
SALIDA="$(env ORQ_PROC_DIR="$RAIZ/abierta" ORQ_NPROC=x bash "$SCRIPT" 2>&1)"
CODIGO=$?
codigo "nucleos invalidos salen 4" 4
SALIDA="$(env ORQ_PROC_DIR="$RAIZ/abierta" ORQ_NPROC=8 bash "$SCRIPT" --activos -1 2>&1)"
CODIGO=$?
codigo "--activos no numerico sale 4" 4
SALIDA="$(env ORQ_PROC_DIR="$RAIZ/abierta" ORQ_NPROC=8 bash "$SCRIPT" --esperar 2>&1)"
CODIGO=$?
codigo "--esperar sin valor sale 4" 4

# ---------- resultado ----------
if [ "$FALLOS" -eq 0 ]; then
  echo "RESULTADO: TODO_OK"
  exit 0
fi
echo "RESULTADO: FALLAS=$FALLOS"
exit 1
