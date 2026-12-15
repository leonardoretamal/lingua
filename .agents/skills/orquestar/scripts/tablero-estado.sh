#!/usr/bin/env bash
# tablero-estado.sh: el LIDER (o el orquestador) REPORTA la etapa de su unidad. No llama a gh ni gasta cuota: solo escribe un archivo
# que lee el vigia lento (tablero-vigia.sh, red de seguridad cada 30 min) y deja constancia para el orquestador, que mueve la tarjeta
# al recibir la etiqueta final del lider (mover-tablero.sh, UNA mutacion por movimiento).
#
# Uso:  tablero-estado.sh <corrida> <unidad> <Building|QA|Review|Blocked|Done>
#   <corrida> p. ej. bb-2026-11-23; <unidad> p. ej. U1. Archivo: ~/.cache/orquestar/<corrida>/tablero-estado/<unidad>
# Que reporta el lider (decision de Leonardo, 23-nov-2026, «ambos»: reportes mas vigia lento):
#   Building al arrancar una tarjeta y QA al empezar su ronda de cierre (solo los honra el vigia con carrilesPropios=true);
#   Review  al abrir su PR (tras PR_ABIERTO verificado);
#   Blocked al terminar con ESCALACION o BLOQUEO;
#   Done    si detecta que su PR ya se mergeo o sus issues se cerraron.
# Ready NUNCA es valido aqui. Building y QA solo tienen efecto en perfiles con carrilesPropios=true; con nuncaUsar el vigia los ignora.
# Resultado: RESULTADO: ESTADO_ESCRITO | ERROR_USO
set -u
[ $# -eq 3 ] || { echo "uso: tablero-estado.sh <corrida> <unidad> <Building|QA|Review|Blocked|Done>"; echo "RESULTADO: ERROR_USO"; exit 4; }
case "$3" in Building|QA|Review|Blocked|Done) ;; *) echo "estado invalido: $3 (solo Building, QA, Review, Blocked o Done)"; echo "RESULTADO: ERROR_USO"; exit 4 ;; esac
case "$1$2" in *[!A-Za-z0-9._-]*) echo "corrida o unidad con caracteres no validos"; echo "RESULTADO: ERROR_USO"; exit 4 ;; esac
d="$HOME/.cache/orquestar/$1/tablero-estado"; mkdir -p "$d"
printf '%s\n' "$3" > "$d/$2"
echo "$2 -> $3 ($(date -u +%T)Z)"; echo "RESULTADO: ESTADO_ESCRITO"
