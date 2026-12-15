#!/usr/bin/env bash
# test-verificar-informe-final.sh: pruebas de verificar-informe-final.sh con informes de ejemplo. RESULTADO: TODO_OK o FALLAS=<n>.
set -u
AQUI="$(cd "$(dirname "$0")" && pwd)"; S="$AQUI/verificar-informe-final.sh"
T="$(mktemp -d "${TMPDIR:-/tmp}/informe-final-test.XXXXXX")"; trap 'rm -rf -- "$T"' EXIT
N=0; F=0
chk() { N=$((N+1)); if [ "$2" = "$3" ]; then echo "PASA $1"; else F=$((F+1)); echo "FALLA $1 (obtuvo $3, esperado $2)"; fi; }
SEP='----------------------------------------'
bloque() { cat <<B
ISSUE #$1: titulo de prueba (PR $2, CI: sin CI)

PR: https://github.com/o/r/pull/$2 (mergeado a main el 2026-11-26)

PASO A PASO PARA PROBARLO
1. Abrir la pantalla y comprobar lo esperado.

QUÉ SE SOLUCIONÓ Y QUÉ SE ESPERA DE ESTE TICKET
La pantalla funciona; queda fuera lo que no pertenece al ticket.

MIGRACIONES
Sin migraciones nuevas.

VARIABLES DE ENTORNO
Sin variables de entorno nuevas.
B
}
bueno() {
cat <<'B'
ESTADO DE CI POR PR
- r#10: sin CI (startup_failure), decidido por Leonardo.

PRs DE ESTA CORRIDA
- r#10 (mergeado): https://github.com/o/r/pull/10

LISTA FINAL
- ISSUE #1: PR 10, mergeado.

TIEMPO Y MÁQUINA
Reloj total: 6 h.

RESUMEN GENERAL
Se entregó la pantalla.

B
bloque 1 10; echo; echo "$SEP"; echo; bloque 2 11
cat <<'B'

MIGRACIONES
Sin migraciones nuevas.

VARIABLES DE ENTORNO
Sin variables de entorno nuevas.

BLOQUE MODO TABLERO
Las tarjetas están en Done.

MODELOS Y VARIANTES
DeepSeek V4.1 Flash high.

MENSAJE PARA CRISTHIAN

```
Cristhian, el CI está roto.
```

ISSUES CREADOS EN ESTA CORRIDA
Ninguno.
B
}
bueno >"$T/ok.md"; "$S" "$T/ok.md" >/dev/null; chk "informe correcto" 0 $?
sed 's/^LISTA FINAL$/**LISTA FINAL**/' "$T/ok.md" >"$T/negrita.md"; "$S" "$T/negrita.md" >/dev/null; chk "negritas fallan" 1 $?
{ cat "$T/ok.md"; printf '\n| a | b |\n|---|---|\n'; } >"$T/tabla.md"; "$S" "$T/tabla.md" >/dev/null; chk "tablas fallan" 1 $?
sed 's/^RESUMEN GENERAL$/# RESUMEN GENERAL/' "$T/ok.md" >"$T/h.md"; "$S" "$T/h.md" >/dev/null; chk "encabezado # falla" 1 $?
sed 's/^TIEMPO Y MÁQUINA$/Tiempo/' "$T/ok.md" >"$T/sin-tiempo.md"; "$S" "$T/sin-tiempo.md" --sin-tablero >/dev/null; chk "falta TIEMPO Y MÁQUINA falla" 1 $?
sed 's/^BLOQUE MODO TABLERO$/OTRA COSA/' "$T/ok.md" >"$T/sin-tab.md"; "$S" "$T/sin-tab.md" >/dev/null; chk "falta modo tablero falla" 1 $?
"$S" "$T/sin-tab.md" --sin-tablero >/dev/null; chk "--sin-tablero no lo exige" 0 $?
grep -v "^$SEP\$" "$T/ok.md" >"$T/sin-sep.md"; "$S" "$T/sin-sep.md" >/dev/null; chk "falta el separador entre bloques falla" 1 $?
{ echo "$SEP"; cat "$T/ok.md"; } >"$T/sep-inicio.md"; "$S" "$T/sep-inicio.md" >/dev/null; chk "separador al inicio falla" 1 $?
{ cat "$T/ok.md"; echo; echo "$SEP"; } >"$T/sep-final.md"; "$S" "$T/sep-final.md" >/dev/null; chk "separador al final falla" 1 $?
{ cat "$T/ok.md"; printf '\nTEXTO EXTRA FINAL\nalgo\n'; } >"$T/ultimo.md"; "$S" "$T/ultimo.md" >/dev/null; chk "ISSUES CREADOS debe ser la ultima seccion" 1 $?
sed 's/^PR: https.*$/PR: pendiente/' "$T/ok.md" >"$T/sin-url.md"; "$S" "$T/sin-url.md" >/dev/null; chk "falta la URL del PR en un bloque falla" 1 $?
sed '0,/^VARIABLES DE ENTORNO$/{//d}' "$T/ok.md" >"$T/sin-var.md"; "$S" "$T/sin-var.md" >/dev/null; chk "falta VARIABLES DE ENTORNO en un bloque falla" 1 $?
{ cat "$T/ok.md"; printf '\nraya — larga\n'; } >"$T/raya.md"; "$S" "$T/raya.md" >/dev/null; chk "raya larga falla" 1 $?
"$S" "$T/no-existe.md" >/dev/null; chk "informe inexistente: error de uso" 4 $?
if [ "$F" -eq 0 ]; then echo "RESULTADO: TODO_OK"; exit 0; fi; echo "RESULTADO: FALLAS=$F"; exit 1
