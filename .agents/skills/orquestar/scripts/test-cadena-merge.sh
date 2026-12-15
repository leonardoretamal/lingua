#!/usr/bin/env bash
# test-cadena-merge.sh: pruebas de cadena-merge.sh sin red, con `gh` y los scripts hermanos falsos (ORQUESTAR_SCRIPTS).
# Escenarios: merge ok, compuerta rechaza (no sigue), dry-run, post-merge con aviso, YA_MERGEADO, errores de uso.
# Imprime una linea PASA/FALLA por comprobacion y `RESULTADO: TODO_OK` (codigo 0) o `RESULTADO: FALLAS=<n>` (codigo 1).
set -u
export LC_ALL=C
AQUI="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$AQUI/cadena-merge.sh"
RAIZ="$(mktemp -d "${TMPDIR:-/tmp}/cadena-merge-test.XXXXXX")" || { echo "RESULTADO: FALLAS=1"; exit 1; }
trap 'rm -rf -- "$RAIZ"' EXIT
TOTAL=0; FALLAS=0
mkdir -p "$RAIZ/bin" "$RAIZ/scripts"
cat >"$RAIZ/bin/gh" <<'SH'
#!/usr/bin/env bash
printf '%s\n' "$*" >>"$LOG_GH"
case "$*" in
  *reviews*) echo "  lithqube COMMENTED 2026-11-26" ;;
  *"merge_commit_sha"*) echo "abc1234" ;;
  *"--jq .head.sha"*|*"jq .head.sha"*) echo "headsha0000" ;;
  *comments*) echo "  comentario #1" ;;
  *) echo "headsha0000" ;;
esac
SH
chmod +x "$RAIZ/bin/gh"
mk() { printf '#!/usr/bin/env bash\n%s\n' "$2" >"$RAIZ/scripts/$1"; chmod +x "$RAIZ/scripts/$1"; }
mk hitos.sh 'echo "RESULTADO: hito_registrado"'
mk tablero-estado.sh 'echo "RESULTADO: ESTADO_ESCRITO"'
mk mover-tablero.sh 'echo "web#1 -> Done"; echo "RESULTADO: MOVIDO 1/1"'
comp() { mk compuerta-merge.sh "case \"\$*\" in *--dry-run*) echo 'RESULTADO: LISTA_PARA_MERGE'; exit 0 ;; esac; echo 'RESULTADO: $1'; exit $2"; }
correr() { LOG_GH="$RAIZ/gh.log"; : >"$LOG_GH"; SALIDA="$(env LOG_GH="$LOG_GH" ORQUESTAR_SCRIPTS="$RAIZ/scripts" PATH="$RAIZ/bin:$PATH" bash "$SCRIPT" "$@" 2>&1)"; CODIGO=$?; }
ok() { TOTAL=$((TOTAL + 1)); echo "PASA $1"; }
mal() { TOTAL=$((TOTAL + 1)); FALLAS=$((FALLAS + 1)); echo "FALLA $1"; printf '%s\n' "$SALIDA" | sed 's/^/    | /'; }
tiene() { if printf '%s\n' "$SALIDA" | grep -qF -- "$2"; then ok "$1"; else mal "$1 (falta: $2)"; fi; }
no_tiene() { if printf '%s\n' "$SALIDA" | grep -qF -- "$2"; then mal "$1 (sobra: $2)"; else ok "$1"; fi; }
cod() { if [ "$CODIGO" -eq "$2" ]; then ok "$1 (codigo $2)"; else mal "$1 (codigo $CODIGO, esperado $2)"; fi; }
BASE=(--repo o/r --pr 7 --base main --corrida c1 --unidad U1 --perfil p --repo-corto web --tarjetas "11 12")

comp "MERGEADO abc1234def" 0
correr "${BASE[@]}" --sin-ci
cod "merge ok sale 0" 0
tiene "merge ok: etapas en orden" "ETAPA tablero"
tiene "merge ok: CADENA_OK con el sha" "RESULTADO: CADENA_OK abc1234"
if [ "$(grep -c 'issues/1[12]/comments' "$RAIZ/gh.log")" -eq 2 ]; then ok "un comentario por tarjeta"; else mal "un comentario por tarjeta"; fi

comp "CI_FALLA" 2
correr "${BASE[@]}"
cod "compuerta que rechaza sale 2" 2
tiene "compuerta que rechaza: CADENA_FALLA" "RESULTADO: CADENA_FALLA compuerta CI_FALLA"
no_tiene "compuerta que rechaza: no toca el tablero" "ETAPA tablero"
if grep -q 'issues/1[12]/comments' "$RAIZ/gh.log"; then mal "compuerta que rechaza: no comenta"; else ok "compuerta que rechaza: no comenta"; fi

comp "CONFLICTO" 5
correr "${BASE[@]}"
tiene "conflicto: CADENA_FALLA" "CADENA_FALLA compuerta CONFLICTO"

comp "YA_MERGEADO abc1234" 0
correr "${BASE[@]}"
tiene "YA_MERGEADO sigue con el tablero" "ETAPA tablero"

comp "MERGEADO abc1234def" 0
correr "${BASE[@]}" --dry-run
cod "dry-run sale 0" 0
tiene "dry-run: CADENA_LISTA con el head" "RESULTADO: CADENA_LISTA headsha0000"
no_tiene "dry-run no toca el tablero" "ETAPA tablero"

comp "MERGEADO abc1234def" 0
mk mover-tablero.sh 'echo "ERROR"; exit 1'
correr "${BASE[@]}"
tiene "falla posterior al merge: aviso" "AVISO mover-tablero fallo"
tiene "falla posterior al merge: sigue y termina con avisos" "RESULTADO: CADENA_OK_CON_AVISOS abc1234"
mk mover-tablero.sh 'echo "RESULTADO: MOVIDO 1/1"'

correr --repo o/r
cod "sin --pr sale 4" 4
correr "${BASE[@]}" --bogus
cod "argumento desconocido sale 4" 4

if [ "$FALLAS" -eq 0 ]; then echo "RESULTADO: TODO_OK"; exit 0; fi
echo "RESULTADO: FALLAS=$FALLAS"; exit 1
