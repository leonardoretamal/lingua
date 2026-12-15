#!/usr/bin/env bash
# mover-tablero.sh: mueve las tarjetas de issues en un tablero de GitHub Projects (v2) segun el avance de la corrida.
# Lo usa el orquestador y el vigia (scripts/tablero-vigia.sh). Los lideres NO lo llaman: escriben su etapa con
# scripts/tablero-estado.sh y el vigia mueve. Los ids salen de profiles/<perfil>.tablero.json (sin secretos).
# Solo escribe el campo de estado de la tarjeta: nunca cierra issues, nunca crea ni borra tarjetas.
#
# Uso:
#   mover-tablero.sh --perfil <perfil> --estado <Backlog|Ready|Building|QA|Review|Blocked|Done> --repo <nombre-corto> <issue>...
#   mover-tablero.sh --perfil <perfil> --estado <E> --esperado <Estado> --repo <nombre-corto> <issue>...
#       # refresca el tablero (fresco) y SOLO mueve las tarjetas cuya columna actual es <Estado>; las demas se imprimen
#       # `SALTADA <repo>#<n> (esta en <Status>)` y no se tocan (cierre del loop sin pisar a un humano o al super-board)
#   mover-tablero.sh --perfil <perfil> --listar <Estado> [--fresco]   # una linea por tarjeta Issue de esa columna, en orden de tablero:
#       # <repoCorto>\t<numero>\t<titulo>\t<label1,label2>   y al final RESULTADO: LISTADO <n>
#   mover-tablero.sh --perfil <perfil> --ver --repo <nombre-corto> <issue>...   # lectura fresca: `<repoCorto>#<n>: <Status>` por issue
#       # (sirve para detectar una tarjeta devuelta a Ready); SIN_TARJETA <lista> si falta alguna; RESULTADO: VISTAS <n>/<total>
#   mover-tablero.sh --perfil <perfil> --check          # solo comprueba permisos (scopes project)
# Con "carrilesPropios": true en profiles/<perfil>.tablero.json se permite mover a Ready/Building/QA (el tablero es solo nuestro);
# sin esa clave (o en false) rige nuncaUsar como siempre. Tras cada movimiento exitoso se actualiza el estado en la cache.
# Cache: la lista de tarjetas se guarda 5 min en ${TABLERO_CACHE:-~/.cache/orquestar/tablero-items-<perfil>.json}
# (1 a 2 s por movimiento en vez de 10 a 20 s); si falta una tarjeta se refresca una vez.
#
# <nombre-corto> es el repo sin el prefijo del perfil (p. ej. web para soultech-marketplace-web).
# Resultado final (ultima linea): RESULTADO: MOVIDO <n>/<total> | SALTADAS <lista> (movidas m/t) | LISTADO <n> | VISTAS <n>/<total>
#   | SIN_PERMISO | SIN_TARJETA <lista> | ERROR_USO | PERMISO_OK
# Codigos de salida: 0 ok, 1 SIN_TARJETA, 3 SIN_PERMISO, 4 ERROR_USO, 5 SALTADAS.
# Con SIN_PERMISO el orquestador sigue sin mover, lo anota y avisa con el selector «¿ya diste el permiso?» (SKILL.md).
set -u
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
perfil=""; estado=""; repo=""; check=0; esperado=""; listar=""; ver=0; fresco=0; issues=()
while [ $# -gt 0 ]; do
  case "$1" in
    --perfil) perfil=$2; shift 2 ;;
    --estado) estado=$2; shift 2 ;;
    --repo) repo=$2; shift 2 ;;
    --check) check=1; shift ;;
    --esperado) esperado=${2:-}; shift 2 ;;
    --listar) listar=${2:-}; shift 2 ;;
    --ver) ver=1; shift ;;
    --fresco) fresco=1; shift ;;
    *) issues+=("$1"); shift ;;
  esac
done
cfg="$DIR/profiles/$perfil.tablero.json"
[ -n "$perfil" ] && [ -f "$cfg" ] || { echo "ERROR: falta --perfil o no existe $cfg"; echo "RESULTADO: ERROR_USO"; exit 4; }
command -v gh >/dev/null && command -v jq >/dev/null || { echo "ERROR: faltan gh o jq"; echo "RESULTADO: ERROR_USO"; exit 4; }

owner=$(jq -r .owner "$cfg"); num=$(jq -r .numero "$cfg"); pid=$(jq -r .projectId "$cfg"); fid=$(jq -r .campoEstadoId "$cfg"); pref=$(jq -r .prefijoRepo "$cfg")
cache="${TABLERO_CACHE:-$HOME/.cache/orquestar/tablero-items-$perfil.json}"
mkdir -p "$(dirname "$cache")"

if ! gh auth status 2>&1 | grep -q "'project'"; then
  echo "AVISO: el token de gh no tiene el scope 'project'. Comando para el usuario: gh auth refresh -s project,read:project"
  echo "RESULTADO: SIN_PERMISO"; exit 3
fi
if [ "$check" = 1 ]; then
  gh project view "$num" --owner "$owner" --format json >/dev/null 2>&1 || { echo "RESULTADO: SIN_PERMISO"; exit 3; }
  echo "RESULTADO: PERMISO_OK"; exit 0
fi
usar() { echo "ERROR: $1"; echo "RESULTADO: ERROR_USO"; exit 4; }
refrescar() {
  timeout 90 gh project item-list "$num" --owner "$owner" --limit 500 --format json > "$cache.tmp" 2>/dev/null && mv "$cache.tmp" "$cache"
}
buscar() { jq -r --argjson n "$1" --arg r "$pref$repo" '.items[]|select(.content.number==$n and (.content.repository|endswith($r)))|.id' "$cache" 2>/dev/null | head -1; }
estado_de() { jq -r --argjson n "$1" --arg r "$pref$repo" '.items[]|select(.content.number==$n and (.content.repository|endswith($r)))|(.status // "-")' "$cache" 2>/dev/null | head -1; }
edad_cache() { local now mtime; now=$(date +%s); mtime=$(stat -c %Y "$cache" 2>/dev/null || echo 0); echo $((now - mtime)); }

# ---- --listar: tarjetas Issue de una columna ----
if [ -n "$listar" ]; then
  [ -z "$estado" ] && [ -z "$repo" ] && [ ${#issues[@]} -eq 0 ] || usar "--listar no se combina con --estado, --repo ni issues"
  if [ "$fresco" = 1 ] || [ ! -s "$cache" ] || [ "$(edad_cache)" -gt 300 ]; then refrescar || { echo "RESULTADO: SIN_PERMISO"; exit 3; }; fi
  tmp=$(mktemp);
  jq -r --arg s "$listar" --arg p "$pref" '.items[]|select(.content.type=="Issue" and (.status // "-")==$s)
    | [((.content.repository // "")|split("/")|last|ltrimstr($p)), (.content.number|tostring), (.content.title // .title // ""),
       ((.labels // [])|map(if type=="object" then .name else . end)|join(","))] | @tsv' "$cache" > "$tmp" 2>/dev/null || { rm -f "$tmp"; echo "RESULTADO: SIN_PERMISO"; exit 3; }
  cat "$tmp"; n=$(wc -l < "$tmp"); rm -f "$tmp"
  echo "RESULTADO: LISTADO $n"; exit 0
fi

# ---- --ver: lectura fresca de columnas ----
if [ "$ver" = 1 ]; then
  [ -n "$repo" ] && [ ${#issues[@]} -gt 0 ] || usar "uso: --perfil P --ver --repo R <issue>..."
  refrescar || { echo "RESULTADO: SIN_PERMISO"; exit 3; }
  vistas=0; faltan=()
  for n in "${issues[@]}"; do
    id=$(buscar "$n")
    if [ -z "$id" ]; then faltan+=("$repo#$n"); continue; fi
    echo "$repo#$n: $(estado_de "$n")"; vistas=$((vistas+1))
  done
  [ ${#faltan[@]} -gt 0 ] && echo "SIN_TARJETA ${faltan[*]}"
  echo "RESULTADO: VISTAS $vistas/${#issues[@]}"; exit 0
fi

[ -n "$estado" ] && [ -n "$repo" ] && [ ${#issues[@]} -gt 0 ] || usar "uso: --perfil P --estado E --repo R <issue>..."
opt=$(jq -r --arg e "$estado" '.opciones[$e] // empty' "$cfg")
propios=$(jq -r '.carrilesPropios // false' "$cfg")
if [ "$propios" != true ] && [ "$estado" != Backlog ] && jq -e --arg e "$estado" '(.nuncaUsar // []) | index($e)' "$cfg" >/dev/null 2>&1; then
  echo "ERROR: $estado es un carril del super-board del equipo (profiles/$perfil.tablero.json: nuncaUsar); no se mueve ahi"; echo "RESULTADO: ERROR_USO"; exit 4
fi
[ -n "$opt" ] || usar "estado desconocido: $estado"

if [ -n "$esperado" ]; then
  refrescar || { echo "RESULTADO: SIN_PERMISO"; exit 3; }
elif [ ! -s "$cache" ] || [ "$(edad_cache)" -gt 1800 ]; then
  refrescar || { echo "RESULTADO: SIN_PERMISO"; exit 3; }
fi
movidas=0; faltan=(); saltadas=(); refrescado=0
[ -n "$esperado" ] && refrescado=1
# Label de reclamo (perfil `etiquetaReclamo`, p. ej. human-owned): se pone ANTES de pasar la tarjeta de Ready a Building (reclamo con --esperado Ready)
# y se quita DESPUES de pasarla a Done o Blocked, para que el super-board de Cristhian ignore lo que la corrida esta trabajando. Si falla, avisa y sigue.
etiqueta=$(jq -r '.etiquetaReclamo // empty' "$cfg")
etq() { [ -n "$etiqueta" ] && [ -x "$DIR/scripts/etiqueta-reclamo.sh" ] && "$DIR/scripts/etiqueta-reclamo.sh" --repo "$owner/$pref$repo" "$1" --label "$etiqueta" "$n" 2>&1 | tail -1 | sed "s/^/ETIQUETA $repo#$n: /"; return 0; }
for n in "${issues[@]}"; do
  id=$(buscar "$n")
  if [ -z "$id" ] && [ "$refrescado" = 0 ]; then refrescar && refrescado=1; id=$(buscar "$n"); fi
  if [ -z "$id" ]; then faltan+=("$repo#$n"); continue; fi
  if [ -n "$esperado" ]; then
    cur=$(estado_de "$n")
    if [ "$cur" != "$esperado" ]; then echo "SALTADA $repo#$n (esta en $cur)"; saltadas+=("$repo#$n"); continue; fi
  fi
  if [ "$estado" = "Building" ] && [ "$esperado" = "Ready" ]; then etq --add; fi
  if gh project item-edit --id "$id" --project-id "$pid" --field-id "$fid" --single-select-option-id "$opt" >/dev/null 2>&1; then
    echo "$repo#$n -> $estado"; movidas=$((movidas+1))
    case "$estado" in Done|Blocked) etq --remove ;; esac
    jq --argjson x "$n" --arg r "$pref$repo" --arg s "$estado" '(.items[]|select(.content.number==$x and (.content.repository|endswith($r)))|.status)=$s' "$cache" > "$cache.tmp" 2>/dev/null && mv "$cache.tmp" "$cache"
  else
    faltan+=("$repo#$n(error)")
  fi
done
if [ ${#faltan[@]} -gt 0 ]; then echo "RESULTADO: SIN_TARJETA ${faltan[*]} (movidas $movidas/${#issues[@]})"; exit 1; fi
if [ ${#saltadas[@]} -gt 0 ]; then echo "RESULTADO: SALTADAS ${saltadas[*]} (movidas $movidas/${#issues[@]})"; exit 5; fi
echo "RESULTADO: MOVIDO $movidas/${#issues[@]}"
