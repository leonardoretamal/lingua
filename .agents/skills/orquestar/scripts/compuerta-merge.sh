#!/usr/bin/env bash
# compuerta-merge.sh: compuerta de merge de UN PR. Todo por REST (gh api + jq): casi no gasta cuota GraphQL
# (solo `gh pr ready` si el PR esta en borrador). Nunca usa --admin ni borra ramas.
#
# Uso:
#   compuerta-merge.sh --repo <owner/repo> --pr <n> --expect-head <sha> [--base main] [--bloquea-review lithqube]
#                      [--sin-ci] [--ci-timeout 1200] [--lock-timeout 1800] [--stale-after 5400] [--subject <texto>] [--dry-run]
#
# Orden: (a) candado por repo y base (mkdir en ${ORQUESTAR_CACHE:-~/.cache/orquestar}/merge-<owner>-<repo>-<base>.lock; espera hasta
# --lock-timeout y recupera candados de mas de --stale-after s) -> (b) estado del PR y head == --expect-head -> (c) borrador a listo
# -> (d) review que bloquea (ultimo review de --bloquea-review en APPROVED|CHANGES_REQUESTED|DISMISSED) -> (e) CI del SHA exacto
# (check-runs y status; espera hasta --ci-timeout) -> (f) mergeable, conflictos y base adelantada (solape de archivos) ->
# (g) rutas sensibles (solo informa) -> (h) --dry-run termina aqui -> (h2) SEGUNDA lectura de
# los reviews justo antes del merge -> (i) PUT merge con sha=expect-head -> (j) confirma que el merge commit es ancestro de la base.
# Los reviews se leen DOS veces (d y h2): la espera del CI dura minutos y el agente de Cristhian publica su CHANGES_REQUESTED despues del
# push, o sea durante esa espera (lecciones del 25-nov-2026: #485 se mergeo 5 min despues de su CHANGES_REQUESTED). Un review COMMENTED de
# --bloquea-review no bloquea pero se avisa con una linea `AVISO ... COMMENTED`: hay que leerlo y registrarlo.
# Esperas: ORQUESTAR_POLL (segundos entre lecturas de candado y mergeable, por defecto 5) y ORQUESTAR_POLL_CI (entre lecturas
# de CI, por defecto 60; si solo se define ORQUESTAR_POLL, vale lo mismo). Sirven para acelerar las pruebas.
#
# Salida: ultima linea `RESULTADO: <NOMBRE>`. Codigos: 0 ok (MERGEADO|YA_MERGEADO|LISTA_PARA_MERGE), 2 CI_FALLA|CI_PENDIENTE,
# 3 CERRADO_SIN_MERGE, 4 candado (LOCK_TIMEOUT), 5 CONFLICTO, 6 HEAD_DISTINTO, 7 BLOQUEADA_POR_REVIEW, 8 BASE_SE_MOVIO_CON_SOLAPE,
# 9 SIN_EVIDENCIA_CI, 64 ERROR_USO, 69 ERROR_GITHUB.
set -u
export LC_ALL=C

repo=""; pr=""; head=""; base="main"; bloquea="lithqube"; avisado=0; sinci=0; cit=1200; lkt=1800; stale=5400; subject=""; dry=0
while [ $# -gt 0 ]; do
  case "$1" in
    --repo) repo=${2:-}; shift 2 ;;
    --pr) pr=${2:-}; shift 2 ;;
    --expect-head) head=${2:-}; shift 2 ;;
    --base) base=${2:-}; shift 2 ;;
    --bloquea-review) bloquea=${2:-}; shift 2 ;;
    --sin-ci) sinci=1; shift ;;
    --ci-timeout) cit=${2:-}; shift 2 ;;
    --lock-timeout) lkt=${2:-}; shift 2 ;;
    --stale-after) stale=${2:-}; shift 2 ;;
    --subject) subject=${2:-}; shift 2 ;;
    --dry-run) dry=1; shift ;;
    *) echo "argumento desconocido: $1"; echo "RESULTADO: ERROR_USO"; exit 64 ;;
  esac
done
fin() { echo "RESULTADO: $2"; exit "$1"; }
case "$repo" in */*) ;; *) echo "falta --repo <owner/repo>"; fin 64 ERROR_USO ;; esac
case "$pr" in ''|*[!0-9]*) echo "falta --pr <n> numerico"; fin 64 ERROR_USO ;; esac
case "$head" in ''|*[!0-9a-fA-F]*) echo "falta --expect-head <sha>"; fin 64 ERROR_USO ;; esac
for v in "$cit" "$lkt" "$stale"; do case "$v" in ''|*[!0-9]*) echo "los tiempos deben ser enteros (segundos)"; fin 64 ERROR_USO ;; esac; done
command -v gh >/dev/null && command -v jq >/dev/null || { echo "faltan gh o jq"; fin 64 ERROR_USO; }
head=$(echo "$head" | tr 'A-F' 'a-f')
poll=${ORQUESTAR_POLL:-5}; pollci=${ORQUESTAR_POLL_CI:-${ORQUESTAR_POLL:-60}}

api() { timeout 90 gh api "$@" 2>/dev/null; }

# ---- (a) candado ----
cache="${ORQUESTAR_CACHE:-$HOME/.cache/orquestar}"; mkdir -p "$cache"
lock="$cache/merge-${repo%%/*}-${repo##*/}-$base.lock"
tengo=0
trap '[ "$tengo" = 1 ] && rmdir "$lock" 2>/dev/null' EXIT
limite=$(( $(date +%s) + lkt ))
while :; do
  if mkdir "$lock" 2>/dev/null; then tengo=1; break; fi
  m=$(stat -c %Y "$lock" 2>/dev/null || echo 0)
  if [ "$m" -gt 0 ] && [ $(( $(date +%s) - m )) -gt "$stale" ]; then
    echo "AVISO candado viejo recuperado ($lock)"; rmdir "$lock" 2>/dev/null; continue
  fi
  if [ "$(date +%s)" -ge "$limite" ]; then echo "no se obtuvo el candado de merge en ${lkt}s ($lock)"; fin 4 LOCK_TIMEOUT; fi
  sleep "$poll"
done

# ---- (b) estado del PR ----
P=$(api "repos/$repo/pulls/$pr") && [ -n "$P" ] || { echo "no se pudo leer el PR"; fin 69 ERROR_GITHUB; }
if [ "$(echo "$P" | jq -r '.merged // false')" = true ]; then
  echo "el PR ya esta mergeado"; echo "RESULTADO: YA_MERGEADO $(echo "$P" | jq -r '.merge_commit_sha // ""')"; exit 0
fi
if [ "$(echo "$P" | jq -r '.state')" = closed ]; then echo "el PR esta cerrado sin merge"; fin 3 CERRADO_SIN_MERGE; fi
actual=$(echo "$P" | jq -r '.head.sha')
if [ "$actual" != "$head" ]; then echo "head distinto: PR en $actual, esperado $head (la evidencia ya no vale)"; fin 6 HEAD_DISTINTO; fi
bref=$(echo "$P" | jq -r '.base.ref')
if [ "$bref" != "$base" ]; then echo "la base del PR es $bref, se esperaba $base"; fin 64 ERROR_USO; fi

# ---- (c) borrador ----
if [ "$(echo "$P" | jq -r '.draft // false')" = true ]; then
  if [ "$dry" = 1 ]; then echo "AVISO el PR esta en borrador (dry-run: no se marca listo)"
  else gh pr ready "$pr" --repo "$repo" >/dev/null 2>&1 || { echo "no se pudo marcar el PR como listo"; fin 69 ERROR_GITHUB; }; fi
fi

# ---- (d) review que bloquea (se repite en h2, justo antes del merge) ----
revisar_review() {
  local RV ult com
  RV=$(api --paginate "repos/$repo/pulls/$pr/reviews" | jq -s '[.[][]]') && [ -n "$RV" ] || { echo "no se pudieron leer los reviews"; fin 69 ERROR_GITHUB; }
  ult=$(echo "$RV" | jq -r --arg l "$bloquea" '[.[]|select((.user.login // "")|ascii_downcase == ($l|ascii_downcase))|select(.state=="APPROVED" or .state=="CHANGES_REQUESTED" or .state=="DISMISSED")]|last|.state // ""')
  if [ "$ult" = CHANGES_REQUESTED ]; then echo "BLOQUEADA_POR_REVIEW $bloquea"; echo "RESULTADO: BLOQUEADA_POR_REVIEW $bloquea"; exit 7; fi
  com=$(echo "$RV" | jq -r --arg l "$bloquea" '[.[]|select((.user.login // "")|ascii_downcase == ($l|ascii_downcase))]|last|select(.state=="COMMENTED")|"\(.submitted_at // "?") sobre \((.commit_id // "")[0:8])"')
  if [ -n "$com" ] && [ "$avisado" = 0 ]; then echo "AVISO $bloquea dejo un review COMMENTED ($com): no bloquea; leerlo y registrarlo"; avisado=1; fi
}
revisar_review

# ---- (e) CI del SHA exacto ----
primera=1; limite=$(( $(date +%s) + cit ))
while :; do
  CR=$(api "repos/$repo/commits/$head/check-runs?per_page=100") && [ -n "$CR" ] || { echo "no se pudieron leer los check-runs"; fin 69 ERROR_GITHUB; }
  ST=$(api "repos/$repo/commits/$head/status") && [ -n "$ST" ] || { echo "no se pudo leer el status del commit"; fin 69 ERROR_GITHUB; }
  ncr=$(echo "$CR" | jq '(.check_runs // [])|length'); nst=$(echo "$ST" | jq '(.statuses // [])|length')
  if [ "$primera" = 1 ] && [ $((ncr + nst)) -eq 0 ]; then
    if [ "$sinci" = 1 ]; then echo "AVISO sin CI"; break; fi
    echo "no hay check-runs ni statuses para $head"; fin 9 SIN_EVIDENCIA_CI
  fi
  primera=0
  malos=$( { echo "$CR" | jq -r '(.check_runs // [])[]|select(.status=="completed" and (.conclusion=="failure" or .conclusion=="timed_out" or .conclusion=="cancelled" or .conclusion=="action_required" or .conclusion=="startup_failure"))|.name'
             echo "$ST" | jq -r '(.statuses // [])[]|select(.state=="failure" or .state=="error")|.context'; } | paste -sd, -)
  if [ -n "$malos" ]; then echo "CI_FALLA $malos"; echo "RESULTADO: CI_FALLA"; exit 2; fi
  pend=$(( $(echo "$CR" | jq '[(.check_runs // [])[]|select(.status!="completed")]|length') + $(echo "$ST" | jq '[(.statuses // [])[]|select(.state=="pending")]|length') ))
  [ "$pend" -eq 0 ] && break
  if [ "$(date +%s)" -ge "$limite" ]; then echo "CI_PENDIENTE ($pend sin terminar tras ${cit}s)"; fin 2 CI_PENDIENTE; fi
  sleep "$pollci"
done

# ---- (f) mergeable, conflictos y base adelantada ----
for _ in 1 2 3 4 5 6; do
  P=$(api "repos/$repo/pulls/$pr") && [ -n "$P" ] || { echo "no se pudo releer el PR"; fin 69 ERROR_GITHUB; }
  [ "$(echo "$P" | jq -r '.mergeable')" != null ] && break
  sleep "$poll"
done
if [ "$(echo "$P" | jq -r '.mergeable')" = null ]; then echo "GitHub no calculo la mergeabilidad del PR"; fin 69 ERROR_GITHUB; fi
if [ "$(echo "$P" | jq -r '.mergeable')" = false ] || [ "$(echo "$P" | jq -r '.mergeable_state')" = dirty ]; then
  echo "CONFLICTO con $base"; fin 5 CONFLICTO
fi
C=$(api "repos/$repo/compare/$base...$head") && [ -n "$C" ] || { echo "no se pudo comparar con la base"; fin 69 ERROR_GITHUB; }
behind=$(echo "$C" | jq -r '.behind_by // 0')
PF=$(api --paginate "repos/$repo/pulls/$pr/files" | jq -r '.[].filename') || { echo "no se pudieron leer los archivos del PR"; fin 69 ERROR_GITHUB; }
if [ "$behind" -gt 0 ]; then
  mb=$(echo "$C" | jq -r '.merge_base_commit.sha')
  BF=$(api "repos/$repo/compare/$mb...$base" | jq -r '(.files // [])[].filename') || { echo "no se pudo leer lo que cambio la base"; fin 69 ERROR_GITHUB; }
  solape=$(comm -12 <(printf '%s\n' "$PF" | sort -u) <(printf '%s\n' "$BF" | sort -u) | grep -v '^$' | paste -sd, -)
  if [ -n "$solape" ]; then echo "BASE_SE_MOVIO_CON_SOLAPE $solape"; echo "RESULTADO: BASE_SE_MOVIO_CON_SOLAPE"; exit 8; fi
  echo "AVISO base adelantada sin solape ($behind commits)"
fi

# ---- (g) rutas sensibles (informativo) ----
while IFS= read -r f; do
  [ -n "$f" ] || continue
  l=$(echo "$f" | tr 'A-Z' 'a-z')
  if echo "$l" | grep -Eq '(^|/)migrations?/|\.sql$'; then echo "SENSIBLE: migraciones $f"; fi
  if echo "$l" | grep -Eq 'auth|session|permission|rls|policy'; then echo "SENSIBLE: auth/permisos $f"; fi
  if echo "$l" | grep -Eq 'payment|billing|stripe|charge'; then echo "SENSIBLE: pagos $f"; fi
done <<< "$PF"

# ---- (h) dry-run ----
if [ "$dry" = 1 ]; then fin 0 LISTA_PARA_MERGE; fi

# ---- (h2) segunda lectura de reviews, justo antes del PUT ----
revisar_review

# ---- (i) merge ----
args=(-X PUT "repos/$repo/pulls/$pr/merge" -f merge_method=merge -f "sha=$head")
[ -n "$subject" ] && args+=(-f "commit_title=$subject")
out=$(timeout 90 gh api "${args[@]}" 2>&1); rc=$?
if [ $rc -ne 0 ]; then
  case "$out" in
    *"HTTP 409"*) echo "409: el head cambio durante el merge"; fin 6 HEAD_DISTINTO ;;
    *"HTTP 405"*) echo "405: GitHub rechazo el merge (no mergeable)"; fin 5 CONFLICTO ;;
    *) echo "fallo el PUT de merge: $out"; fin 69 ERROR_GITHUB ;;
  esac
fi

# ---- (j) confirmacion ----
msha=""
for _ in 1 2 3 4 5 6; do
  P=$(api "repos/$repo/pulls/$pr") || P=""
  if [ -n "$P" ] && [ "$(echo "$P" | jq -r '.merged // false')" = true ]; then msha=$(echo "$P" | jq -r '.merge_commit_sha // ""'); [ -n "$msha" ] && break; fi
  sleep "$poll"
done
[ -n "$msha" ] && [ "$msha" != null ] || { echo "el PR no figura mergeado tras el PUT"; fin 69 ERROR_GITHUB; }
est=$(api "repos/$repo/compare/$msha...$base" | jq -r '.status // ""')
case "$est" in behind|identical) ;; *) echo "el merge commit $msha no es ancestro de $base (status: ${est:-?})"; fin 69 ERROR_GITHUB ;; esac
echo "RESULTADO: MERGEADO $msha"; exit 0
