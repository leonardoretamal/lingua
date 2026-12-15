#!/usr/bin/env bash
# hitos.sh: registra los hitos de tiempo de una corrida de /orquestar para medir que optimizar.
# Es GENERICO: nada de un proyecto va escrito aqui. Los hitos viven en ~/.cache/orquestar/hitos-<corrida>.log
# (carpeta 700, archivo 600), una linea por hito con formato:
#   AAAA-MM-DDTHH:MM:SSZ|<evento>|<detalle>
# La hora sale de `date -u` real. Solo escribe en ese archivo; no toca repos ni usa la red.
#
# Uso exacto:
#   hitos.sh marcar <corrida> <evento> [detalle...]
#       Agrega un hito. <corrida> solo [A-Za-z0-9_.-] y debe empezar con letra o numero. <evento> es
#       '<unidad>:<hito>' o solo '<hito>' (ejemplos: A:listo_prueba, corrida:inicio). El detalle libre se
#       une con espacios; los saltos de linea y el caracter '|' se reemplazan por espacio y '/'.
#   hitos.sh resumen <corrida>
#       Imprime en TEXTO PLANO: tiempo total (primer a ultimo hito; si hay al menos dos hitos 'corrida:...'
#       se usan solo esos), y por cada unidad (prefijo antes de ':') sus hitos con la hora UTC, los minutos
#       desde el hito anterior de esa unidad y desde el primero. El tramo mas largo de cada unidad (con al
#       menos dos hitos) se marca 'MAYOR ESPERA'. Ordena por hora (tolera hitos desordenados), ignora las
#       lineas mal formadas (las cuenta) y tolera el archivo vacio.
#   hitos.sh etapas <corrida>
#       Tabla de las ETAPAS ESTANDAR de una corrida, en este orden: lanzamiento, lider_listo,
#       cierre_listo, verificador_listo, push, pr_abierto. Por unidad (prefijo antes de ':') muestra
#       los minutos de cada etapa, medidos desde su hito hasta el siguiente hito ESTANDAR de la misma
#       unidad (si la etapa no se marco, o es la ultima de la unidad, muestra '-'); la fila TOTAL suma
#       cada columna. Ademas imprime las tres transiciones mas lentas entre etapas consecutivas y el
#       tiempo de pared (primer a ultimo hito de la corrida). Si una etapa se marca dos veces en una
#       unidad vale la primera. Los hitos que no son de una etapa estandar no entran en la tabla.
#       Misma regla que `resumen` para leer el log: ordena por hora, ignora lineas mal formadas, y el
#       log se busca en $HITOS_DIR/hitos-<corrida>.log.
#   hitos.sh borrar <corrida>
#       Borra solo el archivo de esa corrida (ruta exacta). Si no existe, no hace nada (codigo 0).
#   hitos.sh listar
#       Lista las corridas existentes con su numero de hitos.
#   hitos.sh --selftest
#       Pruebas propias sobre una carpeta temporal (se borra al terminar).
#
# Variables de entorno (para pruebas): HITOS_DIR sobreescribe ~/.cache/orquestar; HITOS_AHORA (una hora
# AAAA-MM-DDTHH:MM:SSZ) reemplaza a `date -u` en `marcar`.
#
# Salida: una linea final `RESULTADO: <estado>`. Codigos: 0 todo bien, 2 hay algo que el orquestador debe
# resolver (corrida inexistente en resumen/etapas, fallos del selftest), 4 error de uso.

set -u
# Locale fija: los rangos [A-Za-z] de las validaciones y el orden de sort no deben depender del entorno.
export LC_ALL=C

DIR="${HITOS_DIR:-${HOME:-}/.cache/orquestar}"
RE_HORA='^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$'
RE_CORRIDA='^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$'
RE_EVENTO='^([A-Za-z0-9_.-]{1,40}:)?[A-Za-z0-9_.-]{1,60}$'
SELF="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/$(basename "${BASH_SOURCE[0]}")"

fin() { # fin <codigo> <estado>
  echo "RESULTADO: $2"
  exit "$1"
}

uso() {
  echo "uso: hitos.sh marcar <corrida> <evento> [detalle...] | resumen <corrida> | etapas <corrida> | borrar <corrida> | listar | --selftest" >&2
  fin 4 error_de_uso
}

# Falla con codigo 4 (no con un exito vacio) si falta una herramienta que el comando necesita.
requiere() { # requiere <herramienta>...
  local h
  for h in "$@"; do
    command -v "$h" >/dev/null 2>&1 || {
      echo "error: falta la herramienta '$h' en el PATH" >&2
      fin 4 error_de_uso
    }
  done
}

# Sin HOME ni HITOS_DIR la ruta quedaria como '/.cache/orquestar': se rechaza.
requiere_dir() {
  case "$DIR" in
    /.cache/orquestar | "")
      echo "error: HOME no esta definido y no hay HITOS_DIR" >&2
      fin 4 error_de_uso
      ;;
  esac
}

validar_corrida() {
  [[ "${1:-}" =~ $RE_CORRIDA ]] || {
    echo "error: nombre de corrida invalido (solo [A-Za-z0-9_.-], debe empezar con letra o numero): '${1:-}'" >&2
    fin 4 error_de_uso
  }
}

archivo_de() { printf '%s/hitos-%s.log' "$DIR" "$1"; }

cmd_marcar() {
  [ "$#" -ge 2 ] || uso
  local corrida="$1" evento="$2" ahora detalle
  shift 2
  validar_corrida "$corrida"
  [[ "$evento" =~ $RE_EVENTO ]] || {
    echo "error: evento invalido (use '<unidad>:<hito>' o '<hito>', solo [A-Za-z0-9_.-]): '$evento'" >&2
    fin 4 error_de_uso
  }
  if [ -n "${HITOS_AHORA:-}" ]; then
    ahora="$HITOS_AHORA"
    [[ "$ahora" =~ $RE_HORA ]] || {
      echo "error: HITOS_AHORA debe tener forma AAAA-MM-DDTHH:MM:SSZ: '$ahora'" >&2
      fin 4 error_de_uso
    }
  else
    requiere date
    ahora="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
    [[ "$ahora" =~ $RE_HORA ]] || {
      echo "error: date -u no devolvio una hora valida: '$ahora'" >&2
      fin 4 error_de_uso
    }
  fi
  requiere tail
  detalle="$*"
  detalle="${detalle//[[:cntrl:]]/ }" # saltos de linea, tabuladores y secuencias de escape de terminal
  detalle="${detalle//|//}"
  requiere_dir
  if [ ! -d "$DIR" ]; then
    (umask 077 && mkdir -p "$DIR") || {
      echo "error: no pude crear $DIR" >&2
      fin 4 error_de_uso
    }
  fi
  local f
  f="$(archivo_de "$corrida")"
  if [ -L "$f" ]; then
    echo "error: $f es un enlace simbolico; no se escribe a traves de enlaces" >&2
    fin 4 error_de_uso
  fi
  if [ ! -e "$f" ]; then
    # '>>' y no '>': si dos lideres crean el archivo a la vez, el segundo no lo trunca.
    (umask 077 && : >>"$f") || {
      echo "error: no pude crear $f" >&2
      fin 4 error_de_uso
    }
    chmod 600 "$f" 2>/dev/null || true
  elif [ -s "$f" ] && [ -n "$(tail -c1 "$f")" ]; then
    printf '\n' >>"$f" # el archivo editado a mano no termino en salto de linea: no pegar hitos
  fi
  printf '%s|%s|%s\n' "$ahora" "$evento" "$detalle" >>"$f" || {
    echo "error: no pude escribir en $f" >&2
    fin 4 error_de_uso
  }
  echo "hito: $ahora|$evento|$detalle"
  fin 0 hito_registrado
}

cmd_resumen() {
  [ "$#" -eq 1 ] || uso
  validar_corrida "$1"
  requiere_dir
  requiere awk sort grep tail
  local f
  f="$(archivo_de "$1")"
  if [ ! -f "$f" ]; then
    echo "no existe el archivo de hitos de la corrida '$1' ($f)"
    fin 2 corrida_inexistente
  fi
  if [ ! -r "$f" ]; then
    echo "no puedo leer el archivo de hitos ($f)"
    fin 2 archivo_ilegible
  fi
  local salida
  salida="$(set -o pipefail; sort -s -t'|' -k1,1 "$f" | awk -v corrida="$1" '
function epoch(y, m, d, H, M, S,   era, yoe, doy, doe, dias) {
  if (m <= 2) y -= 1
  era = int(y / 400)
  yoe = y - era * 400
  doy = int((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1
  doe = yoe * 365 + int(yoe / 4) - int(yoe / 100) + doy
  dias = era * 146097 + doe - 719468
  return dias * 86400 + H * 3600 + M * 60 + S
}
function minutos(s) { return sprintf("%.1f min", s / 60) }
{
  sub(/\r$/, "")
  if ($0 !~ /^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z\|[^|]+\|/) { malas++; next }
  iso = substr($0, 1, 20)
  resto = substr($0, 22)
  p = index(resto, "|")
  ev = substr(resto, 1, p - 1)
  det = substr(resto, p + 1)
  y = substr(iso, 1, 4) + 0; mo = substr(iso, 6, 2) + 0; d = substr(iso, 9, 2) + 0
  H = substr(iso, 12, 2) + 0; M = substr(iso, 15, 2) + 0; S = substr(iso, 18, 2) + 0
  dm = (mo == 2) ? ((y % 4 == 0 && (y % 100 != 0 || y % 400 == 0)) ? 29 : 28) : ((mo == 4 || mo == 6 || mo == 9 || mo == 11) ? 30 : 31)
  if (y < 1970 || mo < 1 || mo > 12 || d < 1 || d > dm || H > 23 || M > 59 || S > 60) { malas++; next }
  t = epoch(y, mo, d, H, M, S)
  c = index(ev, ":")
  if (c > 0) { u = substr(ev, 1, c - 1); h = substr(ev, c + 1) } else { u = "(general)"; h = ev }
  if (!(u in n)) { orden[++nu] = u; n[u] = 0 }
  i = ++n[u]
  T[u, i] = t; I[u, i] = iso; H_[u, i] = h; D[u, i] = det
  if (i >= 2) {
    dl = t - T[u, i - 1]
    if (dl > mejor[u]) { mejor[u] = dl; mi[u] = i }
  }
  total++
  if (total == 1 || t < tmin) { tmin = t; imin = iso }
  if (total == 1 || t > tmax) { tmax = t; imax = iso }
  if (u == "corrida") {
    nc++
    if (nc == 1 || t < cmin) { cmin = t; icmin = iso }
    if (nc == 1 || t > cmax) { cmax = t; icmax = iso }
  }
}
END {
  if (total == 0) {
    print "Corrida: " corrida
    print "Sin hitos registrados."
    if (malas > 0) print "Lineas mal formadas ignoradas: " malas
    print "ESTADO resumen_vacio"
    exit
  }
  if (nc >= 2) { ini = cmin; fn = cmax; ii = icmin; ifn = icmax; base = "hitos corrida:*" }
  else { ini = tmin; fn = tmax; ii = imin; ifn = imax; base = "primer a ultimo hito" }
  dur = fn - ini
  print "Corrida: " corrida
  extra = ""
  if (dur >= 3600) extra = sprintf(" (%d h %d min)", int(dur / 3600), int((dur % 3600) / 60))
  print "Total: " minutos(dur) extra " de " ii " a " ifn " (" base ")"
  print "Hitos: " total " en " nu " unidades"
  if (malas > 0) print "Lineas mal formadas ignoradas: " malas
  print "Horas en UTC. Minutos: desde el hito anterior de la unidad y desde su primer hito."
  dia0 = substr(ii, 1, 10)
  for (k = 1; k <= nu; k++) {
    u = orden[k]
    span = T[u, n[u]] - T[u, 1]
    print ""
    print "Unidad " u " (" n[u] (n[u] == 1 ? " hito" : " hitos") ", " minutos(span) " del primero al ultimo)"
    for (i = 1; i <= n[u]; i++) {
      hora = substr(I[u, i], 12, 8)
      if (substr(I[u, i], 1, 10) != dia0) hora = substr(I[u, i], 1, 10) " " hora
      if (i == 1) rel = "primer hito de la unidad"
      else rel = "+" minutos(T[u, i] - T[u, i - 1]) " desde el anterior, +" minutos(T[u, i] - T[u, 1]) " desde el primero"
      linea = "  " hora "  " H_[u, i] "  " rel
      if (D[u, i] != "") linea = linea "  [" D[u, i] "]"
      if (i == mi[u] && mejor[u] > 0) linea = linea "  <== MAYOR ESPERA"
      print linea
    }
  }
}')" || {
    echo "error: fallo al leer u ordenar los hitos (awk o sort)" >&2
    fin 2 resumen_fallido
  }
  printf '%s\n' "$salida" | grep -v '^ESTADO '
  if printf '%s\n' "$salida" | grep -q '^ESTADO resumen_vacio'; then
    fin 0 sin_hitos
  fi
  fin 0 resumen_ok
}

cmd_borrar() {
  [ "$#" -eq 1 ] || uso
  validar_corrida "$1"
  requiere_dir
  local f
  f="$(archivo_de "$1")"
  if [ -e "$f" ] || [ -L "$f" ]; then
    rm -f -- "$f" || {
      echo "error: no pude borrar $f" >&2
      fin 2 no_se_pudo_borrar
    }
    echo "borrado: $f"
    fin 0 borrada
  fi
  echo "no existia: $f"
  fin 0 no_existia
}

cmd_listar() {
  [ "$#" -eq 0 ] || uso
  requiere_dir
  local f nombre cuenta total=0
  if [ -d "$DIR" ]; then
    for f in "$DIR"/hitos-*.log; do
      [ -f "$f" ] || continue
      nombre="${f##*/hitos-}"
      nombre="${nombre%.log}"
      cuenta="$(grep -c . "$f" 2>/dev/null || true)"
      echo "corrida $nombre: ${cuenta:-0} hitos"
      total=$((total + 1))
    done
  fi
  [ "$total" -gt 0 ] || echo "(no hay corridas con hitos en $DIR)"
  fin 0 "ok_${total}_corridas"
}

cmd_etapas() {
  [ "$#" -eq 1 ] || uso
  validar_corrida "$1"
  requiere_dir
  requiere awk sort grep
  local f
  f="$(archivo_de "$1")"
  if [ ! -f "$f" ]; then
    echo "no existe el archivo de hitos de la corrida '$1' ($f)"
    fin 2 corrida_inexistente
  fi
  if [ ! -r "$f" ]; then
    echo "no puedo leer el archivo de hitos ($f)"
    fin 2 archivo_ilegible
  fi
  local salida
  salida="$(set -o pipefail; sort -s -t'|' -k1,1 "$f" | awk -v corrida="$1" '
function epoch(y, m, d, H, M, S,   era, yoe, doy, doe, dias) {
  if (m <= 2) y -= 1
  era = int(y / 400)
  yoe = y - era * 400
  doy = int((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1
  doe = yoe * 365 + int(yoe / 4) - int(yoe / 100) + doy
  dias = era * 146097 + doe - 719468
  return dias * 86400 + H * 3600 + M * 60 + S
}
function minf(s) { return sprintf("%.1f", s / 60) }
BEGIN {
  n_et = 6
  et[1] = "lanzamiento"; et[2] = "lider_listo"; et[3] = "cierre_listo"
  et[4] = "verificador_listo"; et[5] = "push"; et[6] = "pr_abierto"
  for (i = 1; i <= n_et; i++) { idx[et[i]] = i; ancho[i] = length(et[i]) + 2 }
  if (ancho[5] < 7) ancho[5] = 7
  if (ancho[6] < 12) ancho[6] = 12
}
{
  sub(/\r$/, "")
  if ($0 !~ /^[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]:[0-9][0-9]Z\|[^|]+\|/) { malas++; next }
  iso = substr($0, 1, 20)
  resto = substr($0, 22)
  p = index(resto, "|")
  ev = substr(resto, 1, p - 1)
  y = substr(iso, 1, 4) + 0; mo = substr(iso, 6, 2) + 0; d = substr(iso, 9, 2) + 0
  H = substr(iso, 12, 2) + 0; M = substr(iso, 15, 2) + 0; S = substr(iso, 18, 2) + 0
  dm = (mo == 2) ? ((y % 4 == 0 && (y % 100 != 0 || y % 400 == 0)) ? 29 : 28) : ((mo == 4 || mo == 6 || mo == 9 || mo == 11) ? 30 : 31)
  if (y < 1970 || mo < 1 || mo > 12 || d < 1 || d > dm || H > 23 || M > 59 || S > 60) { malas++; next }
  t = epoch(y, mo, d, H, M, S)
  c = index(ev, ":")
  if (c > 0) { u = substr(ev, 1, c - 1); h = substr(ev, c + 1) } else { u = "(general)"; h = ev }
  if (!(u in conocida)) { conocida[u] = 1; orden[++nuni] = u; nev[u] = 0 }
  if ((h in idx) && !((u, idx[h]) in visto)) {
    visto[u, idx[h]] = 1
    k = ++nev[u]
    est[u, k] = idx[h]
    T_est[u, k] = t
  }
  total++
  if (total == 1 || t < tmin) { tmin = t; imin = iso }
  if (total == 1 || t > tmax) { tmax = t; imax = iso }
}
END {
  if (total == 0) {
    print "Sin hitos registrados."
    if (malas > 0) print "Lineas mal formadas ignoradas: " malas
    print "ESTADO etapas_vacio"
    exit
  }
  print "Corrida: " corrida
  linea = "Etapas estandar (en orden):"
  for (i = 1; i <= n_et; i++) linea = linea (i == 1 ? " " : ", ") et[i]
  print linea
  print "Minutos por etapa: del hito de la etapa al siguiente hito estandar de la misma unidad."
  print ""
  wu = 12
  for (k = 1; k <= nuni; k++) if (length(orden[k]) + 2 > wu) wu = length(orden[k]) + 2
  printf "%-*s", wu, "Unidad"
  for (i = 1; i <= n_et; i++) printf "%*s", ancho[i], et[i]
  printf "\n"
  for (k = 1; k <= nuni; k++) {
    u = orden[k]
    for (i = 1; i <= n_et; i++) V[u, i] = -1
    for (j = 1; j < nev[u]; j++) V[u, est[u, j]] = T_est[u, j + 1] - T_est[u, j]
    printf "%-*s", wu, u
    for (i = 1; i <= n_et; i++) printf "%*s", ancho[i], (V[u, i] >= 0 ? minf(V[u, i]) : "-")
    printf "\n"
  }
  printf "%-*s", wu, "TOTAL"
  for (i = 1; i <= n_et; i++) {
    suma = 0; hay = 0
    for (k = 1; k <= nuni; k++) if (V[orden[k], i] >= 0) { suma += V[orden[k], i]; hay = 1 }
    printf "%*s", ancho[i], (hay ? minf(suma) : "-")
  }
  printf "\n\n"
  m = 0
  for (k = 1; k <= nuni; k++) {
    u = orden[k]
    for (j = 1; j < nev[u]; j++) {
      m++
      tr_dur[m] = T_est[u, j + 1] - T_est[u, j]
      tr_u[m] = u; tr_a[m] = est[u, j]; tr_b[m] = est[u, j + 1]
    }
  }
  print "Transiciones mas lentas:"
  if (m == 0) print "  (no hay transiciones entre etapas)"
  for (r = 1; r <= 3 && r <= m; r++) {
    mejor = -1
    for (q = 1; q <= m; q++) if (!usado[q] && (mejor == -1 || tr_dur[q] > tr_dur[mejor])) mejor = q
    if (mejor == -1) break
    usado[mejor] = 1
    printf "  %d) %s: %s -> %s  %s min\n", r, tr_u[mejor], et[tr_a[mejor]], et[tr_b[mejor]], minf(tr_dur[mejor])
  }
  print ""
  print "Pared: " minf(tmax - tmin) " min de " imin " a " imax
}')" || {
    echo "error: fallo al leer u ordenar los hitos (awk o sort)" >&2
    fin 2 etapas_fallidas
  }
  printf '%s\n' "$salida" | grep -v '^ESTADO '
  if printf '%s\n' "$salida" | grep -q '^ESTADO etapas_vacio'; then
    fin 0 sin_hitos
  fi
  fin 0 etapas_ok
}

# ---------------------------------------------------------------------------------------------------------
# Selftest
# ---------------------------------------------------------------------------------------------------------
cmd_selftest() {
  local base
  base="$(mktemp -d "${TMPDIR:-/tmp}/hitos-selftest.XXXXXX")" || {
    echo "error: no pude crear carpeta temporal" >&2
    fin 4 error_de_uso
  }
  trap 'rm -rf -- "$base"' EXIT
  local hd="$base/hitos-dir"
  local fallos=0 total=0 OUT RC
  local centinela="$base/fuera.txt"
  echo "no tocar" >"$centinela"

  ejecutar() { # ejecutar [VAR=valor ...] -- args...
    local envs=()
    while [ "$#" -gt 0 ] && [ "$1" != "--" ]; do
      envs+=("$1")
      shift
    done
    shift
    OUT="$(env HITOS_DIR="$hd" "${envs[@]}" bash "$SELF" "$@" 2>&1)"
    RC=$?
  }
  ok() { # ok <descripcion> <comando-de-prueba...>
    local desc="$1"
    shift
    total=$((total + 1))
    if "$@"; then
      echo "ok: $desc"
    else
      echo "FALLA: $desc"
      fallos=$((fallos + 1))
    fi
  }
  # shellcheck disable=SC2317  # estas funciones se invocan de forma indirecta mediante ok()
  rc_es() { [ "$RC" -eq "$1" ]; }
  # shellcheck disable=SC2317
  rc_y_tiene() { [ "$RC" -eq "$1" ] && printf '%s\n' "$OUT" | grep -qF -- "$2"; }
  # shellcheck disable=SC2317
  sal_tiene() { printf '%s\n' "$OUT" | grep -qF -- "$1"; }
  # shellcheck disable=SC2317
  sal_no_tiene() { ! printf '%s\n' "$OUT" | grep -qF -- "$1"; }
  # shellcheck disable=SC2317
  sal_regex() { printf '%s\n' "$OUT" | grep -qE -- "$1"; }
  marca() { # marca <hora> <corrida> <evento> [detalle]
    local h="$1"
    shift
    ejecutar HITOS_AHORA="$h" -- marcar "$@"
  }

  # 1. marcar crea carpeta 700 y archivo 600 con el formato exacto
  marca 2026-10-08T10:00:00Z c1 corrida:inicio arranque de la corrida
  ok "marcar sale con codigo 0" rc_es 0
  ok "marcar termina con RESULTADO: hito_registrado" sal_tiene "RESULTADO: hito_registrado"
  ok "la carpeta de hitos tiene permisos 700" test "$(stat -c %a "$hd")" = "700"
  ok "el archivo de la corrida tiene permisos 600" test "$(stat -c %a "$hd/hitos-c1.log")" = "600"
  ok "la linea tiene formato AAAA-MM-DDTHH:MM:SSZ|evento|detalle" \
    test "$(cat "$hd/hitos-c1.log")" = "2026-10-08T10:00:00Z|corrida:inicio|arranque de la corrida"

  # 2. detalle vacio, evento sin unidad, sanitizacion
  marca 2026-10-08T10:00:05Z c1 solo_hito
  ok "evento sin unidad y sin detalle se acepta" rc_es 0
  ok "queda una linea con detalle vacio" grep -qx '2026-10-08T10:00:05Z|solo_hito|' "$hd/hitos-c1.log"
  marca 2026-10-08T10:00:06Z c1 A:x $'uno|dos\ntres'
  ok "el detalle reemplaza '|' por '/' y el salto de linea por espacio" \
    grep -qxF '2026-10-08T10:00:06Z|A:x|uno/dos tres' "$hd/hitos-c1.log"
  ok "cada hito ocupa exactamente una linea" test "$(wc -l <"$hd/hitos-c1.log")" -eq 3

  # 3. validacion de nombres y entradas invalidas
  ejecutar -- marcar ../x corrida:inicio
  ok "corrida '../x' se rechaza con codigo 4" rc_es 4
  ejecutar -- marcar "" corrida:inicio
  ok "corrida vacia se rechaza con codigo 4" rc_es 4
  ejecutar -- marcar .oculta corrida:inicio
  ok "corrida que empieza con punto se rechaza" rc_es 4
  ejecutar -- marcar "a b" corrida:inicio
  ok "corrida con espacio se rechaza" rc_es 4
  ejecutar -- marcar c1 ""
  ok "evento vacio se rechaza con codigo 4" rc_es 4
  ejecutar -- marcar c1 "a b"
  ok "evento con espacio se rechaza con codigo 4" rc_es 4
  ejecutar -- marcar c1 a:b:c
  ok "evento con dos ':' se rechaza con codigo 4" rc_es 4
  ejecutar -- marcar c1 ":solo"
  ok "evento con unidad vacia se rechaza con codigo 4" rc_es 4
  ejecutar HITOS_AHORA=ayer -- marcar c1 A:y
  ok "HITOS_AHORA invalida se rechaza con codigo 4" rc_es 4
  ejecutar -- marcar c1
  ok "marcar sin evento es error de uso (4)" rc_es 4
  ejecutar -- resumen ../x
  ok "resumen '../x' se rechaza con codigo 4" rc_es 4
  ejecutar -- borrar ../fuera
  ok "borrar '../fuera' se rechaza con codigo 4" rc_es 4
  ejecutar -- borrar ""
  ok "borrar con nombre vacio se rechaza con codigo 4" rc_es 4
  ejecutar -- inventado
  ok "comando desconocido es error de uso (4)" rc_es 4
  ejecutar --
  ok "sin argumentos es error de uso (4)" rc_es 4
  ok "ningun rechazo escribio archivos raros" test "$(find "$hd" -mindepth 1 | wc -l)" -eq 1

  # 4. hora real con date -u
  local a b d
  a="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  ejecutar -- marcar real corrida:inicio
  d="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  b="$(cut -d'|' -f1 "$hd/hitos-real.log")"
  # shellcheck disable=SC2016
  ok "sin HITOS_AHORA usa la hora real de date -u (entre antes y despues)" \
    bash -c '[[ ! "$1" < "$2" && ! "$1" > "$3" ]]' _ "$b" "$a" "$d"
  ok "la hora real tiene el formato ISO con Z" bash -c "[[ '$b' =~ $RE_HORA ]]"

  # 5. resumen con horas fijas, hitos desordenados y unidades
  marca 2026-10-08T10:31:00Z c2 corrida:fin
  marca 2026-10-08T10:17:30Z c2 A:pr_abierto
  marca 2026-10-08T10:00:00Z c2 corrida:inicio
  marca 2026-10-08T10:11:00Z c2 A:listo_codigo
  marca 2026-10-08T10:01:00Z c2 A:inicio
  marca 2026-10-08T10:30:00Z c2 B:listo_prueba detalle b
  marca 2026-10-08T10:02:00Z c2 B:inicio
  marca 2026-10-08T10:16:00Z c2 A:listo_prueba
  ejecutar -- resumen c2
  ok "resumen sale con codigo 0" rc_es 0
  ok "resumen termina con RESULTADO: resumen_ok" sal_tiene "RESULTADO: resumen_ok"
  ok "total usa los hitos corrida:* (31.0 min)" sal_tiene "Total: 31.0 min"
  ok "cuenta 8 hitos en 3 unidades" sal_tiene "Hitos: 8 en 3 unidades"
  ok "la unidad A tiene 4 hitos y 16.5 min de primero a ultimo" sal_tiene "Unidad A (4 hitos, 16.5 min del primero al ultimo)"
  ok "A:listo_codigo muestra +10.0 min desde el anterior y +10.0 min desde el primero" \
    sal_regex "listo_codigo  \+10\.0 min desde el anterior, \+10\.0 min desde el primero"
  ok "A:listo_prueba muestra +5.0 min desde el anterior y +15.0 min desde el primero" \
    sal_regex "listo_prueba  \+5\.0 min desde el anterior, \+15\.0 min desde el primero"
  ok "el primer hito de A se identifica como primero de la unidad" sal_regex "10:01:00  inicio  primer hito de la unidad"
  ok "MAYOR ESPERA marca el tramo de 10 min de A (listo_codigo)" sal_regex "listo_codigo .*MAYOR ESPERA"
  ok "MAYOR ESPERA no marca otros hitos de A" bash -c "! printf '%s\n' \"\$1\" | grep -E 'listo_prueba  \+5|pr_abierto' | grep -q MAYOR" _ "$OUT"
  ok "MAYOR ESPERA marca el unico tramo de B (28 min)" sal_regex "listo_prueba  \+28\.0 min desde el anterior.*\[detalle b\].*MAYOR ESPERA"
  ok "hay una marca MAYOR ESPERA por unidad (3)" test "$(printf '%s\n' "$OUT" | grep -c 'MAYOR ESPERA')" -eq 3
  # shellcheck disable=SC2016
  ok "los hitos salen ordenados por hora dentro de la unidad" \
    bash -c 'printf "%s\n" "$1" | grep -E "^  10:" | sed -n 3,6p | cut -c3-10 | tr "\n" " " | grep -q "10:01:00 10:11:00 10:16:00 10:17:30"' _ "$OUT"
  ok "la salida es texto plano sin tablas de markdown" sal_no_tiene "|"

  # 6. total sin hitos corrida:* y cruce de medianoche
  marca 2026-10-08T23:50:00Z c3 A:inicio
  marca 2026-10-09T00:10:00Z c3 A:fin
  marca 2026-10-09T01:20:00Z c3 B:suelto
  ejecutar -- resumen c3
  ok "sin hitos corrida:* el total va del primero al ultimo (90.0 min)" sal_tiene "Total: 90.0 min (1 h 30 min)"
  ok "el cruce de medianoche calcula 20.0 min en A" sal_tiene "+20.0 min desde el anterior"
  ok "un hito de otro dia muestra su fecha" sal_tiene "2026-10-09 00:10:00"
  ok "una unidad con un solo hito no marca MAYOR ESPERA" bash -c "! printf '%s\n' \"\$1\" | grep -A2 'Unidad B' | grep -q MAYOR" _ "$OUT"
  marca 2026-10-08T12:00:00Z c3b solo_hito
  marca 2026-10-08T12:05:00Z c3b otro_hito
  ejecutar -- resumen c3b
  ok "eventos sin unidad caen en la unidad (general)" sal_tiene "Unidad (general) (2 hitos"

  # 7. archivo vacio, inexistente y lineas mal formadas
  : >"$hd/hitos-vacia.log"
  ejecutar -- resumen vacia
  ok "archivo vacio: codigo 0" rc_es 0
  ok "archivo vacio: RESULTADO: sin_hitos" sal_tiene "RESULTADO: sin_hitos"
  ejecutar -- resumen nunca
  ok "corrida inexistente: codigo 2" rc_es 2
  ok "corrida inexistente: RESULTADO: corrida_inexistente" sal_tiene "RESULTADO: corrida_inexistente"
  printf '%s\n' 'basura sin formato' '2026-13-45T99:99:99Z|A:malo|x' '2026-10-08T10:00:00Z|A:inicio|' '2026-10-08T10:04:00Z|A:fin|' >"$hd/hitos-mala.log"
  ejecutar -- resumen mala
  ok "lineas mal formadas: se ignoran y se cuentan" sal_tiene "Lineas mal formadas ignoradas: 2"
  ok "lineas mal formadas: los hitos validos se resumen (4.0 min)" sal_tiene "Total: 4.0 min"

  # 8. listar y borrar (solo ese archivo)
  ejecutar -- listar
  ok "listar muestra la corrida c1 con 3 hitos" sal_tiene "corrida c1: 3 hitos"
  ok "listar muestra la corrida c2 con 8 hitos" sal_tiene "corrida c2: 8 hitos"
  ok "listar termina con RESULTADO: ok_N_corridas" sal_regex "RESULTADO: ok_[0-9]+_corridas"
  ejecutar -- borrar c1
  ok "borrar sale con codigo 0 y RESULTADO: borrada" sal_tiene "RESULTADO: borrada"
  ok "borrar elimino el archivo de c1" test ! -e "$hd/hitos-c1.log"
  ok "borrar no toco la corrida c2" test -f "$hd/hitos-c2.log"
  ok "borrar no toco archivos fuera de la carpeta de hitos" test "$(cat "$centinela")" = "no tocar"
  ejecutar -- borrar c1
  ok "borrar una corrida inexistente es idempotente (codigo 0)" rc_es 0
  ok "borrar una corrida inexistente dice no_existia" sal_tiene "RESULTADO: no_existia"
  ejecutar -- listar
  ok "listar ya no muestra c1" sal_no_tiene "corrida c1:"
  rm -rf -- "$hd"
  ejecutar -- listar
  ok "listar sin carpeta de hitos sale con codigo 0 y 0 corridas" sal_tiene "RESULTADO: ok_0_corridas"

  # 9. entradas hostiles y casos extremos
  ejecutar -- marcar sanea A:x $'rojo\x1b[31m campana\x07 tab\tfin'
  # shellcheck disable=SC2016
  ok "el detalle no conserva caracteres de control (ESC, BEL, tab)" bash -c '! LC_ALL=C grep -q "[[:cntrl:]]" <(head -c -1 "$1")' _ "$hd/hitos-sanea.log"
  ok "el detalle con control sigue en una sola linea" test "$(wc -l <"$hd/hitos-sanea.log")" -eq 1
  ejecutar -- marcar $'c1\n' A:x
  ok "corrida con salto de linea final se rechaza (4)" rc_es 4
  ejecutar -- marcar c1 $'A:x\n'
  ok "evento con salto de linea final se rechaza (4)" rc_es 4
  ejecutar -- marcar "exito" A:x "hola nandu $(printf '\303\261') \$(id) \`id\`"
  ok "detalle con Unicode y metacaracteres de shell se guarda literal" grep -qF 'nandu ' "$hd/hitos-exito.log"
  ejecutar -- marcar "$(printf '\303\251')x" A:x
  ok "corrida con letra no ASCII se rechaza (4)" rc_es 4
  ejecutar -- marcar "$(printf 'a%.0s' $(seq 1 81))" A:x
  ok "corrida de 81 caracteres se rechaza (4)" rc_es 4
  ln -s "$centinela" "$hd/hitos-enlace.log"
  ejecutar -- marcar enlace A:x
  ok "marcar se niega a escribir a traves de un enlace simbolico (4)" rc_es 4
  ok "el archivo apuntado por el enlace queda intacto" test "$(cat "$centinela")" = "no tocar"
  printf '2026-10-08T10:00:00Z|A:a|x' >"$hd/hitos-sinnl.log"
  marca 2026-10-08T10:01:00Z sinnl A:b
  ok "si el archivo no termina en salto de linea, el hito nuevo no se pega" test "$(wc -l <"$hd/hitos-sinnl.log")" -eq 2
  printf '%s\n' '2026-02-31T10:00:00Z|A:a|x' '1969-12-31T23:59:59Z|A:b|x' '2026-10-08T24:00:00Z|A:c|x' \
    '2027-02-29T10:00:00Z|A:d|x' '2028-02-29T10:00:00Z|A:e|x' '2028-03-01T10:00:00Z|A:f|x' >"$hd/hitos-fechas.log"
  ejecutar -- resumen fechas
  ok "fechas imposibles (31 feb, 1969, hora 24, 29 feb no bisiesto) se ignoran y cuentan" sal_tiene "Lineas mal formadas ignoradas: 4"
  ok "29 de febrero bisiesto cuenta: de 2028-02-29 a 2028-03-01 son 1440.0 min" sal_tiene "+1440.0 min desde el anterior"
  local hd2="$base/carpeta con espacio/hitos"
  OUT="$(env HITOS_DIR="$hd2" HITOS_AHORA=2026-10-08T10:00:00Z bash "$SELF" marcar e A:x 2>&1)"
  RC=$?
  ok "HITOS_DIR con espacios en la ruta funciona" test -f "$hd2/hitos-e.log"
  ok "la carpeta creada con ruta anidada es 700" test "$(stat -c %a "$hd2")" = "700"
  OUT="$(env -u HITOS_DIR -u HOME bash "$SELF" listar 2>&1)"
  RC=$?
  ok "sin HOME ni HITOS_DIR: codigo 4 con RESULTADO (no un error de bash)" rc_y_tiene 4 "RESULTADO: error_de_uso"
  local ncon=20 i
  for i in $(seq 1 "$ncon"); do
    env HITOS_DIR="$hd" bash "$SELF" marcar conc "A:e$i" >/dev/null 2>&1 &
  done
  wait
  ok "$ncon marcar simultaneos dejan $ncon lineas completas" test "$(wc -l <"$hd/hitos-conc.log")" -eq "$ncon"
  ok "los marcar simultaneos no corrompen lineas" test "$(grep -cE '^[0-9TZ:-]{20}\|A:e[0-9]+\|$' "$hd/hitos-conc.log")" -eq "$ncon"
  # herramientas faltantes: un PATH solo con lo basico y sin awk
  local pb="$base/pathsinawk" t
  mkdir -p "$pb"
  for t in dirname basename tail sort grep mkdir chmod rm date cat; do ln -s "$(command -v "$t")" "$pb/$t"; done
  OUT="$(env HITOS_DIR="$hd" PATH="$pb" "$BASH" "$SELF" resumen sinnl 2>&1)"
  RC=$?
  ok "sin awk en el PATH, resumen falla con 4 y lo dice" rc_y_tiene 4 "falta la herramienta 'awk'"
  ok "sin awk en el PATH, resumen no finge exito" sal_no_tiene "resumen_ok"
  if [ "$(id -u)" -ne 0 ]; then
    cp "$hd/hitos-sinnl.log" "$hd/hitos-cerrada.log"
    chmod 000 "$hd/hitos-cerrada.log"
    ejecutar -- resumen cerrada
    ok "archivo sin permiso de lectura: codigo 2 y archivo_ilegible (no sin_hitos)" rc_y_tiene 2 "RESULTADO: archivo_ilegible"
    chmod 600 "$hd/hitos-cerrada.log"
  fi

  echo "pruebas: $((total - fallos)) de $total en verde"
  if [ "$fallos" -eq 0 ]; then
    fin 0 selftest_ok
  fi
  fin 2 "selftest_con_${fallos}_fallos"
}

[ "$#" -ge 1 ] || uso
comando="$1"
shift
case "$comando" in
  marcar) cmd_marcar "$@" ;;
  resumen) cmd_resumen "$@" ;;
  etapas) cmd_etapas "$@" ;;
  borrar) cmd_borrar "$@" ;;
  listar) cmd_listar "$@" ;;
  --selftest) cmd_selftest ;;
  *) uso ;;
esac
