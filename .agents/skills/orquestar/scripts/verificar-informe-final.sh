#!/usr/bin/env bash
# verificar-informe-final.sh: comprueba MECANICAMENTE que el informe final de /orquestar (Fase 7) tiene la forma de
# templates/informe-final.md: texto plano (sin tablas, encabezados #, negritas, backticks ni > fuera de los bloques de codigo), las
# piezas obligatorias en su orden, el formato fijo de cada bloque de ticket y el separador de 40 guiones solo entre bloques.
# Solo lee el archivo. Se corre SIEMPRE antes de entregar el informe; sin INFORME_OK no se entrega (corrida tablero-20261126-1039: el
# primer informe salio con tablas y negritas y hubo que rehacerlo).
#
# Uso:  verificar-informe-final.sh <informe.md> [--sin-tablero] [--sin-ci]
#   --sin-tablero  la corrida no uso modo tablero: no exige BLOQUEO MODO TABLERO
#   --sin-ci       no exige la seccion ESTADO DE CI POR PR (repos sin CI)
# Salida: una linea `FALLA <que>` por carencia y `RESULTADO: INFORME_OK` (0) o `RESULTADO: INFORME_FALLA` (1). Error de uso: 4.
set -u
export LC_ALL=C
archivo=""; tablero=1; ci=1
while [ $# -gt 0 ]; do
  case "$1" in
    --sin-tablero) tablero=0; shift ;;
    --sin-ci) ci=0; shift ;;
    -h|--help) sed -n 2,13p "$0"; exit 0 ;;
    -*) echo "opcion desconocida: $1"; echo "RESULTADO: ERROR_USO"; exit 4 ;;
    *) archivo="$1"; shift ;;
  esac
done
[ -n "$archivo" ] && [ -r "$archivo" ] || { echo "falta el informe o no se puede leer: ${archivo:-}"; echo "RESULTADO: ERROR_USO"; exit 4; }
fallas=0
falla() { echo "FALLA $1"; fallas=$((fallas + 1)); }
SEP='----------------------------------------'

# Lineas fuera de bloques de codigo, numeradas
fuera="$(awk '/^```/ { dentro = !dentro; next } !dentro { print NR "\t" $0 }' "$archivo")"
texto() { printf '%s\n' "$fuera" | cut -f2-; }

# --- formato plano ---
n=$(printf '%s\n' "$fuera" | awk -F'\t' '$2 ~ /^#/ { c++ } END { print c + 0 }'); [ "$n" -eq 0 ] || falla "$n encabezado(s) con # fuera de bloques de codigo"
n=$(printf '%s\n' "$fuera" | awk -F'\t' '$2 ~ /\*\*/ { c++ } END { print c + 0 }'); [ "$n" -eq 0 ] || falla "$n linea(s) con negritas (**)"
n=$(printf '%s\n' "$fuera" | awk -F'\t' '$2 ~ /`/ { c++ } END { print c + 0 }'); [ "$n" -eq 0 ] || falla "$n linea(s) con backticks fuera de bloques de codigo"
n=$(printf '%s\n' "$fuera" | awk -F'\t' '$2 ~ /^>/ { c++ } END { print c + 0 }'); [ "$n" -eq 0 ] || falla "$n linea(s) con blockquote (>)"
n=$(printf '%s\n' "$fuera" | awk -F'\t' '$2 ~ /^[ \t]*\|/ || gsub(/\|/, "|", $2) >= 2 { c++ } END { print c + 0 }'); [ "$n" -eq 0 ] || falla "$n linea(s) que parecen tabla (|)"
n=$(grep -c -E $'\xe2\x80\x94|\xe2\x80\x93' "$archivo"); [ "$n" -eq 0 ] || falla "$n linea(s) con raya larga o media"

# --- piezas obligatorias ---
tiene() { texto | grep -qxF -- "$1"; }
[ "$ci" -eq 0 ] || tiene "ESTADO DE CI POR PR" || falla "falta el titulo ESTADO DE CI POR PR"
for t in "PRs DE ESTA CORRIDA" "LISTA FINAL" "TIEMPO Y MÁQUINA" "RESUMEN GENERAL" "MIGRACIONES" "VARIABLES DE ENTORNO" "MODELOS Y VARIANTES" "ISSUES CREADOS EN ESTA CORRIDA"; do
  tiene "$t" || falla "falta el titulo $t"
done
[ "$tablero" -eq 0 ] || tiene "BLOQUE MODO TABLERO" || falla "falta el titulo BLOQUE MODO TABLERO"

# --- orden: CI antes que PRs, y la ultima seccion es ISSUES CREADOS ---
ult=$(texto | grep -E '^[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ0-9 ,.()/:#+-]{5,}$' | tail -1)
[ "$ult" = "ISSUES CREADOS EN ESTA CORRIDA" ] || falla "la ultima seccion debe ser ISSUES CREADOS EN ESTA CORRIDA (es: $ult)"
if [ "$ci" -eq 1 ]; then
  l1=$(printf '%s\n' "$fuera" | awk -F'\t' '$2 == "ESTADO DE CI POR PR" { print $1; exit }'); l2=$(printf '%s\n' "$fuera" | awk -F'\t' '$2 == "PRs DE ESTA CORRIDA" { print $1; exit }')
  [ -z "$l1" ] || [ -z "$l2" ] || [ "$l1" -lt "$l2" ] || falla "ESTADO DE CI POR PR debe ir arriba de PRs DE ESTA CORRIDA"
fi

# --- bloques de ticket ---
bloques=$(texto | grep -cE '^ISSUES? #[0-9]')
[ "$bloques" -ge 1 ] || falla "no hay ningun bloque de ticket (ISSUE # o ISSUES #)"
for t in "PASO A PASO PARA PROBARLO" "QUÉ SE SOLUCIONÓ Y QUÉ SE ESPERA DE ESTE TICKET"; do
  c=$(texto | grep -cxF -- "$t"); [ "$c" -ge "$bloques" ] || falla "cada bloque de ticket lleva $t ($c de $bloques)"
done
# MIGRACIONES y VARIABLES DE ENTORNO: una por bloque mas la global
for t in "MIGRACIONES" "VARIABLES DE ENTORNO"; do
  c=$(texto | grep -cxF -- "$t"); [ "$c" -ge $((bloques + 1)) ] || falla "$t debe estar en cada bloque de ticket y en el resumen global ($c, esperado al menos $((bloques + 1)))"
done
c=$(texto | grep -cE '^PR: https://'); [ "$c" -ge "$bloques" ] || falla "cada bloque de ticket lleva su linea PR: con la URL completa ($c de $bloques)"

# --- separadores: exactamente bloques-1, nunca primero ni ultimo, solo entre bloques ---
seps=$(texto | grep -cxF -- "$SEP")
[ "$bloques" -lt 1 ] || [ "$seps" -eq $((bloques - 1)) ] || falla "separadores de 40 guiones: hay $seps y debe haber $((bloques - 1)) (solo entre bloques de ticket)"
primero=$(texto | grep -v '^[[:space:]]*$' | head -1); [ "$primero" != "$SEP" ] || falla "el informe no puede empezar con el separador"
ultimo=$(texto | grep -v '^[[:space:]]*$' | tail -1); [ "$ultimo" != "$SEP" ] || falla "el informe no puede terminar con el separador"

if [ "$fallas" -eq 0 ]; then echo "RESULTADO: INFORME_OK"; exit 0; fi
echo "RESULTADO: INFORME_FALLA"; exit 1
