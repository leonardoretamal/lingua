#!/usr/bin/env bash
# cadena-merge.sh: la transicion de merge del modo tablero como UNA cadena con estados explicitos, pensada para correr en segundo
# plano con aviso al terminar (regla global «TODO es asincrono y encadenado»). Reemplaza a las cadenas escritas a mano: una de ellas
# detecto mal una linea del log y mergeo antes de tiempo (corrida tablero-20261126-1039).
#
# Uso:
#   cadena-merge.sh --repo <owner/repo> --pr <n> --base <rama> --corrida <id> --unidad <U> --perfil <perfil> --repo-corto <web> \
#       --tarjetas "<issue> <issue> ..." [--sin-ci] [--repo-local <ruta>] [--worktree <ruta>] [--sin-comentarios] [--dry-run]
#
# Etapas (cada una imprime `ETAPA <nombre>` y su resultado):
#   1 reviews    lee los reviews de lithqube (informa, no decide; la compuerta los vuelve a leer dos veces)
#   2 compuerta  compuerta-merge.sh con --expect-head del head ACTUAL del PR (con --sin-ci solo si se pasa el flag)
#   3 tablero    hito `<unidad>:merge`, etapa Done, tarjetas a Done y un comentario en cada issue (REST)
#   4 principal  git fetch y pull --ff-only de la rama base en --repo-local
#   5 worktree   git worktree remove (sin --force) y prune de --worktree
# Las etapas 1 y 2 deciden: si la compuerta no devuelve MERGEADO o YA_MERGEADO, la cadena termina con
# `RESULTADO: CADENA_FALLA compuerta <resultado>` (codigo 2) y NO sigue. Las etapas 3 a 5 son posteriores al merge: si una falla se
# anota `AVISO <etapa> fallo` y la cadena sigue; al final `RESULTADO: CADENA_OK <sha>` (codigo 0) o `CADENA_OK_CON_AVISOS <sha>` (codigo 0).
# --dry-run: ejecuta solo las etapas 1 y 2 con la compuerta en --dry-run y termina con `RESULTADO: CADENA_LISTA <head>` (codigo 0).
# Variable ORQUESTAR_SCRIPTS: carpeta de los scripts hermanos (por defecto, la de este archivo; sirve para las pruebas).
# Codigos: 0 bien, 2 la compuerta no mergeo, 4 error de uso.
set -u
export LC_ALL=C
AQUI="$(cd "$(dirname "$0")" && pwd)"
DIR="${ORQUESTAR_SCRIPTS:-$AQUI}"

repo=""; pr=""; base="main"; corrida=""; unidad=""; perfil=""; corto=""; tarjetas=""; sinci=0; local_repo=""; worktree=""; comentarios=1; dry=0
usage() { sed -n 2,26p "$0"; }
while [ $# -gt 0 ]; do
  case "$1" in
    --repo) repo=${2:-}; shift 2 ;;
    --pr) pr=${2:-}; shift 2 ;;
    --base) base=${2:-}; shift 2 ;;
    --corrida) corrida=${2:-}; shift 2 ;;
    --unidad) unidad=${2:-}; shift 2 ;;
    --perfil) perfil=${2:-}; shift 2 ;;
    --repo-corto) corto=${2:-}; shift 2 ;;
    --tarjetas) tarjetas=${2:-}; shift 2 ;;
    --sin-ci) sinci=1; shift ;;
    --repo-local) local_repo=${2:-}; shift 2 ;;
    --worktree) worktree=${2:-}; shift 2 ;;
    --sin-comentarios) comentarios=0; shift ;;
    --dry-run) dry=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "argumento desconocido: $1"; echo "RESULTADO: ERROR_USO"; exit 4 ;;
  esac
done
case "$pr" in ''|*[!0-9]*) echo "falta --pr numerico"; echo "RESULTADO: ERROR_USO"; exit 4 ;; esac
[[ "$repo" =~ ^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]] || { echo "falta --repo owner/repo"; echo "RESULTADO: ERROR_USO"; exit 4; }
if [ "$dry" -eq 0 ]; then
  [ -n "$corrida" ] && [ -n "$unidad" ] && [ -n "$perfil" ] && [ -n "$corto" ] && [ -n "$tarjetas" ] || { echo "faltan --corrida, --unidad, --perfil, --repo-corto o --tarjetas"; echo "RESULTADO: ERROR_USO"; exit 4; }
fi

avisos=0
aviso() { echo "AVISO $1 fallo"; avisos=$((avisos + 1)); }

echo "ETAPA reviews"
gh api "repos/$repo/pulls/$pr/reviews" --jq '.[] | select(.user.login=="lithqube") | "  lithqube \(.state) \(.submitted_at)"' 2>/dev/null || echo "  (no se pudieron leer)"

echo "ETAPA compuerta"
head=$(gh api "repos/$repo/pulls/$pr" --jq .head.sha 2>/dev/null) || head=""
[ -n "$head" ] || { echo "RESULTADO: CADENA_FALLA compuerta sin_head"; exit 2; }
echo "  head=$head"
args=(--repo "$repo" --pr "$pr" --expect-head "$head" --base "$base")
[ "$sinci" -eq 1 ] && args+=(--sin-ci)
[ "$dry" -eq 1 ] && args+=(--dry-run)
salida=$("$DIR/compuerta-merge.sh" "${args[@]}" 2>&1); rc=$?
printf '%s\n' "$salida" | tail -8 | sed 's/^/  /'
res=$(printf '%s\n' "$salida" | sed -n 's/^RESULTADO: //p' | tail -1)
if [ "$dry" -eq 1 ]; then
  case "$res" in LISTA_PARA_MERGE*) echo "RESULTADO: CADENA_LISTA $head"; exit 0 ;; *) echo "RESULTADO: CADENA_FALLA compuerta ${res:-sin_resultado}"; exit 2 ;; esac
fi
case "$res" in
  MERGEADO*|YA_MERGEADO*) ;;
  *) echo "RESULTADO: CADENA_FALLA compuerta ${res:-sin_resultado} (codigo $rc)"; exit 2 ;;
esac

sha=$(gh api "repos/$repo/pulls/$pr" --jq '.merge_commit_sha[:7]' 2>/dev/null) || sha=""
[ -n "$sha" ] || sha=$(printf '%s\n' "$res" | awk '{print substr($2,1,7)}')
echo "  merge=$sha"

echo "ETAPA tablero"
"$DIR/hitos.sh" marcar "$corrida" "$unidad:merge" >/dev/null 2>&1 || aviso hito
"$DIR/tablero-estado.sh" "$corrida" "$unidad" Done >/dev/null 2>&1 || aviso tablero-estado
# shellcheck disable=SC2086
sal=$("$DIR/mover-tablero.sh" --perfil "$perfil" --estado Done --repo "$corto" $tarjetas 2>&1); rc=$?
printf '%s\n' "$sal" | tail -2 | sed 's/^/  /'
[ "$rc" -eq 0 ] || aviso mover-tablero
if [ "$comentarios" -eq 1 ]; then
  for n in $tarjetas; do
    gh api "repos/$repo/issues/$n/comments" -f body="Merged in $sha (PR #$pr)." --jq '"  comentario #\(.id)"' 2>/dev/null || aviso "comentario-$n"
  done
fi

if [ -n "$local_repo" ]; then
  echo "ETAPA principal"
  if git -C "$local_repo" fetch origin -q 2>/dev/null && sal=$(git -C "$local_repo" pull --ff-only origin "$base" 2>&1); then printf '%s\n' "$sal" | tail -1 | sed 's/^/  /'; else aviso principal; fi
fi
if [ -n "$worktree" ]; then
  echo "ETAPA worktree"
  if [ -n "$local_repo" ]; then
    git -C "$local_repo" worktree remove "$worktree" >/dev/null 2>&1 || aviso worktree
    git -C "$local_repo" worktree prune
  else
    aviso worktree-sin-repo-local
  fi
fi

if [ "$avisos" -eq 0 ]; then echo "RESULTADO: CADENA_OK $sha"; else echo "RESULTADO: CADENA_OK_CON_AVISOS $sha"; fi
exit 0
