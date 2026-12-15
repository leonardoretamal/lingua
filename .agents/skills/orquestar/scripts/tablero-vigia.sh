#!/usr/bin/env bash
# tablero-vigia.sh: vigia en segundo plano que mueve las tarjetas del tablero de GitHub Projects segun hechos de GitHub
# y las etapas que declaran el orquestador y los lideres (tablero-estado.sh). Lo arranca el orquestador en la Fase 0 y lo apaga
# en la Fase 7. Solo escribe el campo de estado de la tarjeta (via mover-tablero.sh): no cierra issues ni crea tarjetas.
#
# Uso:
#   tablero-vigia.sh --perfil <p> --corrida <c> --unidades <archivo.json> start [--intervalo 1800]  # background, imprime el PID. Red de seguridad lenta (30 min): la fuente principal son los reportes de los lideres (tablero-estado.sh) y el orquestador. Cuota minima: tablero GraphQL cada 30 min, PR e issues por REST con cache de 4 min
#   tablero-vigia.sh --perfil <p> --corrida <c> --unidades <archivo.json> once [--dry-run]          # un ciclo y sale
#   tablero-vigia.sh --perfil <p> --corrida <c> stop | status
# Archivo de unidades: [{"unidad":"U1","repo":"soultech-OS/soultech-marketplace-web","repoCorto":"web","issues":[204,229],"rama":"feat/x-issue-204"}]
#
# Regla de columnas por unidad (en este orden):
#   PR de la rama MERGEADO, o todos los issues CERRADOS ......... Done
#   issue con label "blocked" ................................... Blocked
#   PR de la rama ABIERTO ....................................... Review (salvo etapa Blocked declarada: Blocked)
#   etapa declarada QA|Building (solo con "carrilesPropios": true) .. esa etapa (precedencia: Done > Blocked > Review > QA > Building)
#   sin nada declarado .......................................... no se mueve (la tarjeta se queda donde esta)
# Con "carrilesPropios": true en profiles/<perfil>.tablero.json el vigia tambien honra Building y QA y mueve DESDE esas columnas;
# si una tarjeta que el vigia puso vuelve a Ready (rebotada: otro agente la reclamo) NO la mueve: registra
# `REBOTADA_A_READY <unidad> <repo>#<n>` en el log y en <corrida>/rebotadas.txt para que el orquestador decida.
# Sin carrilesPropios (o false) se ignoran los marcadores Building y QA y no se mueve desde Building/QA/Ready (carriles del super-board).
# Nunca pone Ready ni Backlog. No pelea con un humano: si la columna actual no es la que el vigia puso la ultima vez
# (alguien la movio a mano), suelta esa tarjeta y lo anota en el log. Registro: ~/.cache/orquestar/<corrida>/tablero-vigia.log
set -u
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
perfil=""; corrida=""; unidades=""; intervalo=1800; dry=0; accion=""
while [ $# -gt 0 ]; do
  case "$1" in
    --perfil) perfil=$2; shift 2 ;;
    --corrida) corrida=$2; shift 2 ;;
    --unidades) unidades=$2; shift 2 ;;
    --intervalo) intervalo=$2; shift 2 ;;
    --dry-run) dry=1; shift ;;
    start|once|stop|status|_loop) accion=$1; shift ;;
    *) echo "argumento desconocido: $1"; exit 4 ;;
  esac
done
[ -n "$perfil" ] && [ -n "$corrida" ] && [ -n "$accion" ] || { echo "uso: ver cabecera"; echo "RESULTADO: ERROR_USO"; exit 4; }
cfg="$DIR/profiles/$perfil.tablero.json"; [ -f "$cfg" ] || { echo "no existe $cfg"; echo "RESULTADO: ERROR_USO"; exit 4; }
base="$HOME/.cache/orquestar/$corrida"; mkdir -p "$base/tablero-estado" "$base/tablero-last"
pidf="$base/tablero-vigia.pid"; logf="$base/tablero-vigia.log"
log() { echo "$(date -u +%T)Z $*" >> "$logf"; }
export TABLERO_CACHE="$base/tablero-items.json"

case "$accion" in
  stop)
    if [ -f "$pidf" ] && kill -0 "$(cat "$pidf")" 2>/dev/null; then kill "$(cat "$pidf")"; rm -f "$pidf"; echo "vigia detenido"; echo "RESULTADO: VIGIA_DETENIDO"
    else rm -f "$pidf"; echo "no habia vigia"; echo "RESULTADO: SIN_VIGIA"; fi; exit 0 ;;
  status)
    if [ -f "$pidf" ] && kill -0 "$(cat "$pidf")" 2>/dev/null; then echo "vigia activo pid=$(cat "$pidf")"; tail -5 "$logf" 2>/dev/null; echo "RESULTADO: VIGIA_ACTIVO"
    else echo "RESULTADO: SIN_VIGIA"; fi; exit 0 ;;
  start)
    [ -f "$unidades" ] || { echo "falta --unidades <archivo.json>"; echo "RESULTADO: ERROR_USO"; exit 4; }
    if [ -f "$pidf" ] && kill -0 "$(cat "$pidf")" 2>/dev/null; then echo "ya hay un vigia (pid $(cat "$pidf"))"; echo "RESULTADO: VIGIA_ACTIVO"; exit 0; fi
    bash "$DIR/scripts/mover-tablero.sh" --perfil "$perfil" --check | tail -1 | grep -q PERMISO_OK || { echo "RESULTADO: SIN_PERMISO"; exit 3; }
    unidades=$(realpath "$unidades")
    nohup setsid bash "${BASH_SOURCE[0]}" --perfil "$perfil" --corrida "$corrida" --unidades "$unidades" --intervalo "$intervalo" _loop >/dev/null 2>&1 &
    for _ in 1 2 3 4 5; do sleep 1; [ -f "$pidf" ] && break; done
    echo "vigia iniciado pid=$(cat "$pidf" 2>/dev/null)"; echo "RESULTADO: VIGIA_ACTIVO"; exit 0 ;;
esac

# ---- ciclo ----
[ -f "$unidades" ] || { echo "falta --unidades"; exit 4; }
owner=$(jq -r .owner "$cfg"); num=$(jq -r .numero "$cfg"); pref=$(jq -r .prefijoRepo "$cfg")
propios=$(jq -r '.carrilesPropios // false' "$cfg")

ciclo() {
  local items r mt now
  # Cuota minima: el tablero (GraphQL) solo se relee si la cache tiene mas de 30 min; PR e issues van por REST (otra cuota)
  # con --cache de 4 min, asi un ciclo sin cambios no gasta GraphQL.
  now=$(date +%s); mt=$(stat -c %Y "$TABLERO_CACHE" 2>/dev/null || echo 0)
  if [ ! -s "$TABLERO_CACHE" ] || [ $((now - mt)) -gt 1800 ]; then
    items=$(timeout 90 gh project item-list "$num" --owner "$owner" --limit 500 --format json 2>/dev/null) || { log "ERROR no se pudo leer el tablero (se reintenta en el ciclo siguiente)"; return 1; }
    echo "$items" > "$TABLERO_CACHE"
  else
    items=$(cat "$TABLERO_CACHE")
  fi
  declare -A PRS ISS
  for r in $(jq -r '.[].repo' "$unidades" | sort -u); do
    PRS[$r]=$(timeout 60 gh api --cache 4m "repos/$r/pulls?state=all&per_page=100" --jq '[.[]|{number, headRefName:.head.ref, state:(if .merged_at then "MERGED" elif .state=="open" then "OPEN" else "CLOSED" end)}]' 2>/dev/null || echo '[]')
    ISS[$r]=$(timeout 60 gh api --cache 4m "repos/$r/issues?state=all&per_page=100&sort=updated" --jq '[.[]|select(.pull_request==null)|{number, state:(.state|ascii_upcase), labels:[.labels[]|{name}]}]' 2>/dev/null || echo '[]')
  done
  local todo_done=1 n
  n=$(jq 'length' "$unidades")
  for ((i=0; i<n; i++)); do
    local u repo corto rama issues_json marker prstate desired
    u=$(jq -r ".[$i].unidad" "$unidades"); repo=$(jq -r ".[$i].repo" "$unidades"); corto=$(jq -r ".[$i].repoCorto" "$unidades")
    rama=$(jq -r ".[$i].rama" "$unidades"); issues_json=$(jq -c ".[$i].issues" "$unidades")
    marker=$(cat "$base/tablero-estado/$u" 2>/dev/null || true)
    prstate=$(echo "${PRS[$repo]}" | jq -r --arg b "$rama" '[.[]|select(.headRefName==$b)] | (map(select(.state=="MERGED"))|length) as $m | (map(select(.state=="OPEN"))|length) as $o | if $m>0 then "MERGED" elif $o>0 then "OPEN" else "NONE" end')
    local allclosed
    allclosed=$(echo "${ISS[$repo]}" | jq -r --argjson want "$issues_json" '[.[]|select(.number as $x|$want|index($x))] as $s | if ($s|length)>0 and ($s|all(.state=="CLOSED")) then "yes" else "no" end')
    if [ "$prstate" = MERGED ] || [ "$allclosed" = yes ] || [ "$marker" = Done ]; then desired=Done
    elif [ "$marker" = Blocked ]; then desired=Blocked
    elif [ "$prstate" = OPEN ] || [ "$marker" = Review ]; then desired=Review
    elif [ "$propios" = true ] && [ "$marker" = QA ]; then desired=QA
    elif [ "$propios" = true ] && [ "$marker" = Building ]; then desired=Building
    else desired=KEEP; fi
    [ "$desired" = Done ] || todo_done=0
    local issue
    for issue in $(echo "$issues_json" | jq -r '.[]'); do
      local want="$desired" cur last lf blk
      if [ "$want" != Done ]; then
        blk=$(echo "${ISS[$repo]}" | jq -r --argjson x "$issue" '.[]|select(.number==$x)|.labels|map(.name)|index("blocked")|if .==null then "no" else "yes" end')
        [ "$blk" = yes ] && want=Blocked
      fi
      [ "$want" = KEEP ] && continue
      cur=$(echo "$items" | jq -r --argjson x "$issue" --arg r "$pref$corto" '.items[]|select(.content.number==$x and (.content.repository|endswith($r)))|.status // "-"' | head -1)
      [ -n "$cur" ] || { log "$u $corto#$issue sin tarjeta en el tablero (no se crea)"; continue; }
      lf="$base/tablero-last/$corto-$issue"; last=$(cat "$lf" 2>/dev/null || true)
      if [ "$cur" = "$want" ]; then echo "$want" > "$lf"; continue; fi
      if [ "$propios" = true ] && [ "$cur" = Ready ] && [ -n "$last" ] && [ "$last" != RELEASED ] && [ "$last" != Ready ]; then
        if ! grep -qx "REBOTADA_A_READY $u $corto#$issue" "$base/rebotadas.txt" 2>/dev/null; then
          log "REBOTADA_A_READY $u $corto#$issue (el vigia la dejo en $last)"; echo "REBOTADA_A_READY $u $corto#$issue" >> "$base/rebotadas.txt"
        fi
        continue
      fi
      if [ -n "$last" ] && [ "$cur" != "$last" ]; then log "$u $corto#$issue suelto: alguien la movio a mano a $cur (el vigia la dejo en $last)"; echo "RELEASED" > "$lf"; continue; fi
      [ "$last" = RELEASED ] && continue
      case "$cur" in Backlog|Review|Blocked|-|"") ;; Building|QA) [ "$propios" = true ] || { if [ "$want" != Done ]; then log "$u $corto#$issue en $cur (carril del super-board): no se toca"; continue; fi; } ;; *) if [ "$want" != Done ]; then log "$u $corto#$issue en $cur (carril del super-board): no se toca"; continue; fi ;; esac
      if [ "$dry" = 1 ]; then echo "DRY $u $corto#$issue: $cur -> $want"; continue; fi
      if bash "$DIR/scripts/mover-tablero.sh" --perfil "$perfil" --estado "$want" --repo "$corto" "$issue" >/dev/null 2>&1; then
        echo "$want" > "$lf"; log "$u $corto#$issue: $cur -> $want"
        jq --argjson x "$issue" --arg r "$pref$corto" --arg s "$want" '(.items[]|select(.content.number==$x and (.content.repository|endswith($r)))|.status)=$s' "$TABLERO_CACHE" > "$TABLERO_CACHE.tmp" 2>/dev/null && mv "$TABLERO_CACHE.tmp" "$TABLERO_CACHE"
      else log "$u $corto#$issue: fallo al mover a $want"; fi
    done
  done
  return $((1 - todo_done))
}

if [ "$accion" = once ]; then ciclo; rc=$?; echo "ciclo terminado (todas en Done: $([ $rc = 0 ] && echo si || echo no))"; echo "RESULTADO: CICLO_OK"; exit 0; fi

# _loop
echo $$ > "$pidf"; log "vigia en marcha pid=$$ intervalo=${intervalo}s"
# El sleep corre en segundo plano y se espera con `wait`: bash NO ejecuta un trap mientras un hijo en primer plano sigue vivo, asi que con
# `sleep` directo `stop` borraba el pid pero el vigia seguia hasta 10 a 30 min (25-nov-2026: quedo un vigia huerfano y `start` abrio otro).
pausa=""
trap '[ -n "$pausa" ] && kill "$pausa" 2>/dev/null; rm -f "$pidf"; log "vigia detenido"; exit 0' TERM INT
while true; do
  ciclo; rc=$?
  if [ $rc = 0 ]; then log "todas las unidades en Done: el vigia termina"; rm -f "$pidf"; exit 0; fi
  [ -f "$pidf" ] || exit 0
  sleep "$intervalo" & pausa=$!
  wait "$pausa"; pausa=""
done
