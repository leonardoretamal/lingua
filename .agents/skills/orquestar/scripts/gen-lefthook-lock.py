#!/usr/bin/env python3
# gen-lefthook-lock.py: genera <worktree>/lefthook-local.yml para que los comandos PESADOS de
# lefthook (typecheck, lint, test, build, tsc, vue-tsc) se SERIALICEN entre todos los worktrees de
# la maquina con flock. El gancho NO se salta: solo se ordena (uno de cada tipo a la vez).
# Es GENERICO: nada de un proyecto va escrito aqui. Solo biblioteca estandar de Python 3; sin red.
#
# Uso exacto:
#   gen-lefthook-lock.py <worktree> [--lock-dir /tmp/orq-hooks] [--quitar]
#
#   <worktree>       checkout o worktree con lefthook.yml (se lee, nunca se modifica).
#   --lock-dir DIR   carpeta de los candados (por defecto /tmp/orq-hooks). Si es relativa se
#                    resuelve al ejecutar el gancho, o sea desde la raiz del repo.
#   --quitar         borra <worktree>/lefthook-local.yml y la linea 'lefthook-local.yml' de
#                    <git-common-dir>/info/exclude. No toca lefthook.yml.
#
# Que hace:
#   - Parsea lefthook.yml con un parser tolerante (sin PyYAML): ganchos de primer nivel
#     (pre-commit, pre-push, ...), su bloque `commands:`, el `run:` de una linea o en bloque
#     plegado/literal (`>` / `|`). Ignora `scripts:`, plantillas y cualquier otra clave.
#   - Escribe un lefthook-local.yml que solo repite `commands.<nombre>.run` de los comandos cuyo
#     NOMBRE contiene typecheck, lint, test, build, tsc o vue-tsc, envueltos como
#       mkdir -p <dir> && flock <dir>/<nombre>.lock <comando original>
#     (asi el candado se crea si falta y el directorio de trabajo no cambia). Si el comando lleva
#     operadores de shell (; & | < > ` o varias lineas) se agrega `sh -c '<comando>' sh` para que
#     el candado cubra TODO el comando. Los `{staged_files}` u otras plantillas de lefthook se
#     dejan intactos. Un comando que ya contiene flock no se vuelve a envolver.
#   - `parallel:` y el resto de claves no se tocan: el archivo local solo restatea los `run`.
#   - Agrega la linea 'lefthook-local.yml' a <git-common-dir>/info/exclude si no esta (asi el
#     archivo local no ensucia `git status`). Es idempotente.
#
# Salida (una linea, salvo --help):
#   LOCK_OK <n> comandos envueltos
#   SIN_LEFTHOOK                    no hay lefthook.yml (codigo 0, no escribe nada)
#   SIN_COMANDOS                    hay lefthook.yml pero ningun comando que serializar (codigo 0)
#   LOCK_QUITADO                    --quitar termino (codigo 0)
#   FALLA git: <detalle>            no pude ubicar <git-common-dir> (codigo 3)
#
# Codigos de salida: 0 todo bien (incluye SIN_LEFTHOOK y SIN_COMANDOS), 4 error de uso,
# 3 error de datos (git, lectura o escritura).
import argparse
import os
import re
import subprocess
import sys

PATRON_NOMBRE = re.compile(
    r"(?:^|[^a-z])(typecheck|lint|test|build|tsc|vue-tsc)(?:[^a-z]|$)", re.IGNORECASE
)
CABECERA = (
    "# lefthook-local.yml: GENERADO por gen-lefthook-lock.py; no editar a mano.\n"
    "# Serializa con flock los comandos typecheck/lint/test/build/tsc/vue-tsc entre worktrees:\n"
    "# el gancho no se salta, solo se ordena. Regenerar con gen-lefthook-lock.py <worktree>.\n"
    "# Quitar con gen-lefthook-lock.py <worktree> --quitar.\n"
)
LINEA_EXCLUDE = "lefthook-local.yml"


class Parser(argparse.ArgumentParser):
    def error(self, mensaje):
        self.print_usage(sys.stderr)
        print("error: %s" % mensaje, file=sys.stderr)
        sys.exit(4)


def shquote(texto):
    return "'" + texto.replace("'", "'\\''") + "'"


def valor_yaml(texto):
    """Escalar YAML seguro: plano cuando se puede, entre comillas dobles cuando no."""
    if texto == "":
        return "''"
    prohibido = re.search(r": |\s#|[ \t]$|^[ \t]|[\n\t]", texto)
    if not prohibido and texto[0] not in "-?:,[]{}#&*!|>'\"%@`":
        return texto
    escapado = (
        texto.replace("\\", "\\\\")
        .replace('"', '\\"')
        .replace("\n", "\\n")
        .replace("\t", "\\t")
    )
    return '"' + escapado + '"'


def leer_bloque(lineas, indice, sangria, indicador):
    """Lee un escalar de bloque (`>`/`|`) y devuelve (texto, siguiente_indice)."""
    j = indice + 1
    crudas = []
    while j < len(lineas):
        linea = lineas[j].rstrip("\r")
        if not linea.strip():
            crudas.append("")
            j += 1
            continue
        actual = len(linea) - len(linea.lstrip(" "))
        if actual <= sangria:
            break
        crudas.append(linea)
        j += 1
    while crudas and not crudas[-1].strip():
        crudas.pop()
    no_vacias = [linea for linea in crudas if linea.strip()]
    if not no_vacias:
        return "", j
    base = min(len(linea) - len(linea.lstrip(" ")) for linea in no_vacias)
    limpias = [linea[base:] if linea.strip() else "" for linea in crudas]
    if indicador == "|":
        return "\n".join(limpias), j
    # Plegado (`>`): las lineas de un parrafo se unen con espacio; una linea vacia separa parrafos.
    partes = []
    for linea in limpias:
        if not linea.strip():
            partes.append("\n")
        else:
            partes.append(linea.strip())
    texto = ""
    for parte in partes:
        if parte == "\n":
            texto += "\n"
        elif texto and not texto.endswith("\n"):
            texto += " " + parte
        else:
            texto += parte
    return texto, j


def limpiar_valor(bruto):
    valor = bruto.strip()
    if len(valor) >= 2 and valor[0] == valor[-1] and valor[0] in "'\"":
        if valor[0] == "'":
            return valor[1:-1].replace("''", "'")
        return valor[1:-1].replace('\\"', '"').replace("\\\\", "\\")
    return re.split(r"\s+#", valor, 1)[0].rstrip()


def parsear(texto):
    """Devuelve [(gancho, nombre, run)] en el orden del archivo, solo comandos con run."""
    lineas = texto.splitlines()
    resultado = []
    indice_run = {}
    gancho = None
    sangria_commands = None
    nombre = None
    sangria_nombre = None
    i = 0
    while i < len(lineas):
        linea = lineas[i].rstrip("\r")
        pelada = linea.strip()
        if not pelada or pelada.startswith("#"):
            i += 1
            continue
        sangria = len(linea) - len(linea.lstrip(" "))
        if sangria == 0:
            m = re.match(r"^([^:#]+):\s*(.*)$", pelada)
            gancho = m.group(1).strip() if m and not m.group(2) else None
            sangria_commands = None
            nombre = None
            i += 1
            continue
        if gancho is None:
            i += 1
            continue
        if sangria_commands is None:
            if re.match(r"^commands:\s*(#.*)?$", pelada):
                sangria_commands = sangria
            i += 1
            continue
        if nombre is None:
            m = re.match(r"^([A-Za-z0-9_.-]+):\s*(#.*)?$", pelada)
            if m and sangria > sangria_commands:
                nombre = m.group(1)
                sangria_nombre = sangria
            i += 1
            continue
        if sangria <= sangria_commands:
            nombre = None
            sangria_commands = None
            continue
        if sangria <= sangria_nombre:
            nombre = None
            continue
        m = re.match(r"^run:\s*(.*)$", pelada)
        if not m:
            i += 1
            continue
        bruto = m.group(1).strip()
        if bruto[:1] in (">", "|"):
            valor, i = leer_bloque(lineas, i, sangria, bruto[0])
        else:
            valor = limpiar_valor(bruto)
            i += 1
        clave = (gancho, nombre)
        if clave in indice_run:
            resultado[indice_run[clave]] = (gancho, nombre, valor)
        else:
            indice_run[clave] = len(resultado)
            resultado.append((gancho, nombre, valor))
    return resultado


def envolver(nombre, run, lock_dir):
    seguro = re.sub(r"[^A-Za-z0-9_.-]", "-", nombre) or "comando"
    candado = os.path.join(lock_dir, seguro + ".lock")
    prefijo = "mkdir -p %s && flock %s " % (shquote(lock_dir), shquote(candado))
    if re.search(r"[;&|<>`\n]", run):
        return prefijo + "sh -c " + shquote(run) + " sh"
    return prefijo + run


def git_common_dir(worktree):
    try:
        salida = subprocess.run(
            ["git", "-C", worktree, "rev-parse", "--git-common-dir"],
            capture_output=True,
            text=True,
            timeout=30,
        )
    except (OSError, subprocess.SubprocessError):
        return None
    if salida.returncode != 0:
        return None
    ruta = salida.stdout.strip()
    if not ruta:
        return None
    if not os.path.isabs(ruta):
        ruta = os.path.join(worktree, ruta)
    return os.path.realpath(ruta)


def archivo_exclude(worktree):
    comun = git_common_dir(worktree)
    if comun is None:
        return None
    return os.path.join(comun, "info", "exclude")


def agregar_exclusion(worktree):
    ruta = archivo_exclude(worktree)
    if ruta is None:
        return False
    try:
        os.makedirs(os.path.dirname(ruta), exist_ok=True)
        actual = ""
        if os.path.exists(ruta):
            with open(ruta, encoding="utf-8", errors="replace") as manejador:
                actual = manejador.read()
        lineas = actual.splitlines()
        if LINEA_EXCLUDE in (linea.strip() for linea in lineas):
            return True
        if actual and not actual.endswith("\n"):
            actual += "\n"
        with open(ruta, "w", encoding="utf-8") as manejador:
            manejador.write(actual + LINEA_EXCLUDE + "\n")
    except OSError:
        return False
    return True


def quitar_exclusion(worktree):
    ruta = archivo_exclude(worktree)
    if ruta is None or not os.path.exists(ruta):
        return True
    try:
        with open(ruta, encoding="utf-8", errors="replace") as manejador:
            lineas = manejador.read().splitlines()
        nuevas = [linea for linea in lineas if linea.strip() != LINEA_EXCLUDE]
        if len(nuevas) == len(lineas):
            return True
        texto = "\n".join(nuevas)
        if texto:
            texto += "\n"
        with open(ruta, "w", encoding="utf-8") as manejador:
            manejador.write(texto)
    except OSError:
        return False
    return True


def componer(envueltos):
    partes = [CABECERA]
    gancho_actual = None
    for gancho, nombre, run in envueltos:
        if gancho != gancho_actual:
            partes.append("%s:\n  commands:\n" % gancho)
            gancho_actual = gancho
        partes.append("    %s:\n      run: %s\n" % (nombre, valor_yaml(run)))
    return "".join(partes)


def main():
    parser = Parser(
        prog="gen-lefthook-lock.py",
        description="Genera lefthook-local.yml que serializa typecheck/lint/test/build/tsc/vue-tsc con flock.",
    )
    parser.add_argument("worktree", help="checkout o worktree con lefthook.yml")
    parser.add_argument("--lock-dir", default="/tmp/orq-hooks", help="carpeta de los candados (defecto /tmp/orq-hooks)")
    parser.add_argument("--quitar", action="store_true", help="borra lefthook-local.yml y su linea de info/exclude")
    args = parser.parse_args()

    worktree = os.path.abspath(args.worktree)
    if not os.path.isdir(worktree):
        print("error: no existe el directorio: %s" % args.worktree, file=sys.stderr)
        return 3
    if not args.lock_dir.strip():
        print("error: --lock-dir no puede estar vacio", file=sys.stderr)
        return 4

    destino = os.path.join(worktree, "lefthook-local.yml")

    if args.quitar:
        try:
            if os.path.exists(destino):
                os.remove(destino)
        except OSError as error:
            print("error: no pude borrar %s: %s" % (destino, error), file=sys.stderr)
            return 3
        if not quitar_exclusion(worktree):
            print("FALLA git: no pude actualizar info/exclude en %s" % worktree)
            return 3
        print("LOCK_QUITADO")
        return 0

    lefthook = os.path.join(worktree, "lefthook.yml")
    if not os.path.isfile(lefthook):
        print("SIN_LEFTHOOK")
        return 0
    try:
        with open(lefthook, encoding="utf-8", errors="replace") as manejador:
            texto = manejador.read()
    except OSError as error:
        print("error: no pude leer %s: %s" % (lefthook, error), file=sys.stderr)
        return 3

    envueltos = []
    for gancho, nombre, run in parsear(texto):
        if not PATRON_NOMBRE.search(nombre):
            continue
        if not run.strip() or "flock" in run:
            continue
        envueltos.append((gancho, nombre, envolver(nombre, run, args.lock_dir)))

    if not envueltos:
        print("SIN_COMANDOS")
        return 0

    if not agregar_exclusion(worktree):
        print("FALLA git: no pude ubicar o actualizar <git-common-dir>/info/exclude en %s" % worktree)
        return 3

    contenido = componer(envueltos)
    try:
        previo = ""
        if os.path.exists(destino):
            with open(destino, encoding="utf-8", errors="replace") as manejador:
                previo = manejador.read()
        if previo != contenido:
            with open(destino, "w", encoding="utf-8") as manejador:
                manejador.write(contenido)
    except OSError as error:
        print("error: no pude escribir %s: %s" % (destino, error), file=sys.stderr)
        return 3

    print("LOCK_OK %d comandos envueltos" % len(envueltos))
    return 0


if __name__ == "__main__":
    sys.exit(main())
