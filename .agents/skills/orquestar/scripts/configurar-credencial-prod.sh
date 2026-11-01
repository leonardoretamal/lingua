#!/usr/bin/env bash
# configurar-credencial-prod.sh: guarda el token personal de Supabase que usa el ejecutor de migraciones de PRODUCCION
# (aplicar-migracion-prod.mjs), sin que el secreto pase por el chat ni por la pantalla. Lee del PORTAPAPELES de Windows (WSL),
# valida el formato, escribe el archivo con permisos 600, limpia el portapapeles y prueba el acceso (solo lectura).
#
#   token      (el configurado hoy para BuyBolivia) UN solo token con los permisos que necesita el script: Project (lectura) y
#              Database (SQL con escritura); todo lo demas en "No access". Sirve para leer y para aplicar migraciones.
#                 ! ~/.claude/skills/orquestar/scripts/configurar-credencial-prod.sh token 90
#   lectura / escritura   (opcional, mas estricto: dos tokens distintos; exige los campos credFileLectura y credVarLectura en el perfil)
#                 ! ~/.claude/skills/orquestar/scripts/configurar-credencial-prod.sh lectura 90
#                 ! ~/.claude/skills/orquestar/scripts/configurar-credencial-prod.sh escritura 1     (solo para la ventana autorizada)
#                 ! ~/.claude/skills/orquestar/scripts/configurar-credencial-prod.sh borrar-escritura
#   Paso previo: https://supabase.com/dashboard/account/tokens > "Generate new token" > nombre "orquestar-prod" > permisos
#   (Project y Database; lo demas "No access") > copia el token (empieza con sbp_; se muestra una sola vez). La cuenta del
#   token debe ver el proyecto de produccion del perfil.
#
# El ejecutor solo usa el prodRef del perfil y rechaza cualquier otro proyecto, pero el token en si puede alcanzar los demas
# de tu cuenta (incluido dev): puedes revocarlo cuando quieras en la misma pagina. Debe ser DISTINTO del token de dev.
# Nunca imprime el token. Variables solo para pruebas: ORQ_CLIP_FILE, ORQ_DIR, ORQ_NO_CHECK=1.
set -euo pipefail
PERFIL="${ORQ_PERFIL:-buybolivia}"
printf '%s' "$PERFIL" | grep -Eq '^[a-z0-9_-]+$' || { echo "ORQ_PERFIL invalido." >&2; exit 4; }
DIR="${ORQ_DIR:-$HOME/.config/orquestar}"
SC="$HOME/.claude/skills/orquestar/scripts/aplicar-migracion-prod.mjs"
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
# ¿El token $1 ya esta guardado en el archivo $2? Compara por stdin: el secreto nunca va en argumentos de proceso.
ya_guardado() {
  [ -f "$2" ] || return 1
  cut -d= -f2- "$2" 2>/dev/null | grep -Fxq -f <(printf '%s\n' "$1")
}

case "$modo" in
  token|lectura|escritura)
    case "$modo" in
      token)     DEST="$DIR/${PERFIL}-prod.env";           VAR="SUPABASE_PROD_ACCESS_TOKEN";       OTRO="";;
      lectura)   DEST="$DIR/${PERFIL}-prod-lectura.env";   VAR="SUPABASE_PROD_RO_ACCESS_TOKEN";    OTRO="$DIR/${PERFIL}-prod-escritura.env";;
      escritura) DEST="$DIR/${PERFIL}-prod-escritura.env"; VAR="SUPABASE_PROD_WRITE_ACCESS_TOKEN"; OTRO="$DIR/${PERFIL}-prod-lectura.env";;
    esac
    v="$(leer_portapapeles)"
    printf '%s' "$v" | grep -Eq '^sbp_[A-Za-z0-9]{30,}$' || { echo "El portapapeles no tiene un token personal de Supabase (debe empezar con sbp_). Genera uno en la pagina de tokens de tu cuenta y copialo." >&2; exit 3; }
    if ya_guardado "$v" "$DIR/${PERFIL}-dev.env"; then echo "Ese token es el MISMO que el de dev. Genera uno nuevo para produccion (asi se pueden revocar por separado)." >&2; exit 3; fi
    if [ -n "$OTRO" ] && ya_guardado "$v" "$OTRO"; then echo "Ese token ya esta guardado como el otro token de produccion. Genera uno distinto para $modo." >&2; exit 3; fi
    mkdir -p "$DIR"
    [ -L "$DEST" ] && { echo "$DEST es un enlace simbolico: no se escribe a traves de el. Borralo y repite." >&2; exit 3; }
    ( umask 077; printf '%s=%s\n' "$VAR" "$v" > "$DEST" )
    chmod 600 "$DEST"
    dias="${2:-}"
    if printf '%s' "$dias" | grep -Eq '^[0-9]{1,4}$'; then
      printf '# expira: %s\n' "$(date -d "+${dias} days" +%F)" >> "$DEST"; chmod 600 "$DEST"
      echo "Vencimiento anotado: $(date -d "+${dias} days" +%F) (el orquestador avisa 21 dias antes)."
    fi
    [ "$modo" = "escritura" ] && echo "Token de ESCRITURA guardado: usalo solo durante la ventana autorizada y revocalo en Supabase al terminar (y corre 'borrar-escritura')."
    limpiar_portapapeles
    if [ "${ORQ_NO_CHECK:-0}" = "1" ]; then echo "Archivo guardado (sin probar el acceso)."; exit 0; fi
    if [ "$modo" = "escritura" ]; then echo "Archivo guardado. La prueba de escritura real se hace al aplicar la primera migracion."; else node "$SC" --perfil "$PERFIL" --check; fi
    ;;
  borrar-escritura)
    f="$DIR/${PERFIL}-prod-escritura.env"
    if [ -f "$f" ]; then rm -f "$f"; echo "Archivo del token de escritura borrado. Revoca tambien el token en https://supabase.com/dashboard/account/tokens"; else echo "No habia archivo del token de escritura."; fi
    ;;
  *)
    echo "Uso: configurar-credencial-prod.sh token [dias] | lectura [dias] | escritura [dias] | borrar-escritura" >&2; exit 4;;
esac
