#!/usr/bin/env bash
# compuerta-mecanica.sh: comprobaciones MECANICAS de la compuerta de cierre, antes de abrir el PR.
# Es GENERICO: nada de un proyecto va escrito aqui. Solo LECTURA sobre el repo (git diff, ls-files, log, rev-parse,
# merge-base; nunca checkout, restore, stash, reset, commit ni push). Sin red, salvo `gh pr list` y `gh pr diff` de solo
# lectura cuando se pasa --repo (y no --sin-gh). No sustituye la revision humana ni la de los agentes de cierre.
#
# Uso:
#   compuerta-mecanica.sh --checkout <ruta> --base <rama-base> [--lista <archivo-git-add>]
#       [--textos <carpeta con pr-body.md, pr-title.txt, commit-message.txt, ...>]
#       [--builds "<dir1 dir2>"] [--voseo-regex <regex>]
#       [--permitir-invisibles <regex-de-rutas>] [--repo <owner/repo>] [--sin-gh]
#   compuerta-mecanica.sh --selftest        (ejecuta test-compuerta-mecanica.sh, junto a este archivo)
#
# Base de comparacion: origin/<base> si existe, si no la rama local <base> (repo sin remoto). Se compara contra el
# merge-base de esa referencia y HEAD, asi lo que ya avanzo la base no cuenta como cambio de la rama (eso se avisa en
# nuevos_commits_en_base). Los cambios son: git diff contra ese punto (lo ya commiteado, mas lo staged y lo no staged
# de archivos con seguimiento) mas git ls-files --others --exclude-standard (nuevos sin seguimiento).
# Si --lista o --textos estan dentro del checkout, esas rutas no cuentan como cambios.
#
# Comprobaciones (cada una imprime PASA / AVISO / FALLA <nombre>: <detalle>; OMITE si no se pidio):
#    1 lista       el conjunto de --lista debe ser IGUAL al de cambios (FALLA con faltantes y sobrantes).
#    2 invisibles  U+00A0 U+FEFF U+200B U+200C U+200D U+2060 en lineas agregadas y archivos nuevos (FALLA, archivo:linea).
#                  --permitir-invisibles: regex de rutas que se ignoran. Tambien se miran los archivos de --textos.
#    3 rayas       raya larga U+2014 en lineas agregadas (AVISO, cuenta y hasta 5 ejemplos; tambien en --textos).
#    4 voseo       palabra completa, sin importar mayusculas: vos tenes tenes(acento) podes podes(acento) queres
#                  queres(acento) aca aca(acento) avisame decime hacelo pasame mira(acento) fijate che -> FALLA;
#                  ambiguas mira, dale y sabes (esta ultima es tuteo valido sin acento) -> AVISO. --voseo-regex
#                  REEMPLAZA la lista (todo lo que calce es FALLA). Se mira lo agregado y tambien --textos.
#    5 variables   nombres leidos del entorno en lineas agregadas (process.env.X, process.env["X"], import.meta.env.X,
#                  os.environ["X"], os.environ.get("X"), os.getenv("X"), Deno.env.get("X")): AVISO con los nombres
#                  unicos. Con --textos, FALLA si alguno aparece en un texto del PR (se ignoran NODE_ENV, MODE, DEV,
#                  PROD, SSR, BASE_URL, CI, HOME, PATH, PWD, USER, TZ).
#    6 builds      cada directorio de --builds (relativo al checkout) NO debe existir (FALLA si existe).
#    7 marcas_ia   en --textos y en los mensajes de commit de <base>..HEAD: Co-Authored-By, Generated with, Claude,
#                  el emoji de robot, noreply@anthropic (FALLA, con donde aparece).
#    8 marcadores  en --textos: PR_NUM PR_BACK PR_FRONT PR_BACKEND PR_FRONTEND, <!--, TODO, XXX, {{ (AVISO; FALLA si
#                  hay <!-- en pr-body.md, porque la plantilla exige quitar los comentarios de guia).
#   9 conflictos  marcadores `<<<<<<< ` y `>>>>>>> ` en archivos cambiados, o entradas sin fusionar (FALLA).
#   10 choques     solo con --repo y sin --sin-gh: PR abiertos (sin dependabot ni la propia rama) que tocan archivos del
#                  checkout (AVISO; si gh falla tambien es AVISO). Revisa como maximo los 40 PR mas recientes.
#   11 nuevos_commits_en_base  commits en la base que HEAD aun no tiene (AVISO con el conteo).
#   12 fuga_visitante  lineas agregadas de codigo (statusMessage, detail, HTTPException) y de textos de interfaz
#                  (json/yaml bajo i18n, locales, lang, translations o messages) que nombran una variable de entorno
#                  (NOMBRE_EN_MAYUSCULAS_CON_GUION_BAJO), `process.env`, `.env`, `config/` o un `.yaml` -> FALLA;
#                  interpolacion `${`, "not configured/set", restart, localhost:puerto -> AVISO. Los archivos de
#                  pruebas, docs y scripts se ignoran. --permitir-fuga: regex de LINEAS que se ignoran (un codigo
#                  de error interno, por ejemplo). Regla: al visitante nunca se le muestra infraestructura.
#
# Otras lineas: FALLA git (un comando de lectura fallo), FALLA interno (error del propio script: nunca sale OK),
# AVISO merge_base (sin ancestro comun), AVISO textos (carpeta vacia, mas de 50 archivos o ilegibles), AVISO sin_leer
# (mas de 3000 archivos nuevos). Un valor vacio en cualquier opcion (salvo --builds) es error de uso, para que una
# variable sin definir no salte una comprobacion en silencio. Se ignoran GIT_DIR, GIT_WORK_TREE y similares heredados.
# Las consultas a gh tienen un presupuesto total de 180 s.
#
# Salida: lineas de comprobacion, `FALLAS=<n> AVISOS=<n>` y al final `RESULTADO: <estado>`.
# Codigos: 0 COMPUERTA_OK (aunque haya AVISOS), 2 COMPUERTA_FALLA (al menos una FALLA), 4 USO (error de uso).
# Requiere git y python3 (solo biblioteca estandar, se ejecuta con python3 -I). No modifica nada.

set -u

if [ "${1:-}" = "--selftest" ]; then
  exec bash "$(dirname "$0")/test-compuerta-mecanica.sh"
fi

if ! command -v python3 >/dev/null 2>&1; then
  echo "error: falta python3"
  echo "RESULTADO: USO"
  exit 4
fi
if ! command -v git >/dev/null 2>&1; then
  echo "error: falta git"
  echo "RESULTADO: USO"
  exit 4
fi

exec python3 -I - "$@" <<'PYEOF'
import json
import os
import re
import subprocess
import sys
import time
import unicodedata

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="backslashreplace")
except Exception:
    pass

USAGE = (
    "uso: compuerta-mecanica.sh --checkout <ruta> --base <rama-base> [--lista <archivo>] [--textos <carpeta>] "
    "[--builds \"<dir1 dir2>\"] [--voseo-regex <regex>] "
    "[--permitir-invisibles <regex>] [--permitir-fuga <regex>] [--repo <owner/repo>] [--sin-gh]"
)

CNT = {"FALLA": 0, "AVISO": 0}
MAX_NUEVOS = 3000  # archivos sin seguimiento que se leen como maximo
PRESUPUESTO_GH = 180  # segundos en total para las consultas a gh


CTRL = re.compile("[\x00-\x08\x0a-\x1f\x7f]")


def emit(estado, nombre, detalle):
    # una sola linea por comprobacion: un nombre de archivo con saltos de linea no debe partirla
    detalle = CTRL.sub("?", detalle)
    print("%s %s: %s" % (estado, nombre, detalle))
    if estado in CNT:
        CNT[estado] += 1


def uso(msg):
    print("error: " + msg)
    print(USAGE)
    print("RESULTADO: USO")
    sys.exit(4)


def snip(t, n=60):
    t = " ".join(t.split())
    return t if len(t) <= n else t[: n - 3] + "..."


def lista_corta(items, maxn=8):
    items = list(items)
    s = ", ".join(items[:maxn])
    if len(items) > maxn:
        s += " ... y %d mas" % (len(items) - maxn)
    return s


# ---------- argumentos ----------
VALUED = ["--checkout", "--base", "--lista", "--textos", "--builds",
          "--voseo-regex", "--permitir-invisibles", "--repo", "--permitir-fuga"]


def parse_args(argv):
    o = {k[2:].replace("-", "_"): None for k in VALUED}
    o["sin_gh"] = False
    i = 0
    while i < len(argv):
        a = argv[i]
        if a in ("-h", "--help"):
            uso("ayuda pedida")
        if a == "--sin-gh":
            o["sin_gh"] = True
            i += 1
            continue
        val = None
        if a.startswith("--") and "=" in a:
            a, val = a.split("=", 1)
        if a not in VALUED:
            uso("opcion desconocida: " + a)
        if val is None:
            if i + 1 >= len(argv):
                uso("falta el valor de " + a)
            val = argv[i + 1]
            i += 1
        if val == "" and a != "--builds":
            uso("%s no puede ir vacio (si viene de una variable, esta sin definir)" % a)
        o[a[2:].replace("-", "_")] = val
        i += 1
    if o["base"] and o["base"].startswith("-"):
        uso("--base no puede empezar con '-'")
    return o


# ---------- git (solo lectura) ----------
def git(top, args):
    env = dict(os.environ, GIT_OPTIONAL_LOCKS="0", GIT_TERMINAL_PROMPT="0", LC_ALL="C")
    # si se corre desde un gancho de git, estas variables apuntarian a OTRO repositorio
    for k in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_OBJECT_DIRECTORY", "GIT_COMMON_DIR",
              "GIT_ALTERNATE_OBJECT_DIRECTORIES", "GIT_NAMESPACE", "GIT_PREFIX", "GIT_QUARANTINE_PATH"):
        env.pop(k, None)
    cmd = ["git", "-C", top, "-c", "core.quotepath=false", "-c", "core.fsmonitor=false"] + args
    try:
        p = subprocess.run(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                           env=env, timeout=120)
    except Exception as e:
        return 1, b"", str(e).encode()
    return p.returncode, p.stdout, p.stderr


def dec(b):
    return b.decode("utf-8", errors="replace")


def dec_nombre(b):
    # los nombres de archivo pueden no ser UTF-8: surrogateescape permite volver a abrirlos
    return b.decode("utf-8", errors="surrogateescape")


def nombres_z(b):
    return [dec_nombre(x) for x in b.split(b"\0") if x]


def norm_ruta(p):
    p = p.strip().replace("\\", "/")
    while p.startswith("./"):
        p = p[2:]
    return p


def leer_texto(path, tope=5 * 1024 * 1024):
    """Texto de un archivo regular (no enlace), o None si es binario, enorme o ilegible."""
    try:
        if os.path.islink(path) or not os.path.isfile(path):
            return None
        if os.path.getsize(path) > tope:
            return None
        with open(path, "rb") as f:
            b = f.read()
    except OSError:
        return None
    if b"\0" in b[:8000]:
        return None
    return dec(b)


HUNK = re.compile(r"^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@")
ESC = {"a": 7, "b": 8, "t": 9, "n": 10, "v": 11, "f": 12, "r": 13, '"': 34, "\\": 92}


def unquote_c(s):
    """Quita las comillas de una ruta que git escribe estilo C (nombres con comillas, tabuladores, etc.)."""
    b = s[1:-1].encode("utf-8", errors="surrogateescape")
    out = bytearray()
    i = 0
    while i < len(b):
        c = b[i]
        if c == 92 and i + 1 < len(b):
            n = chr(b[i + 1])
            if n in ESC:
                out.append(ESC[n])
                i += 2
                continue
            m = re.match(rb"[0-7]{1,3}", b[i + 1:])
            if m:
                out.append(int(m.group(0), 8) & 255)
                i += 1 + len(m.group(0))
                continue
        out.append(c)
        i += 1
    return out.decode("utf-8", errors="surrogateescape")


def parse_diff(texto):
    """{ruta: [(linea, texto)]} con las lineas agregadas de un diff -U0."""
    res = {}
    ruta = None
    en_hunk = False
    cur = 0
    for ln in texto.split("\n"):
        if ln.startswith("diff --git "):
            en_hunk = False
            ruta = None
            continue
        if not en_hunk:
            if ln.startswith("+++ "):
                r = ln[4:].split("\t")[0]
                if len(r) >= 2 and r.startswith('"') and r.endswith('"'):
                    r = unquote_c(r)
                ruta = r[2:] if r.startswith("b/") else (None if r == "/dev/null" else r)
                continue
            m = HUNK.match(ln)
            if m:
                en_hunk = True
                cur = int(m.group(1))
            continue
        m = HUNK.match(ln)
        if m:
            cur = int(m.group(1))
            continue
        if ln.startswith("+"):
            if ruta is not None:
                res.setdefault(ruta, []).append((cur, ln[1:]))
            cur += 1
        elif ln.startswith(" "):
            cur += 1  # linea de contexto (solo aparece si la configuracion de git la agrega)
    return res


def bajo(top, p):
    """Ruta relativa a top si p esta dentro, si no None."""
    try:
        rel = os.path.relpath(os.path.realpath(p), os.path.realpath(top))
    except ValueError:
        return None
    if rel == ".." or rel.startswith(".." + os.sep):
        return None
    return rel.replace(os.sep, "/")


def main():
    o = parse_args(sys.argv[1:])
    if not o["checkout"]:
        uso("falta --checkout")
    if not o["base"]:
        uso("falta --base")
    if not os.path.isdir(o["checkout"]):
        uso("--checkout no es un directorio: " + o["checkout"])
    rc, out, err = git(o["checkout"], ["rev-parse", "--show-toplevel"])
    if rc != 0:
        uso("--checkout no es un repositorio git (%s): %s" % (snip(dec(err), 100), o["checkout"]))
    top = dec_nombre(out).rstrip("\n")
    if git(top, ["rev-parse", "--verify", "--quiet", "HEAD^{commit}"])[0] != 0:
        uso("el checkout no tiene commits")

    # referencia de la base
    ref = None
    cands = ["origin/" + o["base"], o["base"]]
    for c in cands:
        if git(top, ["rev-parse", "--verify", "--quiet", c + "^{commit}"])[0] == 0:
            ref = c
            break
    if ref is None:
        uso("no existe ni origin/%s ni %s en el checkout" % (o["base"], o["base"]))
    rc, out, _ = git(top, ["merge-base", ref, "HEAD"])
    sin_mb = not (rc == 0 and out.strip())
    punto = dec(out).strip() if not sin_mb else ref

    # opciones con validacion
    lista_set = None
    lista_rel = None
    if o["lista"]:
        if not os.path.isfile(o["lista"]):
            uso("--lista no existe: " + o["lista"])
        lista_rel = bajo(top, o["lista"])
        lista_set = set()
        for ln in (leer_texto(o["lista"]) or "").split("\n"):
            ln = ln.strip()
            if ln and not ln.startswith("#"):
                lista_set.add(norm_ruta(ln))
    textos = {}
    textos_rel = None
    textos_trunc = False
    textos_omitidos = []
    if o["textos"]:
        if not os.path.isdir(o["textos"]):
            uso("--textos no es un directorio: " + o["textos"])
        textos_rel = bajo(top, o["textos"])
        n = 0
        for raiz, dirs, files in os.walk(o["textos"]):
            dirs.sort()
            rel = os.path.relpath(raiz, o["textos"])
            if rel != "." and rel.count(os.sep) >= 1:
                dirs[:] = []  # como mucho dos niveles
            for fn in sorted(files):
                n += 1
                if n > 50:
                    textos_trunc = True
                    continue
                p = os.path.join(raiz, fn)
                t = leer_texto(p, 1024 * 1024)
                if t is not None:
                    textos[os.path.relpath(p, o["textos"]).replace(os.sep, "/")] = t
                else:
                    textos_omitidos.append(os.path.relpath(p, o["textos"]).replace(os.sep, "/"))
    try:
        permitir = re.compile(o["permitir_invisibles"]) if o["permitir_invisibles"] else None
        voseo_custom = re.compile(o["voseo_regex"], re.IGNORECASE) if o["voseo_regex"] else None
    except re.error as e:
        uso("regex invalida: %s" % e)
    if o["repo"] and not re.match(r"^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$", o["repo"]):
        uso("--repo debe ser owner/repo")
    builds = [norm_ruta(b) for b in re.split(r"[\s,]+", o["builds"] or "") if b.strip()]
    for b in builds:
        if b.startswith("/") or ".." in b.split("/"):
            uso("--builds solo admite rutas relativas dentro del checkout: " + b)

    # ---------- cambios ----------
    def excluida(p):
        if lista_rel and p == lista_rel:
            return True
        if textos_rel is not None and (textos_rel == "." or p == textos_rel or p.startswith(textos_rel + "/")):
            return True
        return False

    dflags = ["--no-renames", "--no-ext-diff", "--no-textconv", "--no-color", "--src-prefix=a/", "--dst-prefix=b/"]
    git_mal = []
    rc, out, err = git(top, ["diff", "--name-only", "-z"] + dflags + [punto])
    if rc != 0:
        git_mal.append("git diff --name-only: " + snip(dec(err), 100))
    tracked = set(nombres_z(out))
    rc, out, err = git(top, ["ls-files", "--others", "--exclude-standard", "-z"])
    if rc != 0:
        git_mal.append("git ls-files: " + snip(dec(err), 100))
    untracked = set(nombres_z(out))
    cambios = set(p for p in (tracked | untracked) if not excluida(p))
    rc, out, err = git(top, ["diff", "-U0", "--inter-hunk-context=0"] + dflags + [punto])
    if rc != 0:
        git_mal.append("git diff -U0: " + snip(dec(err), 100))
    added = {p: v for p, v in parse_diff(dec_nombre(out)).items() if not excluida(p)}
    sin_leer = []
    leidos = 0
    for p in sorted(untracked):
        if excluida(p):
            continue
        if leidos >= MAX_NUEVOS:
            sin_leer.append(p)
            continue
        t = leer_texto(os.path.join(top, p))
        if t is not None:
            leidos += 1
            added[p] = [(i + 1, l) for i, l in enumerate(t.split("\n"))]
    # lineas de los textos, con un prefijo que no puede chocar con una ruta del repo
    tlines = {"(textos)/" + k: [(i + 1, l) for i, l in enumerate(v.split("\n"))] for k, v in textos.items()}
    scan = dict(added)
    scan.update(tlines)

    print("== checkout: %s" % top)
    print("== base: %s (comparado contra el merge-base %s)" % (ref, punto[:10]))
    print("== archivos cambiados: %d (%d sin seguimiento)" % (len(cambios), len([p for p in untracked if not excluida(p)])))

    if git_mal:
        emit("FALLA", "git", "un comando de lectura de git fallo, los resultados no son fiables: %s" % "; ".join(git_mal))
    if sin_mb:
        emit("AVISO", "merge_base", "no hay ancestro comun entre %s y HEAD (historia sin relacion o clon superficial); "
             "se compara contra la punta de %s" % (ref, ref))
    if sin_leer:
        emit("AVISO", "sin_leer", "%d archivos nuevos sin seguimiento no se leyeron (tope %d): %s" % (
            len(sin_leer), MAX_NUEVOS, lista_corta(sin_leer, 4)))
    if o["textos"]:
        if not textos:
            emit("AVISO", "textos", "la carpeta --textos no tiene ningun archivo de texto legible: %s" % o["textos"])
        if textos_trunc:
            emit("AVISO", "textos", "--textos tiene mas de 50 archivos, solo se leyeron los primeros 50")
        if textos_omitidos:
            emit("AVISO", "textos", "no se leyeron (binarios, enlaces o mas de 1 MB): %s" % lista_corta(textos_omitidos, 5))

    # 1 lista
    if lista_set is None:
        print("OMITE lista: sin --lista")
    else:
        falt = sorted(cambios - lista_set)
        sobr = sorted(lista_set - cambios)
        if not falt and not sobr:
            emit("PASA", "lista", "la lista coincide con los %d archivos cambiados" % len(cambios))
        else:
            emit("FALLA", "lista", "faltantes en la lista (%d): %s; sobrantes en la lista (%d): %s" % (
                len(falt), lista_corta(falt) or "-", len(sobr), lista_corta(sobr) or "-"))

    # 2 invisibles
    inv_re = re.compile("[\u00a0\ufeff\u200b\u200c\u200d\u2060]")
    nombres = {"\u00a0": "U+00A0", "\ufeff": "U+FEFF", "\u200b": "U+200B", "\u200c": "U+200C",
               "\u200d": "U+200D", "\u2060": "U+2060"}
    hallados = []
    for p in sorted(scan):
        if permitir and permitir.search(p):
            continue
        for n, t in scan[p]:
            m = inv_re.search(t)
            if m:
                hallados.append("%s:%d (%s)" % (p, n, nombres[m.group(0)]))
    if hallados:
        emit("FALLA", "invisibles", "%d lineas con caracteres invisibles: %s" % (len(hallados), lista_corta(hallados, 10)))
    else:
        emit("PASA", "invisibles", "sin U+00A0, U+FEFF, U+200B, U+200C, U+200D ni U+2060 en lo agregado")

    # 3 rayas
    rayas = []
    for p in sorted(scan):
        for n, t in scan[p]:
            if "\u2014" in t:
                rayas.append("%s:%d: %s" % (p, n, snip(t)))
    if rayas:
        emit("AVISO", "rayas", "%d lineas con raya larga (los comentarios de codigo no son texto visible, decide el "
             "orquestador); ejemplos: %s" % (len(rayas), " | ".join(rayas[:5])))
    else:
        emit("PASA", "rayas", "sin raya larga en lo agregado")

    # 4 voseo
    if voseo_custom is not None:
        fuerte, debil = voseo_custom, None
    else:
        palabras = ["vos", "ten\u00e9s", "tenes", "pod\u00e9s", "podes", "quer\u00e9s", "queres", "sab\u00e9s", "ac\u00e1", "aca",
                    "avisame", "decime", "hacelo", "pasame", "mir\u00e1", "fijate", "che"]
        ambiguas = ["mira", "dale", "sabes"]
        fuerte = re.compile(r"(?<!\w)(?:%s)(?!\w)" % "|".join(palabras), re.IGNORECASE)
        debil = re.compile(r"(?<!\w)(?:%s)(?!\w)" % "|".join(ambiguas), re.IGNORECASE)
    vf, vd = [], []
    for p in sorted(scan):
        for n, t in scan[p]:
            t = unicodedata.normalize("NFC", t)  # una tilde descompuesta (e + U+0301) tambien cuenta
            m = fuerte.search(t)
            if m:
                vf.append("%s:%d (%s)" % (p, n, m.group(0)))
            elif debil is not None:
                m = debil.search(t)
                if m:
                    vd.append("%s:%d (%s)" % (p, n, m.group(0)))
    if vf:
        emit("FALLA", "voseo", "%d lineas con voseo: %s" % (len(vf), lista_corta(vf, 10)))
    if vd:
        emit("AVISO", "voseo", "%d lineas con palabras ambiguas (mira, dale, sabes), revisar si son voseo: %s" % (
            len(vd), lista_corta(vd, 10)))
    if not vf and not vd:
        emit("PASA", "voseo", "sin voseo en lo agregado")

    # 5 variables
    pats = [
        re.compile(r"process\.env\.([A-Za-z_][A-Za-z0-9_]*)"),
        re.compile(r"process\.env\[\s*[\"']([A-Za-z_][A-Za-z0-9_]*)[\"']\s*\]"),
        re.compile(r"import\.meta\.env\.([A-Za-z_][A-Za-z0-9_]*)"),
        re.compile(r"os\.environ\[\s*[\"']([^\"'\s]+)[\"']\s*\]"),
        re.compile(r"os\.environ\.get\(\s*[\"']([^\"'\s]+)[\"']"),
        re.compile(r"os\.getenv\(\s*[\"']([^\"'\s]+)[\"']"),
        re.compile(r"Deno\.env\.get\(\s*[\"']([^\"'\s]+)[\"']"),
    ]
    vars_ = {}
    for p in sorted(added):
        for n, t in added[p]:
            for pt in pats:
                for m in pt.finditer(t):
                    vars_.setdefault(m.group(1), "%s:%d" % (p, n))
    if vars_:
        emit("AVISO", "variables", "%d nombres de variables de entorno en lo agregado (el orquestador decide si son "
             "nuevos): %s" % (len(vars_), lista_corta(["%s (%s)" % (k, v) for k, v in sorted(vars_.items())], 12)))
    else:
        emit("PASA", "variables", "sin lecturas de variables de entorno en lo agregado")
    if textos and vars_:
        genericas = {"NODE_ENV", "MODE", "DEV", "PROD", "SSR", "BASE_URL", "CI", "HOME", "PATH", "PWD", "USER", "TZ"}
        enT = []
        for k in sorted(vars_):
            if k in genericas:
                continue
            rx = re.compile(r"(?<![A-Za-z0-9_])%s(?![A-Za-z0-9_])" % re.escape(k))
            for f, t in sorted(textos.items()):
                for i, l in enumerate(t.split("\n")):
                    if rx.search(l):
                        enT.append("%s en %s:%d" % (k, f, i + 1))
        if enT:
            emit("FALLA", "variables", "nombres de variables en los textos del PR (no deben ir): %s" % lista_corta(enT, 10))
        else:
            emit("PASA", "variables", "ningun nombre de variable aparece en los textos del PR")

    # 12 fuga_visitante: nada de infraestructura en lo que puede leer el visitante
    permitir_fuga = None
    if o["permitir_fuga"]:
        try:
            permitir_fuga = re.compile(o["permitir_fuga"])
        except re.error as e:
            uso("regex invalida: %s" % e)
    es_codigo = re.compile(r"\.(ts|tsx|js|jsx|mjs|cjs|vue|py)$")
    es_datos = re.compile(r"\.(json|ya?ml)$")
    es_idioma = re.compile(r"(^|/)(i18n|locales?|lang|translations?|messages)(/|\.|$)", re.IGNORECASE)
    es_prueba = re.compile(r"(^|/)(tests?|__tests__|e2e|specs?|docs?|scripts)/|\.(spec|test)\.[a-z]+$", re.IGNORECASE)
    t_env = re.compile(r"(?<![A-Za-z0-9_])[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+(?![A-Za-z0-9_])")
    t_duro = re.compile(r"process\.env|import\.meta\.env|(?<![A-Za-z0-9])\.env\b|(?<![A-Za-z0-9_.])config/|\.ya?ml\b")
    t_blando = re.compile(r"\$\{|\bnot (?:configured|set)\b|\bunset\b|\brestart\b|\blocalhost:\d+|127\.0\.0\.1", re.IGNORECASE)
    fuertes, blandos = [], []
    for p in sorted(added):
        if es_prueba.search(p):
            continue
        filas = added[p]
        if es_datos.search(p) and es_idioma.search(p):
            for n, t in filas:
                if permitir_fuga and permitir_fuga.search(t):
                    continue
                if t_env.search(t) or t_duro.search(t):
                    fuertes.append("%s:%d (texto de interfaz)" % (p, n))
                elif t_blando.search(t):
                    blandos.append("%s:%d (texto de interfaz)" % (p, n))
        elif es_codigo.search(p):
            for idx, (n, t) in enumerate(filas):
                if not re.search(r"statusMessage|status_message|\bdetail\s*[:=]|HTTPException", t):
                    continue
                # la cadena puede ir en la linea siguiente (statusMessage:\n  'texto')
                ventana = t
                if idx + 1 < len(filas) and filas[idx + 1][0] == n + 1:
                    ventana += " " + filas[idx + 1][1]
                if permitir_fuga and permitir_fuga.search(ventana):
                    continue
                if t_env.search(ventana) or t_duro.search(ventana):
                    fuertes.append("%s:%d (mensaje de error)" % (p, n))
                elif t_blando.search(ventana):
                    blandos.append("%s:%d (mensaje de error)" % (p, n))
    if fuertes:
        emit("FALLA", "fuga_visitante", "%d lineas agregadas que pueden mostrar al visitante un nombre de variable, "
             "ruta de configuracion o `process.env` (mensaje de error o texto de interfaz; el detalle va al log del "
             "servidor): %s" % (len(fuertes), lista_corta(fuertes, 10)))
    if blandos:
        emit("AVISO", "fuga_visitante", "%d lineas agregadas con interpolacion, 'not configured/set', restart o "
             "direccion local en un mensaje de error o texto de interfaz; revisar que no lleguen al visitante: %s" % (
                 len(blandos), lista_corta(blandos, 10)))
    if not fuertes and not blandos:
        emit("PASA", "fuga_visitante", "sin nombres de variable, rutas de configuracion ni direcciones en mensajes de "
             "error o textos de interfaz agregados")

    # 6 builds
    if not builds:
        print("OMITE builds: sin --builds")
    else:
        hay = [b for b in builds if os.path.lexists(os.path.join(o["checkout"], b))]
        if hay:
            emit("FALLA", "builds", "carpetas de build que deben borrarse: %s" % ", ".join(hay))
        else:
            emit("PASA", "builds", "no existe ninguna de: %s" % ", ".join(builds))

    # 7 marcas_ia
    marcas = [("Co-Authored-By", re.compile(r"co-authored-by", re.IGNORECASE)),
              ("Generated with", re.compile(r"generated with", re.IGNORECASE)),
              ("Claude", re.compile(r"claude", re.IGNORECASE)),
              ("emoji de robot", re.compile("\U0001f916")),
              ("noreply@anthropic", re.compile(r"noreply@anthropic", re.IGNORECASE))]
    dondeM = []
    for f, t in sorted(textos.items()):
        for i, l in enumerate(t.split("\n")):
            for nom, rx in marcas:
                if rx.search(l):
                    dondeM.append("%s en textos/%s:%d" % (nom, f, i + 1))
    rc, out, _ = git(top, ["log", ref + "..HEAD", "--format=%H%x1f%B%x1e"])
    ncommits = 0
    if rc == 0:
        for rec in dec(out).split("\x1e"):
            if not rec.strip():
                continue
            ncommits += 1
            h, _, cuerpo = rec.strip().partition("\x1f")
            for nom, rx in marcas:
                if rx.search(cuerpo):
                    dondeM.append("%s en el mensaje del commit %s" % (nom, h[:8]))
    if dondeM:
        emit("FALLA", "marcas_ia", "%d apariciones: %s" % (len(dondeM), lista_corta(dondeM, 10)))
    else:
        emit("PASA", "marcas_ia", "sin marcas de IA en %d commits de la rama%s" % (
            ncommits, " ni en %d textos" % len(textos) if o["textos"] else ""))

    # 8 marcadores
    if not o["textos"]:
        print("OMITE marcadores: sin --textos")
    else:
        mk = re.compile(r"PR_(?:NUM|BACKEND|FRONTEND|BACK|FRONT)(?![A-Za-z0-9_])|<!--|\bTODO\b|\bXXX\b|\{\{")
        avisos, fallas = [], []
        for f, t in sorted(textos.items()):
            for i, l in enumerate(t.split("\n")):
                for m in mk.finditer(l):
                    s = "%s en %s:%d" % (m.group(0), f, i + 1)
                    if m.group(0) == "<!--" and os.path.basename(f).lower() == "pr-body.md":
                        fallas.append(s)
                    else:
                        avisos.append(s)
        if fallas:
            emit("FALLA", "marcadores", "comentarios de guia (<!--) en pr-body.md, la plantilla exige quitarlos: %s" %
                 lista_corta(fallas, 8))
        if avisos:
            emit("AVISO", "marcadores", "marcadores sin sustituir (el lider los sustituye al abrir el PR): %s" %
                 lista_corta(avisos, 10))
        if not fallas and not avisos:
            emit("PASA", "marcadores", "sin marcadores sin sustituir en %d textos" % len(textos))

    # 9 conflictos
    cf = []
    cre = re.compile(r"^(?:<{7}|>{7})(?: |$)")
    for p in sorted(cambios):
        t = leer_texto(os.path.join(top, p))
        if t is None:
            continue
        for i, l in enumerate(t.split("\n")):
            if cre.match(l):
                cf.append("%s:%d" % (p, i + 1))
    _, out, _ = git(top, ["ls-files", "-u", "-z"])
    sinf = sorted(set(x.split("\t", 1)[1] for x in nombres_z(out) if "\t" in x))
    if cf or sinf:
        emit("FALLA", "conflictos", "marcadores de conflicto en: %s%s" % (
            lista_corta(cf, 10) or "-", "; entradas sin fusionar: " + lista_corta(sinf) if sinf else ""))
    else:
        emit("PASA", "conflictos", "sin marcadores de conflicto en %d archivos cambiados" % len(cambios))

    # 10 choques
    if not o["repo"] or o["sin_gh"]:
        print("OMITE choques: %s" % ("sin --repo" if not o["repo"] else "--sin-gh"))
    else:
        choques(top, o["repo"], cambios)

    # 11 nuevos commits en la base
    rc, out, _ = git(top, ["log", "--oneline", "HEAD.." + ref])
    nuevos = [l for l in dec(out).split("\n") if l.strip()] if rc == 0 else []
    if nuevos:
        emit("AVISO", "nuevos_commits_en_base", "%s tiene %d commits que la rama aun no tiene (decidir si se actualiza "
             "la rama antes del PR)" % (ref, len(nuevos)))
    else:
        emit("PASA", "nuevos_commits_en_base", "la rama esta al dia con %s" % ref)

    print("FALLAS=%d AVISOS=%d" % (CNT["FALLA"], CNT["AVISO"]))
    if CNT["FALLA"]:
        print("RESULTADO: COMPUERTA_FALLA")
        sys.exit(2)
    print("RESULTADO: COMPUERTA_OK")
    sys.exit(0)


def run_gh(args, limite):
    env = dict(os.environ, GH_PROMPT_DISABLED="1", NO_COLOR="1")
    tmo = max(5, min(90, int(limite - time.time())))
    try:
        p = subprocess.run(["gh"] + args, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                           env=env, timeout=tmo)
    except FileNotFoundError:
        return None, "gh no esta instalado"
    except subprocess.TimeoutExpired:
        return None, "gh tardo mas de %d s" % tmo
    except Exception as e:
        return None, str(e)[:120]
    if p.returncode != 0:
        return None, snip(dec(p.stderr), 120) or ("gh salio con codigo %d" % p.returncode)
    return dec(p.stdout), None


# Archivos que dos PR pueden compartir sin que haya choque de CODIGO (se resuelven conservando ambos lados).
TEXTUAL = re.compile(r"^(?:CHANGELOG\.md|.*\.md|docs/.*|(?:.*/)?\.env\.example|.*\.lock|"
                     r"infrastructure/docker/.*compose.*\.ya?ml|apps/web/i18n/locales/.*\.json)$")


def choques(top, repo, cambios):
    limite = time.time() + PRESUPUESTO_GH
    txt, err = run_gh(["pr", "list", "--repo", repo, "--state", "open", "--json",
                       "number,title,headRefName,author", "--limit", "200"], limite)
    if txt is None:
        emit("AVISO", "choques", "no se pudo consultar gh (%s); revisar a mano los PR abiertos" % err)
        return
    try:
        prs = json.loads(txt)
        if not isinstance(prs, list):
            raise ValueError("no es una lista")
        prs = [x for x in prs if isinstance(x, dict)]
    except ValueError:
        emit("AVISO", "choques", "gh devolvio una respuesta que no es JSON; revisar a mano los PR abiertos")
        return
    _, out, _ = git(top, ["rev-parse", "--abbrev-ref", "HEAD"])
    rama = dec(out).strip()
    cand = []
    for pr in prs:
        login = ((pr.get("author") or {}).get("login") or "").lower()
        if "dependabot" in login or (rama and pr.get("headRefName") == rama):
            continue
        cand.append(pr)
    cand.sort(key=lambda x: -(x.get("number") if isinstance(x.get("number"), int) else 0))
    extra = len(cand) > 40
    cand = cand[:40]
    choca, fallos, textuales = [], [], []
    sin_tiempo = []
    for pr in cand:
        num = pr.get("number")
        if time.time() >= limite:
            sin_tiempo.append("#%s" % num)
            continue
        txt, err = run_gh(["pr", "diff", str(num), "--repo", repo, "--name-only"], limite)
        if txt is None:
            fallos.append("#%s (%s)" % (num, err))
            continue
        comunes = sorted(set(norm_ruta(l) for l in txt.split("\n") if l.strip()) & cambios)
        codigo = [c for c in comunes if not TEXTUAL.match(c)]
        if codigo:
            choca.append("#%s %s: %s" % (num, snip(pr.get("title") or "", 50), lista_corta(codigo, 6)))
        elif comunes:
            textuales.append("#%s %s" % (num, lista_corta(comunes, 4)))
    if choca:
        emit("AVISO", "choques", "CHOQUE_CODIGO con %d PR abiertos (el PR de esta unidad lo abre el orquestador): %s" % (
            len(choca), " | ".join(choca)))
    if textuales:
        emit("PASA", "choques", "%d PR comparten solo archivos textuales (docs, compose, .env.example, "
             "locales o lockfiles; no cuentan como choque de codigo): %s" % (len(textuales), " | ".join(textuales)))
    if fallos:
        emit("AVISO", "choques", "no se pudo leer el diff de: %s" % lista_corta(fallos, 5))
    if extra:
        emit("AVISO", "choques", "solo se revisaron los 40 PR abiertos mas recientes")
    if sin_tiempo:
        emit("AVISO", "choques", "se agoto el presupuesto de %d s para gh, sin revisar: %s" % (
            PRESUPUESTO_GH, lista_corta(sin_tiempo, 8)))
    if not choca and not textuales and not fallos and not sin_tiempo:
        emit("PASA", "choques", "ninguno de %d PR abiertos comparte archivos con este checkout" % len(cand))


def seguro():
    try:
        main()
    except SystemExit:
        raise
    except BaseException as e:  # un fallo interno nunca debe verse como COMPUERTA_OK
        emit("FALLA", "interno", "%s: %s" % (type(e).__name__, snip(str(e), 150)))
        print("FALLAS=%d AVISOS=%d" % (CNT["FALLA"], CNT["AVISO"]))
        print("RESULTADO: COMPUERTA_FALLA")
        sys.exit(2)


seguro()
PYEOF
