#!/usr/bin/env python3
# armar-prompt-lider.py: arma el prompt COMPLETO de un lider de ticket a partir de la plantilla
# ~/.claude/skills/orquestar/templates/lider-un-turno.md (todo lo que sigue a la linea '=== PROMPT ===').
# Es GENERICO: nada de un proyecto va escrito aqui. Solo biblioteca estandar de Python 3; se invoca con
# `python3 -I`. Solo lectura sobre los repos (usa `git` para leer la rama y, si se pide, `gh` de solo lectura).
#
# Uso exacto:
#   python3 -I armar-prompt-lider.py --nombre <ticket-repo-n> --repo <owner/repo> --checkout <ruta> \
#       --rama <rama> --base <rama-base> --issues <n1,n2,...> --perfil <archivo-perfil.md> \
#       --reglas <archivo> --respuestas <archivo> --doc-indice <ruta> --navegador "<texto>" \
#       --prefijo-secretos "<texto o ninguno>" --puertos "<texto>" --otros "<texto o ninguno>" \
#       --salida <archivo> [--plantilla <ruta>] [--expediente-dir <carpeta>] [--sin-gh] \
#       [--tramo "<texto o ninguno>"] [--cola "<texto o ninguno>"]
#
#   Flags opcionales de plantilla condicional: --sin-interfaz, --sin-grupo, --sin-ayudantes,
#   --sin-go-pr-auto, --sin-navegador-propio (la verificacion en el navegador la hace un probador aparte).
#   Quitan los tramos marcados <!-- SI:flag --> / <!-- NO:flag --> que no aplican a la unidad; sin flags,
#   la plantilla se usa completa. El flag `tramo` se apaga solo cuando --tramo es 'ninguno' (por defecto);
#   igual el flag `cola` con --cola (unidad = cola de tarjetas, cada una con su rama y su PR; el texto lista issue, rama, orden y dependencias).
#
# Que hace:
#   - Expediente literal y sin filtrar de cada issue (en el orden de --issues, separados por una linea de 60 '#'):
#     titulo, estado, autor, fecha, labels, asignados, CUERPO completo, TODOS los comentarios con autor y fecha,
#     y la linea de tiempo (eventos distintos de labeled y commented, con referencias cruzadas: numero y titulo
#     del issue o PR de origen).
#   - Fuente de los datos: si --expediente-dir tiene issue-N.json (formato de
#     `gh issue view N --json title,body,author,labels,assignees,state,comments,createdAt`) y timeline-N.json
#     (salida de `gh api repos/<owner>/<repo>/issues/N/timeline --paginate`), los usa. Lo que falte lo pide a gh
#     (solo lectura) salvo que se pase --sin-gh, y lo guarda en esa carpeta si se indico. Un issue inexistente
#     es un error claro (codigo 3).
#   - Campos de la plantilla: nombre_lider, repo, ruta_checkout, rama, rama_base, n_issue ('#4, #30 y #35'; con
#     uno solo '#4'), issue_verbatim, reglas_descubiertas, perfil, respuestas_previas, herramienta_navegador,
#     doc_indice, prefijo_secretos, puertos_y_servicios, otros_lideres. Los campos GRANDES (issue_verbatim,
#     reglas_descubiertas, perfil, respuestas_previas) reciben su bloque completo SOLO en la linea que contiene
#     unicamente el campo; en las menciones dentro de prosa se reemplazan por una referencia corta a la seccion.
#     {{doc_indice}} tambien se reemplaza dentro de los archivos de reglas, perfil y respuestas.
#     '#{{n_issue}}' se escribe como '{{n_issue}}' para no producir '##'.
#   - Valida: ningun {{campo}} puede quedar sin sustituir (ni haber campos desconocidos en la plantilla);
#     --checkout debe existir y ser un repo git; la rama actual del checkout debe coincidir con --rama (si no
#     coincide es solo un AVISO: el worktree puede no existir todavia); --perfil, --reglas y --respuestas deben existir.
#   - Escribe --salida (permisos 600) e imprime: lineas del prompt, tamano en KB, numero de issues, ruta, el texto
#     corto de envoltura para pegar en el Agent (tras la linea 'ENVOLTURA:') y la linea final `RESULTADO: <estado>`.
#
# Codigos de salida: 0 prompt listo, 3 error de datos o de entorno (archivo, checkout, issue, campo sin sustituir),
# 4 error de uso. Estados: PROMPT_LISTO, ERROR_DATOS, ERROR_USO.
import argparse
import json
import os
import re
import subprocess
import sys

PLANTILLA_DEFECTO = os.path.expanduser("~/.claude/skills/orquestar/templates/lider-un-turno.md")
MARCA = "=== PROMPT ==="
SEP = "#" * 60

GRANDES = {
    "issue_verbatim": "el expediente de la seccion 3 de este documento",
    "reglas_descubiertas": "las reglas descubiertas de la seccion 2 de este documento",
    "perfil": "el perfil del proyecto de la seccion 2 de este documento",
    "respuestas_previas": "las decisiones previas de la seccion 2 de este documento",
}
CHICOS = [
    "nombre_lider", "repo", "ruta_checkout", "rama", "rama_base", "n_issue", "herramienta_navegador",
    "doc_indice", "prefijo_secretos", "puertos_y_servicios", "otros_lideres", "tramo", "cola",
]
CAMPOS = set(GRANDES) | set(CHICOS)
RE_CAMPO = re.compile(r"\{\{\s*([A-Za-z0-9_]+)\s*\}\}")
RE_HASH_N = re.compile(r"#(\{\{\s*n_issue\s*\}\})")
RE_GH_VIEW = re.compile(r"gh issue view \{\{\s*n_issue\s*\}\}")
RE_DOC = re.compile(r"\{\{\s*doc_indice\s*\}\}")
# Bloques `<!-- SOLO-ORQUESTADOR --> ... <!-- /SOLO-ORQUESTADOR -->` de los archivos de perfil, reglas y
# respuestas: son para el orquestador (merge, produccion, credenciales, cache, personas) y NO viajan en el
# prompt del lider. Cada bloque va en lineas propias; el script los quita y avisa de los bytes ahorrados.
RE_SOLO_ORQ = re.compile(r"^[ \t]*<!--\s*SOLO-ORQUESTADOR\s*-->[ \t]*\n.*?^[ \t]*<!--\s*/SOLO-ORQUESTADOR\s*-->[ \t]*\n?",
                         re.MULTILINE | re.DOTALL)
CAMPOS_GH = "title,body,author,labels,assignees,state,comments,createdAt"


class Fallo(Exception):
    def __init__(self, codigo, estado, mensaje):
        Exception.__init__(self, mensaje)
        self.codigo = codigo
        self.estado = estado
        self.mensaje = mensaje


def ascii_seguro(texto):
    return str(texto).encode("ascii", "replace").decode("ascii")


def ruta_imprimible(ruta):
    """La ruta exacta (sin '?' por Unicode), en una sola linea y entre comillas si lleva espacios."""
    r = str(ruta).replace("\n", " ").replace("\r", " ")
    return '"' + r + '"' if re.search(r"\s", r) else r


def aviso(msg):
    print("AVISO: " + ascii_seguro(msg))


def ok(msg):
    print("OK: " + ascii_seguro(msg))


def fin(codigo, estado, detalle=None):
    if detalle:
        print(ascii_seguro(detalle))
    print("RESULTADO: " + estado)
    sys.exit(codigo)


class Parser(argparse.ArgumentParser):
    def error(self, message):
        fin(4, "ERROR_USO", "ERROR: uso incorrecto (" + ascii_seguro(message) + "). Ver la cabecera del script.")


def leer_texto(ruta):
    try:
        with open(ruta, "r", encoding="utf-8", errors="replace") as f:
            return f.read().replace("\r\n", "\n")
    except OSError as e:
        raise Fallo(3, "ERROR_DATOS", "ERROR: no se pudo leer " + ruta + ": " + str(e))


# ---------- validacion de entradas ----------
def validar_archivo(ruta, etiqueta):
    if not os.path.isfile(ruta):
        raise Fallo(3, "ERROR_DATOS", "ERROR: no existe el archivo de " + etiqueta + ": " + ruta)


def git(checkout, *args):
    env = {k: v for k, v in os.environ.items() if not k.startswith("GIT_")}
    try:
        p = subprocess.run(["git", "-C", checkout] + list(args), capture_output=True, text=True, timeout=30, env=env,
                           stdin=subprocess.DEVNULL, errors="replace")
    except (OSError, subprocess.SubprocessError) as e:
        raise Fallo(3, "ERROR_DATOS", "ERROR: no se pudo ejecutar git: " + str(e))
    return p.returncode, p.stdout.strip()


def validar_checkout(checkout, rama):
    if not os.path.isdir(checkout):
        raise Fallo(3, "ERROR_DATOS", "ERROR: --checkout no existe o no es una carpeta: " + checkout)
    rc, _ = git(checkout, "rev-parse", "--git-dir")
    if rc != 0:
        raise Fallo(3, "ERROR_DATOS", "ERROR: --checkout no es un repo git: " + checkout)
    rc, raiz = git(checkout, "rev-parse", "--show-toplevel")
    if rc == 0 and raiz and os.path.realpath(raiz) != os.path.realpath(checkout):
        raise Fallo(3, "ERROR_DATOS", "ERROR: --checkout no es la raiz de un repo git (es una subcarpeta de " + raiz + "): " + checkout)
    rc, actual = git(checkout, "symbolic-ref", "--short", "-q", "HEAD")
    if rc != 0 or not actual:
        actual = "(HEAD desacoplado)"
    if actual == rama:
        ok("el checkout esta en la rama " + rama)
    else:
        aviso("la rama actual del checkout es '" + actual + "' y se esperaba '" + rama
              + "' (el worktree puede no existir todavia)")


def parsear_issues(texto):
    partes = [p.strip() for p in texto.split(",")]
    nums = []
    for p in partes:
        if not re.fullmatch(r"[0-9]+", p) or int(p) <= 0:
            raise Fallo(4, "ERROR_USO", "ERROR: --issues debe ser una lista de numeros positivos separados por coma: " + texto)
        n = int(p)
        if n in nums:
            raise Fallo(4, "ERROR_USO", "ERROR: issue repetido en --issues: " + str(n))
        nums.append(n)
    return nums


def formato_n_issue(nums):
    etiquetas = ["#" + str(n) for n in nums]
    if len(etiquetas) == 1:
        return etiquetas[0]
    return ", ".join(etiquetas[:-1]) + " y " + etiquetas[-1]


# ---------- expedientes ----------
def decodificar_json_secuencia(texto):
    """Devuelve la lista de valores JSON concatenados (gh api --paginate imprime varios arreglos seguidos)."""
    dec = json.JSONDecoder()
    i, n, vals = 0, len(texto), []
    while i < n:
        while i < n and texto[i] in " \t\r\n":
            i += 1
        if i >= n:
            break
        v, i = dec.raw_decode(texto, i)
        vals.append(v)
    return vals


def gh(args):
    try:
        p = subprocess.run(["gh"] + args, capture_output=True, text=True, timeout=180, stdin=subprocess.DEVNULL,
                           errors="replace")
    except FileNotFoundError:
        raise Fallo(3, "ERROR_DATOS", "ERROR: gh no esta instalado; use --expediente-dir con los JSON o instale gh")
    except subprocess.SubprocessError as e:
        raise Fallo(3, "ERROR_DATOS", "ERROR: gh no respondio: " + str(e))
    return p.returncode, p.stdout, p.stderr.strip()


def guardar_cache(dirpath, nombre, contenido):
    try:
        os.makedirs(dirpath, mode=0o700, exist_ok=True)
        ruta = os.path.join(dirpath, nombre)
        fd = os.open(ruta, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(contenido)
    except OSError as e:
        aviso("no se pudo guardar " + nombre + " en la carpeta de expedientes: " + str(e))


def cargar_issue(repo, n, edir, sin_gh):
    ruta = os.path.join(edir, "issue-%d.json" % n) if edir else None
    guardar = False
    if ruta and os.path.isfile(ruta):
        texto = leer_texto(ruta)
        origen = "archivo"
    else:
        if sin_gh:
            raise Fallo(3, "ERROR_DATOS", "ERROR: no hay datos del issue %d (falta issue-%d.json y se pidio --sin-gh)" % (n, n))
        rc, out, err = gh(["issue", "view", str(n), "-R", repo, "--json", CAMPOS_GH])
        if rc != 0:
            raise Fallo(3, "ERROR_DATOS", "ERROR: el issue %d no se pudo leer en %s (no existe o sin acceso): %s" % (n, repo, err[:200]))
        texto = out
        origen = "gh"
        guardar = bool(edir)
    try:
        vals = decodificar_json_secuencia(texto)
    except ValueError as e:
        raise Fallo(3, "ERROR_DATOS", "ERROR: JSON invalido para el issue %d: %s" % (n, e))
    if len(vals) != 1 or not isinstance(vals[0], dict) or "title" not in vals[0]:
        raise Fallo(3, "ERROR_DATOS", "ERROR: el JSON del issue %d no tiene el formato de `gh issue view --json` (falta title)" % n)
    if guardar:
        guardar_cache(edir, "issue-%d.json" % n, texto)
    return vals[0], origen


def cargar_timeline(repo, n, edir, sin_gh):
    ruta = os.path.join(edir, "timeline-%d.json" % n) if edir else None
    guardar = False
    if ruta and os.path.isfile(ruta):
        texto = leer_texto(ruta)
        origen = "archivo"
    else:
        if sin_gh:
            aviso("falta timeline-%d.json y se pidio --sin-gh: el expediente del issue %d queda SIN linea de tiempo" % (n, n))
            return None, "ausente"
        rc, out, err = gh(["api", "repos/%s/issues/%d/timeline" % (repo, n), "--paginate"])
        if rc != 0:
            raise Fallo(3, "ERROR_DATOS", "ERROR: no se pudo leer la linea de tiempo del issue %d: %s" % (n, err[:200]))
        texto = out
        origen = "gh"
        guardar = bool(edir)
    try:
        vals = decodificar_json_secuencia(texto)
    except ValueError as e:
        raise Fallo(3, "ERROR_DATOS", "ERROR: JSON invalido en la linea de tiempo del issue %d: %s" % (n, e))
    if not vals:
        raise Fallo(3, "ERROR_DATOS", "ERROR: la linea de tiempo del issue %d esta vacia (se esperaba al menos un arreglo JSON, aunque sea [])" % n)
    eventos = []
    for v in vals:
        if isinstance(v, list):
            eventos.extend(x for x in v if isinstance(x, dict))
        elif isinstance(v, dict) and "message" in v and "event" not in v:
            raise Fallo(3, "ERROR_DATOS", "ERROR: la linea de tiempo del issue %d es un error de la API: %s" % (n, str(v.get("message"))[:200]))
        elif isinstance(v, dict):
            eventos.append(v)
    if guardar:
        guardar_cache(edir, "timeline-%d.json" % n, texto)
    return eventos, origen


def login(x):
    if isinstance(x, dict):
        return x.get("login") or x.get("name") or x.get("email") or "(desconocido)"
    if isinstance(x, str) and x:
        return x
    return "(desconocido)"


def lista_nombres(items, clave):
    out = []
    for it in items or []:
        out.append(str(it.get(clave, "")) if isinstance(it, dict) else str(it))
    return ", ".join(o for o in out if o) or "(ninguno)"


def texto_o_vacio(t):
    return (t or "").replace("\r\n", "\n").rstrip("\n")


def fmt_evento(ev):
    tipo = ev.get("event") or ("committed" if "sha" in ev else "(sin tipo)")
    if tipo in ("labeled", "commented"):
        return None
    fecha = ev.get("created_at") or ev.get("submitted_at") or (ev.get("author") or {}).get("date") or "(sin fecha)"
    actor = login(ev.get("actor") or ev.get("user") or ev.get("author")) if (ev.get("actor") or ev.get("user") or ev.get("author")) else ""
    cab = "- %s | %s" % (fecha, tipo)
    if actor:
        cab += " | por " + actor
    det = []
    if tipo == "cross-referenced":
        src = ev.get("source") or {}
        iss = src.get("issue") or {}
        es_pr = "pull_request" in iss
        repo_o = (iss.get("repository") or {}).get("full_name") or ""
        if not repo_o and iss.get("repository_url"):
            repo_o = "/".join(str(iss["repository_url"]).rstrip("/").split("/")[-2:])
        estado = iss.get("state") or ""
        pr = iss.get("pull_request") or {}
        if es_pr and pr.get("merged_at"):
            estado = "merged"
        det.append("referenciado desde %s #%s \"%s\"%s" % (
            "PR" if es_pr else "issue", iss.get("number", "?"), iss.get("title", "(sin titulo)"),
            " (%s%s)" % (repo_o + ", " if repo_o else "", estado or "estado desconocido")))
        if iss.get("html_url"):
            det.append(str(iss["html_url"]))
    elif tipo in ("referenced", "closed", "merged", "head_ref_deleted", "head_ref_restored", "committed"):
        cid = ev.get("commit_id") or ev.get("sha")
        if cid:
            det.append("commit " + str(cid)[:12])
        if ev.get("commit_url"):
            det.append(str(ev["commit_url"]))
        if ev.get("state_reason"):
            det.append("motivo: " + str(ev["state_reason"]))
        if ev.get("message"):
            det.append("mensaje: " + texto_o_vacio(ev["message"]).split("\n")[0])
    elif tipo in ("assigned", "unassigned"):
        det.append("asignado: " + login(ev.get("assignee")))
    elif tipo == "unlabeled":
        det.append("label: " + str((ev.get("label") or {}).get("name", "")))
    elif tipo == "renamed":
        r = ev.get("rename") or {}
        det.append("de \"%s\" a \"%s\"" % (r.get("from", ""), r.get("to", "")))
    elif tipo in ("milestoned", "demilestoned"):
        det.append("hito: " + str((ev.get("milestone") or {}).get("title", "")))
    elif tipo in ("connected", "disconnected"):
        s = (ev.get("source") or {}).get("issue") or {}
        if s:
            det.append("PR/issue #%s \"%s\"" % (s.get("number", "?"), s.get("title", "")))
    else:
        if ev.get("state"):
            det.append("estado: " + str(ev["state"]))
        if ev.get("commit_id"):
            det.append("commit " + str(ev["commit_id"])[:12])
    linea = cab + (" | " + " ".join(det) if det else "")
    cuerpo = texto_o_vacio(ev.get("body")) if tipo not in ("commented",) else ""
    if cuerpo:
        linea += "\n    " + cuerpo.replace("\n", "\n    ")
    return linea


def construir_expediente(repo, n, datos, eventos, estado_tl):
    L = []
    L.append("EXPEDIENTE DEL ISSUE #%d (%s)" % (n, repo))
    L.append("Titulo: " + str(datos.get("title", "")))
    L.append("Estado: " + str(datos.get("state", "(desconocido)")))
    L.append("Autor: " + login(datos.get("author")))
    L.append("Fecha de creacion: " + str(datos.get("createdAt") or datos.get("created_at") or "(desconocida)"))
    L.append("Labels: " + lista_nombres(datos.get("labels"), "name"))
    L.append("Asignados: " + lista_nombres(datos.get("assignees"), "login"))
    L.append("")
    L.append("--- CUERPO ---")
    L.append(texto_o_vacio(datos.get("body")) or "(cuerpo vacio)")
    comentarios = datos.get("comments") or []
    if isinstance(comentarios, dict):  # por si llega en formato GraphQL
        comentarios = comentarios.get("nodes") or []
    L.append("")
    L.append("--- COMENTARIOS (%d) ---" % len(comentarios))
    if not comentarios:
        L.append("(sin comentarios)")
    for i, c in enumerate(comentarios, 1):
        extra = ""
        if c.get("authorAssociation"):
            extra += " | asociacion: " + str(c["authorAssociation"])
        if c.get("isMinimized"):
            extra += " | MINIMIZADO"
        L.append("[%d] autor: %s | fecha: %s%s" % (
            i, login(c.get("author") or c.get("user")), c.get("createdAt") or c.get("created_at") or "(sin fecha)", extra))
        L.append(texto_o_vacio(c.get("body")) or "(comentario vacio)")
        L.append("")
    if comentarios:
        L.pop()
    L.append("")
    if eventos is None:
        L.append("--- LINEA DE TIEMPO ---")
        L.append("(NO DISPONIBLE: no habia timeline-%d.json y se pidio --sin-gh; consultar con gh antes de implementar)" % n)
    else:
        lineas = [x for x in (fmt_evento(e) for e in eventos) if x]
        L.append("--- LINEA DE TIEMPO (%d eventos, sin labeled ni commented) ---" % len(lineas))
        L.extend(lineas if lineas else ["(sin otros eventos)"])
    return "\n".join(L)


# ---------- armado ----------
def leer_plantilla(ruta):
    validar_archivo(ruta, "la plantilla")
    texto = leer_texto(ruta)
    lineas = texto.split("\n")
    idx = None
    for i, ln in enumerate(lineas):
        if ln.strip() == MARCA:
            idx = i
            break
    if idx is None:
        raise Fallo(3, "ERROR_DATOS", "ERROR: la plantilla no tiene la linea '%s'" % MARCA)
    return lineas[idx + 1:]


RE_COND_APERTURA = re.compile(r"^<!--\s*(SI|NO):([a-z0-9-]+)\s*-->$")
RE_COND_CIERRE = re.compile(r"^<!--\s*/(SI|NO):([a-z0-9-]+)\s*-->$")


def podar_condicionales(lineas, apagados):
    """Quita los bloques condicionales que no aplican a la unidad.

    `apagados` trae los flags que el orquestador desactivo (por ejemplo `interfaz` si paso
    `--sin-interfaz`). Un bloque `<!-- SI:flag -->` se incluye si `flag` NO esta apagado; un
    bloque `<!-- NO:flag -->` se incluye si `flag` SI esta apagado. Sin flags, la plantilla se
    usa completa (compatibilidad con las invocaciones que no pasan ninguna).
    """
    salida = []
    pila = []
    for ln in lineas:
        s = ln.strip()
        m = RE_COND_APERTURA.fullmatch(s)
        if m:
            tipo, flag = m.group(1), m.group(2)
            apagado = flag in apagados
            pila.append((not apagado) if tipo == "SI" else apagado)
            continue
        mf = RE_COND_CIERRE.fullmatch(s)
        if mf:
            if not pila:
                raise Fallo(3, "ERROR_DATOS", "ERROR: cierre condicional sin apertura en la plantilla: " + s)
            pila.pop()
            continue
        if all(pila):
            salida.append(ln)
    if pila:
        raise Fallo(3, "ERROR_DATOS", "ERROR: queda un bloque condicional sin cerrar en la plantilla")
    return salida


def armar(lineas, valores, bloques):
    desconocidos = sorted({m.group(1) for ln in lineas for m in RE_CAMPO.finditer(ln) if m.group(1) not in CAMPOS})
    if desconocidos:
        raise Fallo(3, "ERROR_DATOS", "ERROR: la plantilla tiene campos desconocidos sin valor: " + ", ".join("{{%s}}" % d for d in desconocidos))

    en_comillas = re.compile(r"`\{\{\s*(" + "|".join(sorted(GRANDES)) + r")\s*\}\}`")
    salida = []
    for ln in lineas:
        s = ln.strip()
        m = RE_CAMPO.fullmatch(s)
        if m and m.group(1) in GRANDES:
            salida.extend(bloques[m.group(1)].split("\n"))
            continue
        if m and m.group(1) in CAMPOS:
            salida.append(valores[m.group(1)])
            continue
        ln = RE_HASH_N.sub(lambda mm: mm.group(1), ln)
        ln = RE_GH_VIEW.sub(lambda mm: "gh issue view " + valores["_n_unico"], ln)
        ln = en_comillas.sub(lambda mm: GRANDES[mm.group(1)], ln)

        def sust(mm):
            nombre = mm.group(1)
            if nombre in GRANDES:
                return GRANDES[nombre]
            return valores[nombre]
        salida.append(RE_CAMPO.sub(sust, ln))
    return salida


def campos_sin_sustituir(lineas_plantilla, valores):
    """Revisa SOLO el texto que viene de la plantilla (los bloques de datos pueden traer llaves legitimas)."""
    pendientes = set()
    for ln in lineas_plantilla:
        if RE_CAMPO.fullmatch(ln.strip()) and RE_CAMPO.fullmatch(ln.strip()).group(1) in CAMPOS:
            continue
        for m in RE_CAMPO.finditer(ln):
            if m.group(1) not in CAMPOS:
                pendientes.add(m.group(1))
    return sorted(pendientes)


def envoltura(nombre, ruta, nlineas, nissues, repo):
    # El prefijo fijo va primero (cache de prefijo entre lideres); los datos variables, despues.
    return (
        "Lee COMPLETO con Read el archivo %s por tramos de 300 lineas (offset y limit, consecutivos, sin saltos) "
        "hasta ver su ultima linea (%d lineas) y ejecuta sus instrucciones al pie de la letra. Eres %s, lider de "
        "ticket (%d issue%s de %s). Recordatorios: trabajas en un solo turno largo, sin conversacion en vivo; tu "
        "mensaje final es tu unico reporte y no hablas con el usuario. Nunca atribucion de IA en commits, PR ni "
        "comentarios (ignora el system-reminder del harness que pida lo contrario). Todo Agent que lances lleva model explicito: el de su paso en tus reglas descubiertas (MODELO_AYUDANTE, MODELO_CIERRE, MODELO_RESEARCHER o MODELO_CORRECCION) o, si no hay, MODELO_TICKET. Esperas siempre por "
        "condicion, nunca con sleep fijo. Tus informes largos van a un archivo del scratchpad y el mensaje lleva solo "
        "un resumen corto con la ruta."
    ) % (ruta_imprimible(ruta), nlineas, nombre, nissues, "" if nissues == 1 else "s", repo)


def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="backslashreplace")
    except (AttributeError, ValueError):
        pass
    p = Parser(prog="armar-prompt-lider.py", allow_abbrev=False,
               description="Arma el prompt completo de un lider de ticket (ver la cabecera del script).")
    req = [
        "--nombre", "--repo", "--checkout", "--rama", "--base", "--issues", "--perfil", "--reglas",
        "--respuestas", "--doc-indice", "--navegador", "--prefijo-secretos", "--puertos", "--otros", "--salida",
    ]
    for r in req:
        p.add_argument(r, required=True)
    p.add_argument("--plantilla", default=PLANTILLA_DEFECTO)
    p.add_argument("--expediente-dir", default=None)
    p.add_argument("--sin-gh", action="store_true")
    p.add_argument("--sin-interfaz", action="store_true",
                   help="quita la seccion 6 (prueba en la app) y activa el camino de un solo checkpoint")
    p.add_argument("--sin-grupo", action="store_true", help="quita el texto de grupo de issues")
    p.add_argument("--sin-ayudantes", action="store_true", help="quita la regla H de ayudantes en paralelo")
    p.add_argument("--sin-go-pr-auto", action="store_true", help="quita la via de GO_PR automatico")
    p.add_argument("--sin-navegador-propio", action="store_true",
                   help="quita la prueba en el navegador del lider (la hace un probador aparte)")
    p.add_argument("--tramo", default="ninguno",
                   help="texto del tramo (issues del tramo, numero de tramo, ruta del archivo de traspaso) o 'ninguno'")
    p.add_argument("--cola", default="ninguno",
                   help="texto de la cola de tarjetas (por tarjeta: issue, rama, orden, dependencia; corrida y unidades) o 'ninguno'")
    a = p.parse_args()

    vacios = [r for r in req if not str(getattr(a, r[2:].replace("-", "_"))).strip()]
    if vacios:
        fin(4, "ERROR_USO", "ERROR: argumentos vacios: " + ", ".join(vacios))
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", a.repo) or a.repo.startswith("-") \
            or any(c in (".", "..") for c in a.repo.split("/")):
        fin(4, "ERROR_USO", "ERROR: --repo debe tener la forma owner/repo: " + a.repo)
    if not re.fullmatch(r"[A-Za-z0-9_.-]+", a.nombre):
        fin(4, "ERROR_USO", "ERROR: --nombre solo admite letras, numeros, '.', '_' y '-' (sin espacios ni saltos de linea): " + a.nombre)
    try:
        nums = parsear_issues(a.issues)

        validar_archivo(a.perfil, "--perfil")
        validar_archivo(a.reglas, "--reglas")
        validar_archivo(a.respuestas, "--respuestas")
        ok("perfil, reglas y respuestas existen")
        for etiqueta, ruta in (("--perfil", a.perfil), ("--reglas", a.reglas), ("--respuestas", a.respuestas)):
            if os.path.getsize(ruta) == 0 or not leer_texto(ruta).strip():
                aviso("el archivo de %s esta vacio: su seccion del prompt quedara en blanco (%s)" % (etiqueta, ruta))
        checkout = os.path.abspath(os.path.expanduser(a.checkout))
        validar_checkout(checkout, a.rama)
        if not (os.path.exists(a.doc_indice) or os.path.exists(os.path.join(checkout, a.doc_indice))):
            aviso("el documento indice no existe en la ruta dada (puede estar en un worktree por crear): " + a.doc_indice)

        plantilla = leer_plantilla(a.plantilla)
        apagados = set()
        for etiqueta, flag in (
            ("sin_interfaz", "interfaz"),
            ("sin_grupo", "grupo"),
            ("sin_ayudantes", "ayudantes"),
            ("sin_go_pr_auto", "go-pr-auto"),
            ("sin_navegador_propio", "navegador-propio"),
        ):
            if getattr(a, etiqueta):
                apagados.add(flag)
        if a.tramo.strip().lower() == "ninguno":
            apagados.add("tramo")
        if a.cola.strip().lower() == "ninguno":
            apagados.add("cola")
        plantilla = podar_condicionales(plantilla, apagados)
        ok("plantilla leida y podada (%d lineas de prompt; condicionales apagados: %s)"
           % (len(plantilla), ", ".join(sorted(apagados)) or "ninguno"))

        edir = os.path.abspath(os.path.expanduser(a.expediente_dir)) if a.expediente_dir else None
        expedientes = []
        for n in nums:
            datos, o1 = cargar_issue(a.repo, n, edir, a.sin_gh)
            eventos, o2 = cargar_timeline(a.repo, n, edir, a.sin_gh)
            expedientes.append(construir_expediente(a.repo, n, datos, eventos, o2))
            ncom = len(datos.get("comments") or [])
            ok("expediente del issue #%d (%s) con %d comentarios y linea de tiempo %s" % (n, o1, ncom, o2))

        podados = [0]

        def con_doc(ruta):
            texto = leer_texto(ruta).rstrip("\n") + "\n"
            sin, n = RE_SOLO_ORQ.subn("", texto)
            if n:
                podados[0] += len(texto) - len(sin)
                ok("%s: %d bloque(s) SOLO-ORQUESTADOR fuera del prompt (%.1f KB menos)" % (os.path.basename(ruta), n, (len(texto) - len(sin)) / 1024.0))
            return RE_DOC.sub(lambda mm: a.doc_indice, sin.rstrip("\n"))

        bloques = {
            "issue_verbatim": ("\n\n" + SEP + "\n\n").join(expedientes),
            "reglas_descubiertas": con_doc(a.reglas),
            "perfil": con_doc(a.perfil),
            "respuestas_previas": con_doc(a.respuestas),
        }
        for nombre in ("reglas_descubiertas", "perfil", "respuestas_previas"):
            sobran = sorted({m.group(1) for m in RE_CAMPO.finditer(bloques[nombre]) if m.group(1) in CAMPOS})
            if sobran:
                aviso("el bloque %s contiene campos sin sustituir: %s" % (nombre, ", ".join("{{%s}}" % s for s in sobran)))

        valores = {
            "nombre_lider": a.nombre, "repo": a.repo, "ruta_checkout": checkout, "rama": a.rama, "rama_base": a.base,
            "n_issue": formato_n_issue(nums), "herramienta_navegador": a.navegador, "doc_indice": a.doc_indice,
            "prefijo_secretos": a.prefijo_secretos, "puertos_y_servicios": a.puertos, "otros_lideres": a.otros,
            "tramo": a.tramo, "cola": a.cola,
            "_n_unico": str(nums[0]) if len(nums) == 1 else "<n>",
        }
        pendientes = campos_sin_sustituir(plantilla, valores)
        if pendientes:
            raise Fallo(3, "ERROR_DATOS", "ERROR: quedan campos sin sustituir: " + ", ".join("{{%s}}" % x for x in pendientes))
        salida = armar(plantilla, valores, bloques)
        texto = "\n".join(salida).rstrip("\n") + "\n"
        # Comprobacion final solo sobre el texto de la plantilla ya sustituido, sin los bloques de datos.
        neutros = {k: "x" for k in valores}
        armado_sin_bloques = armar(plantilla, neutros, {k: "" for k in GRANDES})
        restos = sorted({m.group(1) for ln in armado_sin_bloques for m in RE_CAMPO.finditer(ln)})
        if restos:
            raise Fallo(3, "ERROR_DATOS", "ERROR: quedan campos sin sustituir: " + ", ".join("{{%s}}" % x for x in restos))
        ok("no queda ningun campo {{...}} sin sustituir")

        ruta_salida = os.path.abspath(os.path.expanduser(a.salida))
        if not os.path.isdir(os.path.dirname(ruta_salida)):
            raise Fallo(3, "ERROR_DATOS", "ERROR: la carpeta de --salida no existe: " + os.path.dirname(ruta_salida))
        real_salida = os.path.realpath(ruta_salida)
        entradas = [a.perfil, a.reglas, a.respuestas, a.plantilla]
        if edir:
            entradas += [os.path.join(edir, "%s-%d.json" % (t, n)) for n in nums for t in ("issue", "timeline")]
        for ent in entradas:
            if os.path.exists(ent) and os.path.realpath(ent) == real_salida:
                raise Fallo(3, "ERROR_DATOS", "ERROR: --salida coincide con un archivo de entrada y lo pisaria: " + ent)
        if real_salida == checkout or real_salida.startswith(checkout + os.sep):
            aviso("--salida esta dentro del checkout: ensuciara el arbol de trabajo del repo (mejor un directorio de scratchpad)")
        datos_salida = texto.encode("utf-8", "replace")
        try:
            fd = os.open(ruta_salida, os.O_WRONLY | os.O_CREAT | os.O_TRUNC | getattr(os, "O_NOFOLLOW", 0), 0o600)
            with os.fdopen(fd, "wb") as f:
                f.write(datos_salida)
            os.chmod(ruta_salida, 0o600)
        except OSError as e:
            raise Fallo(3, "ERROR_DATOS", "ERROR: no se pudo escribir --salida (enlace simbolico, permisos o disco): " + str(e))
    except Fallo as e:
        fin(e.codigo, e.estado, e.mensaje)
    except Exception as e:  # defensa final: un dato inesperado nunca debe terminar en un traceback sin RESULTADO
        fin(3, "ERROR_DATOS", "ERROR: dato inesperado (%s: %s); revise el JSON de los issues y los archivos de entrada" % (type(e).__name__, e))

    nlineas = texto.count("\n")
    kb = len(datos_salida) / 1024.0
    print("Lineas del prompt: %d" % nlineas)
    print("Tamano: %.1f KB" % kb)
    print("Tokens de entrada aprox (prompt completo): %d" % (len(texto) // 4))
    print("Issues: %d" % len(nums))
    print("Salida: " + ruta_imprimible(ruta_salida))
    print("ENVOLTURA:")
    print(envoltura(a.nombre, ruta_salida, nlineas, len(nums), a.repo))
    fin(0, "PROMPT_LISTO")


if __name__ == "__main__":
    main()
