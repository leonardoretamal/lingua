#!/usr/bin/env bash
# Comprueba, y si faltan instala, las herramientas de la compuerta de cierre de
# /orquestar en el repo donde se orquesta:
#   - skills  clean-user-facing-text y remove-ai-marks
#   - agente security-auditor (el unico obligatorio desde el 27-oct-2026), agente
#     i18n-checker (desde el 4-nov-2026; corre en la misma ronda solo si el repo usa
#     i18n y la unidad toca i18n, pero siempre se deja instalado) y, solo si el
#     usuario los pidio en la invocacion, reviewer y tester
#   - servicio de remove-ai-marks (~/.local/share/watermarks-remover)
#
# Uso: ensure-closing-tools.sh [--check] [--project] [--no-service] [--reviewer] [--tester] [<checkout>]
#   --reviewer    comprueba (e instala) tambien el agente reviewer; solo si el usuario lo pidio
#   --tester      comprueba (e instala) tambien el agente tester; solo si el usuario lo pidio
#   --check       solo informa, no copia ni clona nada
#   --project     instala en <checkout>/.claude en vez de ~/.claude (ensucia el repo
#                 con archivos sin trackear: nunca los agregues a un commit)
#   --no-service  no intenta clonar el servicio de remove-ai-marks
#   <checkout>    ruta del repo a orquestar (por defecto, el directorio actual)
#
# Orden de busqueda de lo que YA existe (cuenta solo lo que el lider ve de verdad):
#   el checkout y sus carpetas padre (.claude/skills, .claude/agents), y el usuario
#   (~/.claude, o $CLAUDE_CONFIG_DIR).
# Orden de origen para INSTALAR lo que falta:
#   1. copia curada dentro de esta skill (assets/herramientas-de-cierre, y para
#      i18n-checker tambien assets/agents)
#   2. workspace buybolivia   (~/dev/buybolivia/.claude)
#   3. workspace bridgelatam  (~/dev/bridge-latam-workspace/.claude)
# Nunca pisa un archivo existente. Por defecto instala a nivel de usuario
# (~/.claude), que no toca el repo. Salida: lineas [OK] [INSTALADO] [AVISO] [FALTA],
# mas AGENTE_RUTA y SKILL_RUTA para el respaldo con `general-purpose`.
# Codigo de salida: 0 si todo quedo disponible, 1 si falta algo.
set -u

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUNDLE="$HERE/../assets/herramientas-de-cierre"
AGENTS_ASSETS="$HERE/../assets/agents"
CLAUDE_HOME="${CLAUDE_CONFIG_DIR:-$HOME/.claude}"
WM_DIR="${WATERMARKS_DIR:-$HOME/.local/share/watermarks-remover}"
WM_REPO="${WATERMARKS_REPO:-https://github.com/guillaumemeyer/watermarks-remover.git}"
WM_URL="${WATERMARKS_SERVICE_URL:-http://127.0.0.1:8765}"
WORKSPACES=("$HOME/dev/buybolivia" "$HOME/dev/bridge-latam-workspace")
SKILLS=(clean-user-facing-text remove-ai-marks)
AGENTS=(security-auditor i18n-checker)

CHECK_ONLY=0
TO_PROJECT=0
WITH_SERVICE=1
CHECKOUT=""
for arg in "$@"; do
  case "$arg" in
    --check) CHECK_ONLY=1 ;;
    --project) TO_PROJECT=1 ;;
    --no-service) WITH_SERVICE=0 ;;
    --reviewer) AGENTS+=(reviewer) ;;
    --tester) AGENTS+=(tester) ;;
    -h|--help) sed -n '2,30p' "${BASH_SOURCE[0]}"; exit 0 ;;
    -*) echo "[FALTA] opcion desconocida: $arg" >&2; exit 2 ;;
    *) CHECKOUT="$arg" ;;
  esac
done
CHECKOUT="$(cd "${CHECKOUT:-.}" 2>/dev/null && pwd)" || { echo "[FALTA] el checkout no existe" >&2; exit 2; }

MISSING=0
INSTALLED=0

# Carpetas .claude visibles desde el checkout: el checkout, sus padres hasta $HOME
# (sin incluirlo) y el usuario.
claude_dirs() {
  local d="$CHECKOUT"
  while [ -n "$d" ] && [ "$d" != "/" ] && [ "$d" != "$HOME" ]; do
    [ -d "$d/.claude" ] && printf '%s\n' "$d/.claude"
    d="$(dirname "$d")"
  done
  [ -d "$CLAUDE_HOME" ] && printf '%s\n' "$CLAUDE_HOME"
}

find_skill() { # $1 = nombre; imprime la ruta del SKILL.md o nada
  local base
  while IFS= read -r base; do
    [ -f "$base/skills/$1/SKILL.md" ] && { printf '%s\n' "$base/skills/$1/SKILL.md"; return 0; }
  done < <(claude_dirs)
  return 1
}

find_agent() { # $1 = nombre; imprime la ruta del .md o nada
  local base f
  while IFS= read -r base; do
    [ -d "$base/agents" ] || continue
    f="$(find "$base/agents" -maxdepth 3 -type f -name "$1.md" 2>/dev/null | head -n 1)"
    [ -n "$f" ] && { printf '%s\n' "$f"; return 0; }
  done < <(claude_dirs)
  return 1
}

dest_base() { if [ "$TO_PROJECT" = 1 ]; then printf '%s\n' "$CHECKOUT/.claude"; else printf '%s\n' "$CLAUDE_HOME"; fi; }

# Origen para instalar: copia curada, luego los workspaces conocidos.
source_skill() { # $1 = nombre -> ruta de la carpeta de la skill
  local s
  [ -f "$BUNDLE/skills/$1/SKILL.md" ] && { printf '%s\n' "$BUNDLE/skills/$1"; return 0; }
  for s in "${WORKSPACES[@]}"; do
    [ -f "$s/.claude/skills/$1/SKILL.md" ] && { printf '%s\n' "$s/.claude/skills/$1"; return 0; }
  done
  return 1
}

source_agent() { # $1 = nombre -> ruta del .md
  local s f
  [ -f "$BUNDLE/agents/$1.md" ] && { printf '%s\n' "$BUNDLE/agents/$1.md"; return 0; }
  [ -f "$AGENTS_ASSETS/$1.md" ] && { printf '%s\n' "$AGENTS_ASSETS/$1.md"; return 0; }
  for s in "${WORKSPACES[@]}"; do
    [ -d "$s/.claude/agents" ] || continue
    f="$(find "$s/.claude/agents" -maxdepth 3 -type f -name "$1.md" 2>/dev/null | head -n 1)"
    [ -n "$f" ] && { printf '%s\n' "$f"; return 0; }
  done
  return 1
}

for name in "${SKILLS[@]}"; do
  found="$(find_skill "$name")"
  if [ -n "$found" ]; then
    echo "[OK] skill $name: $found"
    echo "SKILL_RUTA $name $found"
    continue
  fi
  if [ "$CHECK_ONLY" = 1 ]; then
    echo "[FALTA] skill $name (modo --check, no se instala)"; MISSING=1; continue
  fi
  src="$(source_skill "$name")"
  if [ -z "$src" ]; then
    echo "[FALTA] skill $name: no esta en el repo, en ~/.claude ni en ninguna fuente conocida"; MISSING=1; continue
  fi
  dest="$(dest_base)/skills/$name"
  if [ -e "$dest" ]; then
    echo "[FALTA] skill $name: $dest existe pero sin SKILL.md; no lo piso, revisalo a mano"; MISSING=1; continue
  fi
  mkdir -p "$(dirname "$dest")" && cp -r "$src" "$dest" && find "$dest" -name '__pycache__' -type d -prune -exec rm -rf {} + 2>/dev/null
  if [ -f "$dest/SKILL.md" ]; then
    echo "[INSTALADO] skill $name: $src -> $dest"
    echo "SKILL_RUTA $name $dest/SKILL.md"
    INSTALLED=1
  else
    echo "[FALTA] skill $name: la copia a $dest fallo"; MISSING=1
  fi
done

for name in "${AGENTS[@]}"; do
  found="$(find_agent "$name")"
  if [ -n "$found" ]; then
    echo "[OK] agente $name: $found"
    echo "AGENTE_RUTA $name $found"
    continue
  fi
  if [ "$CHECK_ONLY" = 1 ]; then
    echo "[FALTA] agente $name (modo --check, no se instala)"; MISSING=1; continue
  fi
  src="$(source_agent "$name")"
  if [ -z "$src" ]; then
    echo "[FALTA] agente $name: no esta en el repo, en ~/.claude ni en ninguna fuente conocida"; MISSING=1; continue
  fi
  dest="$(dest_base)/agents/$name.md"
  if [ -e "$dest" ]; then
    echo "[FALTA] agente $name: $dest ya existe; no lo piso"; MISSING=1; continue
  fi
  mkdir -p "$(dirname "$dest")" && cp "$src" "$dest"
  if [ -f "$dest" ]; then
    echo "[INSTALADO] agente $name: $src -> $dest"
    echo "AGENTE_RUTA $name $dest"
    INSTALLED=1
  else
    echo "[FALTA] agente $name: la copia a $dest fallo"; MISSING=1
  fi
done

# Servicio de remove-ai-marks: solo se clona, no se levanta (lo levanta quien lo usa).
if [ "$WITH_SERVICE" = 1 ]; then
  if [ ! -f "$WM_DIR/Makefile" ]; then
    if [ "$CHECK_ONLY" = 1 ]; then
      echo "[FALTA] servicio remove-ai-marks no esta en $WM_DIR (modo --check, no se clona)"; MISSING=1
    elif command -v git >/dev/null 2>&1; then
      mkdir -p "$(dirname "$WM_DIR")"
      if timeout 120 git clone --depth 1 "$WM_REPO" "$WM_DIR" >/dev/null 2>&1 && [ -f "$WM_DIR/Makefile" ]; then
        echo "[INSTALADO] servicio remove-ai-marks: $WM_REPO -> $WM_DIR"; INSTALLED=1
      else
        echo "[FALTA] servicio remove-ai-marks: no se pudo clonar $WM_REPO (red o permisos); sin el, la pasada de marcas no se puede hacer: declaralo, nunca limpies a mano"; MISSING=1
      fi
    else
      echo "[FALTA] servicio remove-ai-marks: falta git para clonarlo"; MISSING=1
    fi
  else
    echo "[OK] servicio remove-ai-marks: $WM_DIR"
  fi
  if [ -f "$WM_DIR/Makefile" ]; then
    if curl -sf --max-time 2 "$WM_URL/health" >/dev/null 2>&1; then
      echo "[OK] servicio remove-ai-marks responde en $WM_URL"
    else
      echo "[AVISO] servicio remove-ai-marks apagado. Levantalo sin Docker: cd $WM_DIR && nohup make serve > /tmp/watermarks-serve.log 2>&1 & disown ; luego curl -sf $WM_URL/health"
    fi
  fi
fi

command -v python3 >/dev/null 2>&1 || { echo "[FALTA] python3 (lo usan clean-user-facing-text e inspect_text.py)"; MISSING=1; }

if [ "$INSTALLED" = 1 ]; then
  echo "[AVISO] lo instalado recien puede no aparecer como subagent_type/skill hasta reiniciar la sesion de Claude Code: si el Agent rechaza el tipo, lanza un agente general-purpose con la orden de leer con Read el AGENTE_RUTA y aplicarlo (references/herramientas-de-cierre.md)"
fi
if [ "$MISSING" = 0 ]; then echo "RESUMEN: todo disponible"; exit 0; fi
echo "RESUMEN: falta algo, ver las lineas [FALTA]"; exit 1
