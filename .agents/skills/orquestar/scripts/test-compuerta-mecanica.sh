#!/usr/bin/env bash
# test-compuerta-mecanica.sh: pruebas de compuerta-mecanica.sh con repos git temporales.
#
# Uso:  test-compuerta-mecanica.sh        (o: compuerta-mecanica.sh --selftest)
#
# Crea un directorio nuevo bajo $TMPDIR (o /tmp/claude-1000) con repos desechables, simula gh con un script falso en
# el PATH (sin red) y borra todo al terminar. Imprime una linea por comprobacion (OK / FALLA) y una linea final
# `RESULTADO: PRUEBAS_OK` (codigo 0) o `RESULTADO: PRUEBAS_FALLAN` (codigo 2).

set -u

AQUI="$(cd "$(dirname "$0")" && pwd)"
SCRIPT="$AQUI/compuerta-mecanica.sh"
BASE_TMP="${TMPDIR:-/tmp/claude-1000}"
mkdir -p "$BASE_TMP" || { echo "error: no se pudo crear $BASE_TMP"; echo "RESULTADO: USO"; exit 4; }
RAIZ="$(mktemp -d "$BASE_TMP/compuerta-test.XXXXXX")" || { echo "error: mktemp fallo"; echo "RESULTADO: USO"; exit 4; }
case "$RAIZ" in "$BASE_TMP"/compuerta-test.*) ;; *) echo "error: ruta temporal inesperada"; echo "RESULTADO: USO"; exit 4 ;; esac
trap 'rm -rf "$RAIZ"' EXIT

export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@example.com GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@example.com
export GIT_TERMINAL_PROMPT=0
# un gancho de git que lance esta prueba dejaria estas variables apuntando a otro repositorio
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_OBJECT_DIRECTORY GIT_COMMON_DIR GIT_ALTERNATE_OBJECT_DIRECTORIES GIT_NAMESPACE GIT_PREFIX

TOTAL=0
FALLOS=0
SALIDA=""
CODIGO=0
N=0

ok() { TOTAL=$((TOTAL + 1)); echo "OK $1"; }
mal() { TOTAL=$((TOTAL + 1)); FALLOS=$((FALLOS + 1)); echo "FALLA $1"; }

# nuevo <nombre>: repo con rama main (un commit) y rama de trabajo feat; deja el cwd dentro
nuevo() {
  N=$((N + 1))
  R="$RAIZ/repo$N"
  mkdir -p "$R" && cd "$R" || exit 4
  git init -q -b main . >/dev/null 2>&1
  mkdir -p src docs
  printf 'uno\ndos\n' > src/a.txt
  printf '# Notas\n' > docs/notas.md
  git add -A && git commit -q -m "chore: base"
  git switch -q -c feat
}
# commit_cambio: cambio normal ya commiteado en la rama
commit_cambio() {
  printf 'uno\ndos\ntres\n' > src/a.txt
  git add -A && git commit -q -m "feat: cambio"
}
# correr <args...>: guarda SALIDA y CODIGO
correr() {
  SALIDA="$(bash "$SCRIPT" "$@" 2>&1)"
  CODIGO=$?
}
tiene() { # <descripcion> <patron>
  if printf '%s\n' "$SALIDA" | grep -q -E -- "$2"; then ok "$1"; else mal "$1 (falta /$2/)"; printf '%s\n' "$SALIDA" | sed 's/^/    | /'; fi
}
no_tiene() {
  if printf '%s\n' "$SALIDA" | grep -q -E -- "$2"; then mal "$1 (sobra /$2/)"; printf '%s\n' "$SALIDA" | sed 's/^/    | /'; else ok "$1"; fi
}
codigo() { # <descripcion> <esperado>
  if [ "$CODIGO" -eq "$2" ]; then ok "$1 (codigo $2)"; else mal "$1 (codigo $CODIGO, esperado $2)"; printf '%s\n' "$SALIDA" | sed 's/^/    | /'; fi
}

# ---------- 0. uso ----------
correr
codigo "sin argumentos es error de uso" 4
tiene "sin argumentos imprime RESULTADO: USO" '^RESULTADO: USO$'
correr --checkout "$RAIZ" --base main
codigo "directorio que no es repo es error de uso" 4

# ---------- 1. todo limpio ----------
nuevo
commit_cambio
printf 'archivo nuevo\n' > src/nuevo.txt
printf 'src/a.txt\nsrc/nuevo.txt\n' > "$RAIZ/lista1.txt"
mkdir -p "$RAIZ/textos1"
printf '## Resumen\nCambio sencillo.\n' > "$RAIZ/textos1/pr-body.md"
printf 'feat: cambio sencillo (Issue #7)\n' > "$RAIZ/textos1/pr-title.txt"
printf 'Cierra el hallazgo.\n' >> docs/notas.md
git add docs/notas.md && git commit -q -m "docs: notas"
printf 'docs/notas.md\nsrc/a.txt\nsrc/nuevo.txt\n' > "$RAIZ/lista1.txt"
correr --checkout "$R" --base main --lista "$RAIZ/lista1.txt" --textos "$RAIZ/textos1" --builds "dist build"
codigo "todo limpio sale 0" 0
tiene "todo limpio: RESULTADO: COMPUERTA_OK" '^RESULTADO: COMPUERTA_OK$'
tiene "todo limpio: resumen sin fallas" '^FALLAS=0 AVISOS=0$'
tiene "lista igual pasa (con commits ya hechos y archivo nuevo)" '^PASA lista:'
tiene "sin remoto usa la base local" '== base: main '
ESTADO_ANTES="$(git status --porcelain; git rev-parse HEAD)"
correr --checkout "$R" --base main --lista "$RAIZ/lista1.txt" --textos "$RAIZ/textos1"
ESTADO_DESPUES="$(git status --porcelain; git rev-parse HEAD)"
if [ "$ESTADO_ANTES" = "$ESTADO_DESPUES" ]; then ok "no modifica el repo"; else mal "no modifica el repo"; fi

# ---------- 2. lista distinta ----------
printf 'src/a.txt\nsrc/otro.txt\n' > "$RAIZ/lista2.txt"
correr --checkout "$R" --base main --lista "$RAIZ/lista2.txt"
codigo "lista distinta sale 2" 2
tiene "lista distinta: FALLA lista" '^FALLA lista:'
tiene "lista distinta: reporta faltantes" 'faltantes en la lista \(2\): docs/notas.md, src/nuevo.txt'
tiene "lista distinta: reporta sobrantes" 'sobrantes en la lista \(1\): src/otro.txt'
tiene "lista distinta: RESULTADO: COMPUERTA_FALLA" '^RESULTADO: COMPUERTA_FALLA$'

# ---------- 3. invisibles ----------
nuevo
printf 'uno\ndos con\xc2\xa0nbsp\n' > src/a.txt
git add -A && git commit -q -m "feat: nbsp"
correr --checkout "$R" --base main
codigo "NBSP agregado sale 2" 2
tiene "NBSP: FALLA con archivo:linea y codigo" '^FALLA invisibles: .*src/a.txt:2 \(U\+00A0\)'
correr --checkout "$R" --base main --permitir-invisibles '^src/a\.txt$'
codigo "NBSP permitido por regex de rutas sale 0" 0
printf 'x\xe2\x80\x8by\n' > src/nuevo.txt
correr --checkout "$R" --base main --permitir-invisibles '^src/a\.txt$'
codigo "ZWSP en archivo nuevo sin seguimiento sale 2" 2
tiene "ZWSP en archivo nuevo: reporta src/nuevo.txt:1" 'src/nuevo.txt:1 \(U\+200B\)'
nuevo
printf '\xef\xbb\xbfa,b\n' > datos.csv
correr --checkout "$R" --base main
tiene "BOM en archivo nuevo es FALLA" 'datos.csv:1 \(U\+FEFF\)'
correr --checkout "$R" --base main --permitir-invisibles '\.csv$'
codigo "BOM intencional de CSV permitido sale 0" 0

# ---------- 4. rayas ----------
nuevo
printf 'uno\ndos\nuna \xe2\x80\x94 raya\n' > src/a.txt
git add -A && git commit -q -m "feat: raya"
correr --checkout "$R" --base main
codigo "raya larga es solo AVISO (sale 0)" 0
tiene "raya larga: AVISO con conteo" '^AVISO rayas: 1 lineas con raya larga'
tiene "raya larga: incluye ejemplo" 'src/a.txt:3'

# ---------- 5. voseo ----------
nuevo
printf 'uno\ndos\nOjo, ten\xc3\xa9s que revisar esto\n' > src/a.txt
git add -A && git commit -q -m "feat: voseo"
correr --checkout "$R" --base main
codigo "voseo sale 2" 2
tiene "voseo: FALLA con archivo:linea" '^FALLA voseo: .*src/a.txt:3 \(ten.{1,2}s\)'
nuevo
printf 'uno\ndos\nmira este ejemplo\nel resultado es DALE\n' > src/a.txt
git add -A && git commit -q -m "feat: ambiguas"
correr --checkout "$R" --base main
codigo "mira y dale son solo AVISO (sale 0)" 0
tiene "mira y dale: AVISO voseo" '^AVISO voseo: 2 lineas con palabras ambiguas'
printf 'uno\ndos\nT\xc3\xba sabes que funciona\nel nombre del elemento\n' > src/a.txt
git add -A && git commit -q -m "feat: tuteo"
correr --checkout "$R" --base main
no_tiene "sabes en tuteo no es FALLA" '^FALLA voseo'
correr --checkout "$R" --base main --voseo-regex 'elemento'
tiene "voseo-regex reemplaza la lista" '^FALLA voseo: 1 lineas con voseo: src/a.txt:4 \(elemento\)'
no_tiene "voseo-regex ya no reporta palabras por defecto" 'mira'

# ---------- 6. variables de entorno ----------
nuevo
printf 'const k = process.env.NUEVA_LLAVE_X;\nconst u = os.getenv("OTRA_VAR")\nconst m = import.meta.env.VITE_ZETA;\n' > src/cfg.js
git add -A && git commit -q -m "feat: env"
correr --checkout "$R" --base main
codigo "variable nueva es solo AVISO (sale 0)" 0
tiene "variables: AVISO con nombres unicos" '^AVISO variables: 3 nombres .*NUEVA_LLAVE_X.*OTRA_VAR.*VITE_ZETA'
mkdir -p "$RAIZ/textos6"
printf '## Resumen\nAgrega la variable NUEVA_LLAVE_X al despliegue.\n' > "$RAIZ/textos6/pr-body.md"
correr --checkout "$R" --base main --textos "$RAIZ/textos6"
codigo "variable en el body del PR sale 2" 2
tiene "variables en textos: FALLA con archivo:linea" '^FALLA variables: .*NUEVA_LLAVE_X en pr-body.md:2'

# ---------- 6b. fuga al visitante ----------
nuevo
mkdir -p i18n/locales/en server/routes
printf '{\n  "body": "Set SOULTECH_DEFAULT_TENANT in config/tenants and restart the server."\n}\n' > i18n/locales/en/errors.json
printf 'throw createError({\n  statusCode: 502,\n  statusMessage:\n    "X_ENGINE_URL is not set",\n});\n' > server/routes/a.ts
git add -A && git commit -q -m "feat: fuga"
correr --checkout "$R" --base main
codigo "fuga al visitante sale 2" 2
tiene "fuga: FALLA en el texto de interfaz" '^FALLA fuga_visitante: 2 lineas .*i18n/locales/en/errors.json:2 \(texto de interfaz\)'
tiene "fuga: FALLA en el mensaje de error de dos lineas" 'server/routes/a.ts:3 \(mensaje de error\)'
correr --checkout "$R" --base main --permitir-fuga 'SOULTECH_DEFAULT_TENANT|X_ENGINE_URL'
no_tiene "permitir-fuga ignora las lineas que calzan" '^FALLA fuga_visitante'
nuevo
mkdir -p i18n/locales/en server/routes tests
printf '{\n  "body": "We could not load this page. Try again in a moment."\n}\n' > i18n/locales/en/errors.json
printf 'throw createError({ statusCode: 502, statusMessage: "Bad Gateway" });\n' > server/routes/a.ts
printf 'expect(msg).toContain("SOULTECH_FASTIFY_URL");\nstatusMessage: "SOULTECH_X is not set"\n' > tests/a.spec.ts
git add -A && git commit -q -m "feat: sin fuga"
correr --checkout "$R" --base main
tiene "mensajes genericos y pruebas ignoradas: PASA" '^PASA fuga_visitante'
nuevo
mkdir -p server/routes
printf 'throw createError({ statusCode: 502, statusMessage: `fastify unreachable at ${target}` });\n' > server/routes/a.ts
git add -A && git commit -q -m "feat: interpolacion"
correr --checkout "$R" --base main
codigo "interpolacion en statusMessage es AVISO (sale 0)" 0
tiene "interpolacion: AVISO fuga_visitante" '^AVISO fuga_visitante: 1 lineas .*server/routes/a.ts:1 \(mensaje de error\)'

# ---------- 7. build ----------
nuevo
mkdir -p dist && printf 'x\n' > dist/app.js
correr --checkout "$R" --base main --builds "dist build"
codigo "dist/ presente sale 2" 2
tiene "dist/ presente: FALLA builds" '^FALLA builds: .*dist'
rm -rf dist
correr --checkout "$R" --base main --builds "dist build"
codigo "sin carpeta de build sale 0" 0

# ---------- 8. marcas de IA ----------
nuevo
printf 'uno\ndos\ntres\n' > src/a.txt
git add -A && git commit -q -m "feat: algo

Co-Authored-By: Alguien <noreply@anthropic.com>"
correr --checkout "$R" --base main
codigo "Co-Authored-By en un commit sale 2" 2
tiene "marcas_ia: FALLA indicando el commit" '^FALLA marcas_ia: .*Co-Authored-By en el mensaje del commit'
tiene "marcas_ia: detecta noreply@anthropic" 'noreply@anthropic en el mensaje del commit'
nuevo
commit_cambio
mkdir -p "$RAIZ/textos8"
printf 'Hecho con Claude Code.\n' > "$RAIZ/textos8/pr-body.md"
correr --checkout "$R" --base main --textos "$RAIZ/textos8"
codigo "texto que menciona Claude sale 2" 2
tiene "marcas_ia: FALLA en textos con archivo:linea" 'Claude en textos/pr-body.md:1'

# ---------- 9. marcadores ----------
nuevo
commit_cambio
mkdir -p "$RAIZ/textos10"
printf 'Closes PR_NUM\nTODO revisar\n' > "$RAIZ/textos10/pr-body.md"
printf 'feat: algo (Issue #PR_NUM)\n' > "$RAIZ/textos10/pr-title.txt"
correr --checkout "$R" --base main --textos "$RAIZ/textos10"
codigo "marcador PR_NUM es solo AVISO (sale 0)" 0
tiene "marcadores: AVISO con PR_NUM y TODO" '^AVISO marcadores: .*PR_NUM en pr-body.md:1.*TODO en pr-body.md:2'
printf '<!-- guia de la plantilla -->\nTexto.\n' > "$RAIZ/textos10/pr-body.md"
correr --checkout "$R" --base main --textos "$RAIZ/textos10"
codigo "<!-- en pr-body.md sale 2" 2
tiene "marcadores: FALLA por comentario de guia" '^FALLA marcadores: .*<!-- en pr-body.md:1'

# ---------- 10. conflictos ----------
nuevo
printf 'uno\n<<<<<<< HEAD\ndos\n=======\ndos b\n>>>>>>> otra\n' > src/a.txt
git add -A && git commit -q -m "feat: conflicto"
correr --checkout "$R" --base main
codigo "marcadores de conflicto sale 2" 2
tiene "conflictos: FALLA con archivo:linea" '^FALLA conflictos: .*src/a.txt:2'

# ---------- 11. nuevos commits en la base ----------
nuevo
commit_cambio
git switch -q main && printf 'base avanza\n' > otra.txt && git add -A && git commit -q -m "chore: base avanza" && git switch -q feat
printf 'src/a.txt\n' > "$RAIZ/lista12.txt"
correr --checkout "$R" --base main --lista "$RAIZ/lista12.txt"
codigo "base con commits nuevos es solo AVISO (sale 0)" 0
tiene "nuevos_commits_en_base: AVISO con conteo" '^AVISO nuevos_commits_en_base: main tiene 1 commits'
tiene "lista usa el merge-base, no cuenta lo que avanzo la base" '^PASA lista:'

# ---------- 12. con remoto: usa origin/<base> ----------
N=$((N + 1))
git init -q --bare -b main "$RAIZ/remoto.git" >/dev/null 2>&1
git clone -q "$RAIZ/remoto.git" "$RAIZ/clon" >/dev/null 2>&1
cd "$RAIZ/clon" || exit 4
git switch -q -c main 2>/dev/null || true
printf 'a\n' > a.txt && git add -A && git commit -q -m "chore: base" && git push -q origin main >/dev/null 2>&1
git switch -q -c feat
printf 'b\n' > b.txt && git add -A && git commit -q -m "feat: b"
printf 'b.txt\n' > "$RAIZ/lista13.txt"
correr --checkout "$RAIZ/clon" --base main --lista "$RAIZ/lista13.txt"
codigo "repo con remoto sale 0" 0
tiene "con remoto usa origin/main" '== base: origin/main '

# ---------- 13. choques con gh falso (sin red) ----------
nuevo
commit_cambio
BIN="$RAIZ/bin"
mkdir -p "$BIN"
cat > "$BIN/gh" <<'GHEOF'
#!/usr/bin/env bash
if [ "${GH_FALSO:-}" = "falla" ]; then echo "error de red simulado" >&2; exit 1; fi
if [ "$1 $2" = "pr list" ]; then
  echo '[{"number":11,"title":"Otro cambio","headRefName":"otra","author":{"login":"alguien"}},{"number":12,"title":"Bump","headRefName":"dep","author":{"login":"app/dependabot"}},{"number":13,"title":"Mismo rama","headRefName":"feat","author":{"login":"yo"}},{"number":14,"title":"Sin choque","headRefName":"x","author":{"login":"z"}}]'
  exit 0
fi
if [ "$1 $2" = "pr diff" ]; then
  case "$3" in
    11) printf 'src/a.txt\nREADME.md\n' ;;
    14) printf 'README.md\n' ;;
    *) printf 'src/a.txt\n' ;;
  esac
  exit 0
fi
exit 1
GHEOF
chmod +x "$BIN/gh"
SALIDA="$(PATH="$BIN:$PATH" bash "$SCRIPT" --checkout "$R" --base main --repo org/proyecto 2>&1)"; CODIGO=$?
codigo "choques con PR que comparte archivo sale 0" 0
tiene "choques: AVISO de choque de codigo con numero, titulo y archivo" '^AVISO choques: CHOQUE_CODIGO con 1 PR abiertos .*#11 Otro cambio: src/a.txt'
no_tiene "choques: ignora dependabot y la propia rama" '#12|#13'
SALIDA="$(GH_FALSO=falla PATH="$BIN:$PATH" bash "$SCRIPT" --checkout "$R" --base main --repo org/proyecto 2>&1)"; CODIGO=$?
codigo "gh que falla es AVISO, no FALLA (sale 0)" 0
tiene "choques: AVISO cuando gh falla" '^AVISO choques: no se pudo consultar gh'
SALIDA="$(PATH="$BIN:$PATH" bash "$SCRIPT" --checkout "$R" --base main --repo org/proyecto --sin-gh 2>&1)"; CODIGO=$?
tiene "--sin-gh omite la comprobacion" '^OMITE choques: --sin-gh'

# ---------- 14. casos adversariales ----------
# valores vacios y base que parece opcion: error de uso, nunca una comprobacion saltada en silencio
nuevo
commit_cambio
correr --checkout "$R" --base main --lista ""
codigo "--lista vacia (variable sin definir) es error de uso" 4
correr --checkout "$R" --base main --textos ""
codigo "--textos vacio es error de uso" 4
correr --checkout "$R" --base --output=/tmp/no-debe-existir
codigo "--base que empieza con - es error de uso" 4
# sabes con acento es voseo (FALLA), tambien con la tilde descompuesta
nuevo
printf 'uno\ndos\nSab\xc3\xa9s que s\xc3\xad\n' > src/a.txt
git add -A && git commit -q -m "feat: sabes con acento"
correr --checkout "$R" --base main
codigo "sabes con acento sale 2" 2
tiene "sabes con acento: FALLA voseo" '^FALLA voseo: .*src/a.txt:3'
printf 'uno\ndos\ntene\xcc\x81s aqui\n' > src/a.txt
git add -A && git commit -q -m "feat: nfd"
correr --checkout "$R" --base main
tiene "voseo con tilde descompuesta (NFD) tambien es FALLA" '^FALLA voseo: .*src/a.txt:3'
# nombres con espacios, comillas y tabuladores, ya commiteados (git los escribe entrecomillados en el diff)
nuevo
mkdir -p "dir con espacio"
printf 'x\xc2\xa0y\n' > "dir con espacio/archivo raro.txt"
printf 'q\xe2\x80\x8bq\n' > 'com"illa.txt'
printf 'q\xe2\x80\x8bq\n' > "$(printf 'tab\tname.txt')"
git add -A && git commit -q -m "feat: nombres raros"
correr --checkout "$R" --base main
tiene "nombre con espacios: archivo:linea correcto" 'dir con espacio/archivo raro.txt:1 \(U\+00A0\)'
tiene "nombre con comillas: archivo:linea correcto" 'com"illa.txt:1 \(U\+200B\)'
tiene "nombre con tabulador: archivo:linea correcto" 'name.txt:1 \(U\+200B\)'
n_lineas="$(printf '%s\n' "$SALIDA" | grep -c '^FALLA invisibles')"
if [ "$n_lineas" -eq 1 ]; then ok "una sola linea FALLA invisibles aunque el nombre tenga tabulador"; else mal "una linea por comprobacion ($n_lineas)"; fi
# una carpeta del repo llamada textos/ no se confunde con la carpeta --textos
nuevo
mkdir textos && printf 'x\xc2\xa0y\n' > textos/pr-body.md
git add -A && git commit -q -m "feat: carpeta textos"
mkdir -p "$RAIZ/textos15" && printf 'limpio\n' > "$RAIZ/textos15/pr-body.md"
correr --checkout "$R" --base main --textos "$RAIZ/textos15"
tiene "textos/ del repo no es pisada por --textos" 'textos/pr-body.md:1 \(U\+00A0\)'
# --textos vacia: no puede pasar como si se hubiera revisado
mkdir -p "$RAIZ/textos_vacia"
correr --checkout "$R" --base main --textos "$RAIZ/textos_vacia"
tiene "--textos sin archivos legibles da AVISO" '^AVISO textos: la carpeta --textos no tiene'
# lineas de contexto por diff.interHunkContext no desplazan los numeros de linea
nuevo
printf 'l1\nl2\nl3\nl4\nl5\nl6\nl7\nl8\n' > src/ctx.txt && git add -A && git commit -q -m "feat: ctx"
git config diff.interHunkContext 5
printf 'l1\nX\xc2\xa0\nl3\nl4\nl5\nl6\nl7\nl8\nl9\xc2\xa0\n' > src/ctx.txt
correr --checkout "$R" --base main
tiene "interHunkContext: primera linea correcta" 'src/ctx.txt:2 '
tiene "interHunkContext: segunda linea correcta" 'src/ctx.txt:9 '
git config --unset diff.interHunkContext
# GIT_DIR heredado de un gancho no debe desviar la lectura a otro repo
nuevo
commit_cambio
SALIDA="$(GIT_DIR=/no/existe bash "$SCRIPT" --checkout "$R" --base main 2>&1)"; CODIGO=$?
codigo "GIT_DIR heredado se ignora" 0
tiene "GIT_DIR heredado: lee el repo del checkout" '^PASA lista|^OMITE lista'
# no escribe nada en .git (ni siquiera el indice)
stat -c '%Y %s' .git/index > "$RAIZ/idx1"; sleep 1
correr --checkout "$R" --base main
stat -c '%Y %s' .git/index > "$RAIZ/idx2"
if cmp -s "$RAIZ/idx1" "$RAIZ/idx2"; then ok "no reescribe el indice de git"; else mal "no reescribe el indice de git"; fi
# conflicto sin resolver (merge a medias)
nuevo
printf 'a\nfeat\n' > src/a.txt && git commit -q -am "feat: a"
git switch -q main && printf 'a\nmain\n' > src/a.txt && git commit -q -am "main: a" && git switch -q feat
git merge main >/dev/null 2>&1
correr --checkout "$R" --base main
codigo "merge a medias sale 2" 2
tiene "merge a medias: FALLA conflictos con entradas sin fusionar" '^FALLA conflictos: .*entradas sin fusionar: src/a.txt'
git merge --abort >/dev/null 2>&1
# historia sin relacion: AVISO merge_base y no se cae
git switch -q --orphan huerfana 2>/dev/null && git commit -q --allow-empty -m "huerfano"
correr --checkout "$R" --base feat
tiene "sin ancestro comun: AVISO merge_base" '^AVISO merge_base:'
# base inexistente
correr --checkout "$R" --base no-existe
codigo "base inexistente es error de uso" 4

# ---------- resultado ----------
cd "$AQUI" || true
echo "PRUEBAS=$TOTAL FALLOS=$FALLOS"
if [ "$FALLOS" -eq 0 ]; then
  echo "RESULTADO: PRUEBAS_OK"
  exit 0
fi
echo "RESULTADO: PRUEBAS_FALLAN"
exit 2
