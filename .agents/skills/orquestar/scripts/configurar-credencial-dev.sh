#!/usr/bin/env bash
# configurar-credencial-dev.sh: guarda UNA SOLA VEZ la credencial de la base de DEV para el ejecutor de migraciones,
# sin que el secreto pase por el chat ni por la pantalla. Lee del PORTAPAPELES de Windows (WSL), valida contra el
# perfil, escribe el archivo con permisos 600 y limpia el portapapeles.
#
#   MODO TOKEN (el configurado hoy para BuyBolivia): en https://supabase.com/dashboard/account/tokens > "Generate new token" > nombre
#           "orquestar-dev" > copia el token (empieza con sbp_; se muestra una sola vez). Luego:
#           ! ~/.claude/skills/orquestar/scripts/configurar-credencial-dev.sh token 90      (90 = dias de validez que elegiste; anota el vencimiento)
#           El token alcanza TODOS los proyectos de tu cuenta, incluido produccion: el ejecutor solo usa el proyecto de dev del
#           perfil, y puedes revocarlo cuando quieras en esa misma pagina.
#   MODO CONTRASENA (driver pg): pasos 1 y 2 de abajo.
#   Paso 1: en Supabase (proyecto de DEV) > Connect > "Session pooler" > copia la cadena (trae [YOUR-PASSWORD]).
#           Luego:  ! ~/.claude/skills/orquestar/scripts/configurar-credencial-dev.sh plantilla
#   Paso 2: copia la contrasena de la base de dev (Settings > Database). Luego:
#           ! ~/.claude/skills/orquestar/scripts/configurar-credencial-dev.sh password
#   (o, si la cadena ya trae la contrasena puesta:  ... configurar-credencial-dev.sh completa)
#
# Nunca imprime la cadena ni la contrasena. Variables solo para pruebas: ORQ_CLIP_FILE (leer de un archivo en vez
# del portapapeles), ORQ_DEST (archivo destino), ORQ_NO_CHECK=1 (no probar la conexion).
set -euo pipefail
PERFIL="${ORQ_PERFIL:-buybolivia}"
DEST="${ORQ_DEST:-$HOME/.config/orquestar/${PERFIL}-dev.env}"
TMP="$(dirname "$DEST")/.${PERFIL}-plantilla.tmp"
REPO="${ORQ_REPO:-$HOME/dev/buybolivia/old-buybolivia/discover-stc-backend}"
SC="$HOME/.claude/skills/orquestar/scripts/aplicar-migracion-dev.mjs"
modo="${1:-}"

leer_portapapeles() {
  if [ -n "${ORQ_CLIP_FILE:-}" ]; then tr -d '\r' < "$ORQ_CLIP_FILE" | sed -e 's/[[:space:]]*$//' | head -n1; return; fi
  command -v powershell.exe >/dev/null || { echo "No encuentro powershell.exe (¿estás en WSL?)." >&2; exit 3; }
  powershell.exe -NoProfile -Command 'Get-Clipboard' | tr -d '\r' | sed -e 's/[[:space:]]*$//' | head -n1
}
limpiar_portapapeles() {
  [ -n "${ORQ_CLIP_FILE:-}" ] && return 0
  powershell.exe -NoProfile -Command "Set-Clipboard -Value ' '" >/dev/null 2>&1 || true
}
escribir() { # $1 = cadena completa, $2 = nombre de la variable (por defecto DEV_DB_URL)
  mkdir -p "$(dirname "$DEST")"
  ( umask 077; printf '%s=%s\n' "${2:-DEV_DB_URL}" "$1" > "$DEST" )
  chmod 600 "$DEST"
}
probar() {
  if [ "${ORQ_NO_CHECK:-0}" = "1" ]; then echo "Archivo guardado (sin probar la conexión)."; return 0; fi
  node "$SC" --perfil "$PERFIL" --repo "$REPO" --check
}

case "$modo" in
  token)
    v="$(leer_portapapeles)"
    printf '%s' "$v" | grep -Eq '^sbp_[A-Za-z0-9]{30,}$' || { echo "El portapapeles no tiene un token personal de Supabase (debe empezar con sbp_). Genera uno en la pagina de tokens de tu cuenta y copialo." >&2; exit 3; }
    escribir "$v" SUPABASE_ACCESS_TOKEN
    dias="${2:-}"
    if printf '%s' "$dias" | grep -Eq '^[0-9]{1,4}$'; then printf '# expira: %s\n' "$(date -d "+${dias} days" +%F)" >> "$DEST"; chmod 600 "$DEST"; echo "Vencimiento anotado: $(date -d "+${dias} days" +%F) (el orquestador avisa 21 dias antes)."; fi
    limpiar_portapapeles
    probar
    ;;
  plantilla)
    v="$(leer_portapapeles)"
    case "$v" in postgres://*|postgresql://*) ;; *) echo "El portapapeles no tiene una cadena postgresql://. Copia la de Supabase (Connect > Session pooler)." >&2; exit 3;; esac
    case "$v" in *"[YOUR-PASSWORD]"*) ;; *) echo "La cadena no trae [YOUR-PASSWORD]: si ya tiene la contraseña puesta, usa el modo 'completa'." >&2; exit 3;; esac
    mkdir -p "$(dirname "$DEST")"; ( umask 077; printf '%s' "$v" > "$TMP" ); chmod 600 "$TMP"
    limpiar_portapapeles
    echo "Plantilla guardada y portapapeles limpio. Ahora copia la contraseña de la base de dev y corre el modo 'password'."
    ;;
  password)
    [ -f "$TMP" ] || { echo "Falta el paso 1 (modo 'plantilla')." >&2; exit 3; }
    p="$(leer_portapapeles)"
    [ -n "$p" ] || { echo "El portapapeles está vacío." >&2; exit 3; }
    plantilla="$(cat "$TMP")"
    cadena="$(PLANTILLA="$plantilla" PW="$p" python3 -c 'import os,urllib.parse as u; print(os.environ["PLANTILLA"].replace("[YOUR-PASSWORD]", u.quote(os.environ["PW"], safe="")), end="")')"
    escribir "$cadena"; rm -f "$TMP"; limpiar_portapapeles
    probar
    ;;
  completa)
    v="$(leer_portapapeles)"
    case "$v" in postgres://*|postgresql://*) ;; *) echo "El portapapeles no tiene una cadena postgresql://." >&2; exit 3;; esac
    case "$v" in *"[YOUR-PASSWORD]"*) echo "La cadena aún trae [YOUR-PASSWORD]: usa los pasos 'plantilla' y 'password'." >&2; exit 3;; esac
    escribir "$v"; limpiar_portapapeles
    probar
    ;;
  *)
    echo "Uso: configurar-credencial-dev.sh token | plantilla | password | completa" >&2; exit 4;;
esac
