#!/usr/bin/env bash
# verificar-informe-antislop.sh: comprueba MECANICAMENTE que el informe de un lider (o de su correccion) trae la evidencia de antislop:
# el anuncio `antislop active: during (session override).` y las seis skills leidas por nombre (antislop, antislop-ui, antislop-human,
# antislop-layoutmobile, antislop-copywriting, antislop-code). Solo lee el archivo; no ejecuta nada. Se corre sobre CADA informe final
# de un lider, tambien los de correccion (corrida tablero-20261126-1039: 2 de 8 lideres de correccion omitieron antislop-ui o el anuncio).
#
# Uso:
#   verificar-informe-antislop.sh <informe.md> [--sin-ui]       (--sin-ui: la unidad no tiene interfaz; no exige antislop-ui, -human ni -layoutmobile)
# Salida: una linea `FALTA <que>` por cada carencia y la ultima `RESULTADO: ANTISLOP_INFORME_OK` (codigo 0) o `RESULTADO: ANTISLOP_INFORME_FALTA` (codigo 1).
# Codigos: 0 completo, 1 faltan piezas, 4 error de uso.
set -u
export LC_ALL=C
archivo=""; sin_ui=0
while [ $# -gt 0 ]; do
  case "$1" in
    --sin-ui) sin_ui=1; shift ;;
    -h|--help) sed -n 2,11p "$0"; exit 0 ;;
    -*) echo "opcion desconocida: $1"; echo "RESULTADO: ERROR_USO"; exit 4 ;;
    *) archivo="$1"; shift ;;
  esac
done
[ -n "$archivo" ] && [ -r "$archivo" ] || { echo "falta el informe o no se puede leer: ${archivo:-}"; echo "RESULTADO: ERROR_USO"; exit 4; }
faltas=0
falta() { echo "FALTA $1"; faltas=$((faltas + 1)); }
grep -qiF 'antislop active: during' "$archivo" || falta "anuncio «antislop active: during (session override).»"
for s in antislop antislop-code antislop-copywriting; do
  grep -qE "(^|[^A-Za-z-])$s([^A-Za-z-]|\$)" "$archivo" || falta "skill $s"
done
if [ "$sin_ui" -eq 0 ]; then
  for s in antislop-ui antislop-human antislop-layoutmobile; do
    grep -qE "(^|[^A-Za-z-])$s([^A-Za-z-]|\$)" "$archivo" || falta "skill $s"
  done
fi
if [ "$faltas" -eq 0 ]; then echo "RESULTADO: ANTISLOP_INFORME_OK"; exit 0; fi
echo "RESULTADO: ANTISLOP_INFORME_FALTA"; exit 1
