#!/usr/bin/env bash
# test-verificar-informe-antislop.sh: pruebas de verificar-informe-antislop.sh con informes de ejemplo. RESULTADO: TODO_OK o FALLAS=<n>.
set -u
AQUI="$(cd "$(dirname "$0")" && pwd)"; S="$AQUI/verificar-informe-antislop.sh"
T="$(mktemp -d "${TMPDIR:-/tmp}/antislop-informe-test.XXXXXX")"; trap 'rm -rf -- "$T"' EXIT
N=0; F=0
chk() { N=$((N+1)); if [ "$2" = "$3" ]; then echo "PASA $1"; else F=$((F+1)); echo "FALLA $1 (obtuvo $3, esperado $2)"; fi; }
cat >"$T/completo.md" <<'X'
antislop active: during (session override).
Leidas completas: antislop, antislop-ui, antislop-human, antislop-layoutmobile, antislop-copywriting y antislop-code.
X
"$S" "$T/completo.md" >/dev/null; chk "informe completo" 0 $?
cat >"$T/sin-anuncio.md" <<'X'
Leidas: antislop, antislop-ui, antislop-human, antislop-layoutmobile, antislop-copywriting, antislop-code.
X
"$S" "$T/sin-anuncio.md" >/dev/null; chk "sin anuncio falla" 1 $?
cat >"$T/sin-ui.md" <<'X'
antislop active: during (session override).
Leidas: antislop, antislop-human, antislop-layoutmobile, antislop-copywriting, antislop-code.
X
"$S" "$T/sin-ui.md" >/dev/null; chk "falta antislop-ui falla" 1 $?
"$S" "$T/sin-ui.md" | grep -q "FALTA skill antislop-ui"; chk "dice cual falta" 0 $?
cat >"$T/solo-core.md" <<'X'
antislop active: during (session override).
Leidas: antislop, antislop-copywriting, antislop-code. Unidad sin interfaz.
X
"$S" "$T/solo-core.md" --sin-ui >/dev/null; chk "sin interfaz no exige ui, human ni layoutmobile" 0 $?
"$S" "$T/solo-core.md" >/dev/null; chk "con interfaz si los exige" 1 $?
cat >"$T/prefijo.md" <<'X'
antislop active: during (session override).
Solo antislop-ui-extra, antislop-humanizer.
X
"$S" "$T/prefijo.md" >/dev/null; chk "un prefijo parecido no cuenta" 1 $?
"$S" "$T/no-existe.md" >/dev/null; chk "informe inexistente: error de uso" 4 $?
if [ "$F" -eq 0 ]; then echo "RESULTADO: TODO_OK"; exit 0; fi; echo "RESULTADO: FALLAS=$F"; exit 1
