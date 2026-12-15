#!/usr/bin/env bash
# test-hitos-etapas.sh: pruebas del subcomando `hitos.sh etapas <corrida>`.
#
# Uso:  test-hitos-etapas.sh
#
# Crea un $HITOS_DIR temporal (el mismo mecanismo que usa hitos.sh para ubicar el log:
# $HITOS_DIR/hitos-<corrida>.log), escribe hitos con horas fijas y comprueba la tabla de etapas
# estandar (lanzamiento, lider_listo, cierre_listo, verificador_listo, push, pr_abierto), las
# transiciones mas lentas, el tiempo de pared, las unidades con etapas faltantes, las etapas
# repetidas (vale la primera), los hitos que no son etapa (se ignoran), el log vacio, las lineas
# mal formadas y que `resumen`/`listar` sigan igual.
# Imprime una linea PASA/FALLA por comprobacion y una linea final `RESULTADO: TODO_OK` (codigo 0)
# o `RESULTADO: FALLAS=<n>` (codigo 1).

set -u
export LC_ALL=C

AQUI="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$AQUI/hitos.sh"
RAIZ="$(mktemp -d "${TMPDIR:-/tmp}/hitos-etapas-test.XXXXXX")" || {
  echo "error: no pude crear la carpeta temporal"
  echo "RESULTADO: FALLAS=1"
  exit 1
}
trap 'rm -rf -- "$RAIZ"' EXIT
HD="$RAIZ/hitos"
mkdir -p "$HD"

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
regex() { if printf '%s\n' "$SALIDA" | grep -qE -- "$2"; then paso "$1"; else fallo "$1 (falta /$2/)"; fi; }
no_regex() { if printf '%s\n' "$SALIDA" | grep -qE -- "$2"; then fallo "$1 (sobra /$2/)"; else paso "$1"; fi; }
codigo() { if [ "$CODIGO" -eq "$2" ]; then paso "$1 (codigo $2)"; else fallo "$1 (codigo $CODIGO, esperado $2)"; fi; }

correr() {
  SALIDA="$(env HITOS_DIR="$HD" bash "$SCRIPT" "$@" 2>&1)"
  CODIGO=$?
}

cat >"$HD/hitos-c1.log" <<'LOG'
2026-10-08T10:00:00Z|A:lanzamiento|
2026-10-08T10:05:00Z|B:lanzamiento|
2026-10-08T10:10:00Z|A:lider_listo|
2026-10-08T10:11:00Z|A:nota_intermedia|no es etapa
2026-10-08T10:25:00Z|A:cierre_listo|
2026-10-08T10:30:00Z|A:verificador_listo|
2026-10-08T10:40:00Z|A:push|
2026-10-08T10:45:00Z|A:pr_abierto|
2026-10-08T11:05:00Z|B:pr_abierto|
2026-10-08T10:00:00Z|C:lanzamiento|
2026-13-99T99:99:99Z|A:lanzamiento|fecha imposible
esto no es un hito
LOG

cat >"$HD/hitos-c2.log" <<'LOG'
2026-10-08T10:00:00Z|D:lanzamiento|
2026-10-08T10:30:00Z|D:lanzamiento|repetida, vale la primera
2026-10-08T10:40:00Z|D:pr_abierto|
LOG

# ---------- 1. tabla por unidad ----------
correr etapas c1
codigo "etapas sale 0" 0
tiene "etapas termina con RESULTADO: etapas_ok" "RESULTADO: etapas_ok"
tiene "etapas anuncia la corrida" "Corrida: c1"
tiene "etapas lista las etapas estandar en orden" "Etapas estandar (en orden): lanzamiento, lider_listo, cierre_listo, verificador_listo, push, pr_abierto"
regex "unidad A: minutos de cada etapa" '^A +10\.0 +15\.0 +5\.0 +10\.0 +5\.0 +-$'
regex "unidad B: solo lanzamiento (60.0) y el resto '-'" '^B +60\.0 +- +- +- +- +-$'
regex "unidad C: sin etapas posteriores, todo '-'" '^C +- +- +- +- +- +-$'
regex "fila TOTAL suma cada columna" '^TOTAL +70\.0 +15\.0 +5\.0 +10\.0 +5\.0 +-$'
no_regex "el hito que no es etapa no crea una columna" 'nota_intermedia'

# ---------- 2. transiciones y pared ----------
tiene "cabecera de transiciones" "Transiciones mas lentas:"
tiene "1a transicion: B lanzamiento -> pr_abierto 60.0" "1) B: lanzamiento -> pr_abierto  60.0 min"
tiene "2a transicion: A lider_listo -> cierre_listo 15.0" "2) A: lider_listo -> cierre_listo  15.0 min"
tiene "3a transicion: A lanzamiento -> lider_listo 10.0" "3) A: lanzamiento -> lider_listo  10.0 min"
no_regex "solo muestra tres transiciones" '4\)'
tiene "pared de la corrida (10:00 a 11:05 = 65.0)" "Pared: 65.0 min de 2026-10-08T10:00:00Z a 2026-10-08T11:05:00Z"
no_regex "las lineas mal formadas no entran" '13-99'

# ---------- 2b. etapa repetida: vale la primera ----------
correr etapas c2
codigo "corrida con etapa repetida sale 0" 0
regex "etapa repetida: vale la primera (10:00 a 10:40 = 40.0)" '^D +40\.0 +- +- +- +- +-$'
no_regex "no aparece la duracion de la repeticion (10.0)" '^D +10\.0'

# ---------- 3. log vacio ----------
: >"$HD/hitos-vacia.log"
correr etapas vacia
codigo "log vacio sale 0" 0
tiene "log vacio lo dice" "Sin hitos registrados."
tiene "log vacio termina con RESULTADO: sin_hitos" "RESULTADO: sin_hitos"

# ---------- 4. errores ----------
correr etapas no-existe
codigo "corrida inexistente sale 2" 2
tiene "corrida inexistente lo dice" "no existe el archivo de hitos de la corrida 'no-existe'"
correr etapas
codigo "sin argumentos sale 4" 4
tiene "sin argumentos muestra el uso con etapas" "etapas <corrida>"
correr etapas c1 extra
codigo "sobran argumentos: 4" 4
correr etapas "../mala"
codigo "nombre de corrida invalido: 4" 4

# ---------- 5. los subcomandos existentes siguen igual ----------
correr resumen c1
codigo "resumen sigue saliendo 0" 0
tiene "resumen conserva su encabezado" "Corrida: c1"
tiene "resumen conserva su estado" "RESULTADO: resumen_ok"
tiene "resumen conserva el detalle por unidad" "Unidad A ("
correr listar
codigo "listar sigue saliendo 0" 0
tiene "listar sigue listando las corridas" "corrida c1:"

# ---------- resultado ----------
if [ "$FALLOS" -eq 0 ]; then
  echo "RESULTADO: TODO_OK"
  exit 0
fi
echo "RESULTADO: FALLAS=$FALLOS"
exit 1
