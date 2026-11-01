#!/usr/bin/env bash
# Comprueba que las 6 skills de antislop esten instaladas (regla R de /orquestar,
# 27-oct-2026): antislop (core), antislop-ui, antislop-copywriting, antislop-human,
# antislop-layoutmobile y antislop-code.
#
# Uso: verificar-antislop.sh [-h]
#
# Solo LEE: nunca descarga ni instala nada (un SKILL.md es texto que un agente va a
# obedecer, asi que lo instala el usuario con `cd ~ && npx antislop-ai`).
# Donde busca cada skill, en este orden:
#   1. ${CLAUDE_CONFIG_DIR:-~/.claude}/skills/<nombre>/SKILL.md
#   2. ~/.agents/skills/<nombre>/SKILL.md
#   3. el plugin de Claude Code (clave antislop@anti-slop de
#      ~/.claude/plugins/installed_plugins.json -> installPath/skills/<nombre>/SKILL.md)
# Salida: [OK] o [FALTA] por skill; ANTISLOP_RUTA <nombre> <ruta> por cada skill
# encontrada; ANTISLOP_VERSION <v> (del archivo VERSION del core, si existe) y la
# ultima linea RESULTADO: ANTISLOP_OK o RESULTADO: ANTISLOP_FALTA <a,b,c>.
# Codigo de salida: 0 si estan las 6, 1 si falta alguna.
set -u

CLAUDE_HOME="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
SKILLS=(antislop antislop-ui antislop-copywriting antislop-human antislop-layoutmobile antislop-code)

case "${1:-}" in
  -h|--help) sed -n '2,20p' "${BASH_SOURCE[0]}"; exit 0 ;;
  "") ;;
  *) echo "[FALTA] opcion desconocida: $1" >&2; exit 2 ;;
esac

# Raiz de skills del plugin de Claude Code, si esta instalado como plugin.
plugin_skills_dir() {
  local json="$CLAUDE_HOME/plugins/installed_plugins.json"
  [ -f "$json" ] && command -v python3 >/dev/null 2>&1 || return 0
  python3 -I - "$json" <<'PY' 2>/dev/null
import json, sys
try:
    data = json.load(open(sys.argv[1]))
    entry = data.get("plugins", {}).get("antislop@anti-slop", [None])[0]
    path = (entry or {}).get("installPath")
    if path:
        print(path + "/skills")
except Exception:
    pass
PY
}

PLUGIN_SKILLS="$(plugin_skills_dir)"
ROOTS=("$CLAUDE_HOME/skills" "$HOME/.agents/skills")
[ -n "$PLUGIN_SKILLS" ] && ROOTS+=("$PLUGIN_SKILLS")

find_skill() { # $1 = nombre; imprime la ruta del SKILL.md (no vacio) o nada
  local root
  for root in "${ROOTS[@]}"; do
    [ -s "$root/$1/SKILL.md" ] && { printf '%s\n' "$root/$1/SKILL.md"; return 0; }
  done
  return 1
}

MISSING=()
CORE_DIR=""
for name in "${SKILLS[@]}"; do
  found="$(find_skill "$name")"
  if [ -n "$found" ]; then
    echo "[OK] $name: $found"
    echo "ANTISLOP_RUTA $name $found"
    [ "$name" = "antislop" ] && CORE_DIR="$(dirname "$found")"
  else
    echo "[FALTA] $name: no esta en ${ROOTS[*]}"
    MISSING+=("$name")
  fi
done

if [ -n "$CORE_DIR" ] && [ -s "$CORE_DIR/VERSION" ]; then
  echo "ANTISLOP_VERSION $(tr -d '[:space:]' < "$CORE_DIR/VERSION")"
fi

# antislop-human trae un comprobador de contraste que el core menciona: solo se avisa.
human="$(find_skill antislop-human)"
if [ -n "$human" ] && [ ! -f "$(dirname "$human")/contrast-check.py" ]; then
  echo "[AVISO] antislop-human no trae contrast-check.py junto a su SKILL.md: reinstala con npx antislop-ai (opcion Overwrite) para recuperarlo"
fi

if [ "${#MISSING[@]}" -eq 0 ]; then
  echo "RESULTADO: ANTISLOP_OK"
  exit 0
fi
(IFS=,; echo "RESULTADO: ANTISLOP_FALTA ${MISSING[*]}")
exit 1
