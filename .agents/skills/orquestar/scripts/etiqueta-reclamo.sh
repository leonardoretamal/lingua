#!/usr/bin/env bash
# etiqueta-reclamo.sh: pone o quita el label `human-owned` (nombre en `etiquetaReclamo` del perfil, por defecto `human-owned`) en los issues de
# las tarjetas que la corrida del modo tablero tiene en curso. Es la señal para el agente de Cristhian (super-board): desde el PR
# soultech-OS/soultech-marketplace-web#484 (issue #483) ese agente ignora en Building, QA y Review toda tarjeta con ese label (Ready no cambia).
#
# Es REST puro (`gh api`), sin GraphQL. Nunca crea el label: si no existe en el repo informa ETIQUETA_FALTA y no hace nada. Solo toca los
# issues que se le pasan; nunca borra otros labels. Idempotente (poner uno ya puesto o quitar uno ausente no es error).
#
# Uso:  etiqueta-reclamo.sh --repo <owner/repo> (--add | --remove) [--label human-owned] <issue>...
# Cuando: --add justo ANTES de pasar la tarjeta a Building (reclamo Ready a Building) y antes de worktrees y lideres; --remove al llegar a
# Done (tras el merge), a Blocked, o cuando una rebotada a Ready saca la tarjeta de la corrida.
# Resultado final (ultima linea): RESULTADO: ETIQUETA_OK <n>/<total> | ETIQUETA_FALTA | ETIQUETA_FALLA <lista> | ERROR_USO
# Codigos de salida: 0 ok, 1 fallo parcial, 2 el label no existe, 4 error de uso.
set -u

repo=""; modo=""; label="human-owned"; issues=()
while [ $# -gt 0 ]; do
  case "$1" in
    --repo) repo="${2:-}"; shift 2 ;;
    --add) modo="add"; shift ;;
    --remove) modo="remove"; shift ;;
    --label) label="${2:-}"; shift 2 ;;
    -h|--help) sed -n 2,17p "$0"; exit 0 ;;
    -*) echo "ERROR_USO: opcion desconocida $1"; echo "RESULTADO: ERROR_USO"; exit 4 ;;
    *) issues+=("$1"); shift ;;
  esac
done
if [ -z "$repo" ] || [ -z "$modo" ] || [ -z "$label" ] || [ ${#issues[@]} -eq 0 ]; then
  echo "uso: etiqueta-reclamo.sh --repo <owner/repo> (--add|--remove) [--label <nombre>] <issue>..."; echo "RESULTADO: ERROR_USO"; exit 4
fi
case "$repo" in */*) ;; *) echo "ERROR_USO: --repo debe ser owner/repo"; echo "RESULTADO: ERROR_USO"; exit 4 ;; esac
for i in "${issues[@]}"; do
  case "$i" in ''|*[!0-9]*) echo "ERROR_USO: issue invalido $i"; echo "RESULTADO: ERROR_USO"; exit 4 ;; esac
done

enc=$(printf '%s' "$label" | jq -sRr @uri)
if ! timeout 60 gh api "repos/$repo/labels/$enc" --jq '.name' >/dev/null 2>&1; then
  echo "ETIQUETA_FALTA el label '$label' no existe en $repo (no se crea)"; echo "RESULTADO: ETIQUETA_FALTA"; exit 2
fi

ok=0; falla=()
for i in "${issues[@]}"; do
  if [ "$modo" = "add" ]; then
    if timeout 60 gh api -X POST "repos/$repo/issues/$i/labels" -f "labels[]=$label" --jq '.[].name' >/dev/null 2>&1; then
      echo "PUESTO #$i"; ok=$((ok + 1)); else echo "FALLA #$i"; falla+=("$i"); fi
  else
    out=$(timeout 60 gh api -X DELETE "repos/$repo/issues/$i/labels/$enc" 2>&1); rc=$?
    if [ $rc -eq 0 ] || printf '%s' "$out" | grep -q "404"; then
      echo "QUITADO #$i"; ok=$((ok + 1)); else echo "FALLA #$i"; falla+=("$i"); fi
  fi
done

if [ ${#falla[@]} -gt 0 ]; then echo "RESULTADO: ETIQUETA_FALLA ${falla[*]}"; exit 1; fi
echo "RESULTADO: ETIQUETA_OK $ok/${#issues[@]}"
