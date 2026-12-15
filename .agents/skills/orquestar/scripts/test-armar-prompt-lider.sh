#!/usr/bin/env bash
# test-armar-prompt-lider.sh
#
# Pruebas de armar-prompt-lider.py con la plantilla real, repos git temporales y JSON de ejemplo (sin red, --sin-gh).
# Crea todo en una carpeta nueva bajo $TMPDIR (o /tmp/claude-1000) y la borra al terminar.
# Uso: test-armar-prompt-lider.sh
# Salida: una linea por comprobacion (OK/FALLO) y una linea final `RESULTADO: <estado>`.
# Codigos: 0 todo en verde, 2 hay pruebas que fallan.

# shellcheck disable=SC2317  # tiene y no_tiene se invocan a traves de check
set -u
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT="$AQUI/armar-prompt-lider.py"
BASE="${TMPDIR:-/tmp/claude-1000}"
mkdir -p "$BASE" || { echo "error: no se puede crear $BASE" >&2; exit 4; }
T="$(mktemp -d "$BASE/test-armar-prompt.XXXXXX")" || exit 4
trap 'rm -rf "$T"' EXIT

fallos=0
total=0
check() { # check <descripcion> <comando...>
  local desc="$1"; shift
  total=$((total + 1))
  if "$@" >/dev/null 2>&1; then echo "OK: $desc"; else echo "FALLO: $desc"; fallos=$((fallos + 1)); fi
}
tiene() { grep -qF -- "$2" "$1"; }
no_tiene() { ! grep -qF -- "$2" "$1"; }

# ---------- datos de ejemplo ----------
git init -q -b feat-ejemplo "$T/repo" || { echo "error: git init" >&2; exit 4; }
git init -q -b main "$T/repo-otra-rama"
mkdir -p "$T/exp"
cat > "$T/exp/issue-4.json" <<'EOF'
{"title":"Primer issue de ejemplo","body":"Cuerpo del issue 4.\nSegunda linea con {{llaves}} literales.","author":{"login":"ana"},
 "labels":[{"name":"bug"},{"name":"backend"}],"assignees":[{"login":"beto"}],"state":"OPEN","createdAt":"2026-10-01T10:00:00Z",
 "comments":[{"author":{"login":"carla"},"createdAt":"2026-10-02T11:30:00Z","body":"Comentario uno de carla"},
             {"author":{"login":"beto"},"createdAt":"2026-10-03T12:45:00Z","body":"Comentario dos de beto"}]}
EOF
cat > "$T/exp/timeline-4.json" <<'EOF'
[{"event":"labeled","actor":{"login":"ana"},"created_at":"2026-10-01T10:01:00Z","label":{"name":"bug"}},
 {"event":"commented","actor":{"login":"carla"},"created_at":"2026-10-02T11:30:00Z"},
 {"event":"cross-referenced","actor":{"login":"dani"},"created_at":"2026-10-04T09:00:00Z",
  "source":{"issue":{"number":77,"title":"PR de origen cruzado","state":"open","pull_request":{"merged_at":null},
  "repository":{"full_name":"acme/widgets"},"html_url":"https://example.invalid/acme/widgets/pull/77"}}}]
[{"event":"assigned","actor":{"login":"ana"},"created_at":"2026-10-04T10:00:00Z","assignee":{"login":"beto"}}]
EOF
cat > "$T/exp/issue-30.json" <<'EOF'
{"title":"Segundo issue de ejemplo","body":"Cuerpo del issue 30.","author":{"login":"eli"},"labels":[],"assignees":[],
 "state":"CLOSED","createdAt":"2026-09-20T08:00:00Z","comments":[]}
EOF
cat > "$T/exp/timeline-30.json" <<'EOF'
[{"event":"closed","actor":{"login":"eli"},"created_at":"2026-09-21T08:00:00Z","state_reason":"completed"}]
EOF
cat > "$T/perfil.md" <<'EOF'
PERFIL-MARCA-UNICA-123
Primero: leer {{doc_indice}} completo.
EOF
cat > "$T/reglas.md" <<'EOF'
REGLAS-MARCA-UNICA-456
Indice obligatorio: {{doc_indice}}
EOF
cat > "$T/respuestas.md" <<'EOF'
RESPUESTAS-MARCA-UNICA-789
EOF

armar() { # armar <salida> <issues> [extra...]
  local salida="$1" issues="$2"; shift 2
  python3 -I "$SCRIPT" --nombre ticket-demo-1 --repo acme/widgets --checkout "$T/repo" --rama feat-ejemplo \
    --base develop --issues "$issues" --perfil "$T/perfil.md" --reglas "$T/reglas.md" --respuestas "$T/respuestas.md" \
    --doc-indice /ruta/doc-indice.md --navegador "Playwright MCP" --prefijo-secretos ninguno --puertos "API en 3000" \
    --otros "ninguno" --salida "$salida" "$@"
}

# ---------- caso feliz con 2 issues ----------
OUT="$T/prompt.md"
armar "$OUT" 4,30 --expediente-dir "$T/exp" --sin-gh > "$T/stdout.txt" 2>&1
rc=$?
check "dos issues: sale con codigo 0" test "$rc" -eq 0
check "dos issues: ultima linea es RESULTADO: PROMPT_LISTO" test "$(tail -n 1 "$T/stdout.txt")" = "RESULTADO: PROMPT_LISTO"
check "dos issues: el archivo de salida existe" test -s "$OUT"
check "dos issues: permisos 600" test "$(stat -c %a "$OUT")" = "600"
check "dos issues: no quedan campos {{...}} de la plantilla (salvo las llaves literales del issue)" \
  test "$(grep -c -E '\{\{(nombre_lider|repo|ruta_checkout|rama|rama_base|n_issue|issue_verbatim|reglas_descubiertas|perfil|respuestas_previas|herramienta_navegador|doc_indice|prefijo_secretos|puertos_y_servicios|otros_lideres|tramo|cola)\}\}' "$OUT")" -eq 0
check "dos issues: las llaves literales del cuerpo del issue se conservan" tiene "$OUT" "{{llaves}}"
check "dos issues: el issue 4 aparece con su titulo" tiene "$OUT" "Titulo: Primer issue de ejemplo"
check "dos issues: el issue 30 aparece con su titulo" tiene "$OUT" "Titulo: Segundo issue de ejemplo"
check "dos issues: comentario con autor y fecha (carla)" tiene "$OUT" "autor: carla | fecha: 2026-10-02T11:30:00Z"
check "dos issues: comentario con autor y fecha (beto)" tiene "$OUT" "autor: beto | fecha: 2026-10-03T12:45:00Z"
check "dos issues: el texto de los comentarios esta completo" tiene "$OUT" "Comentario dos de beto"
check "dos issues: labels y asignados presentes" tiene "$OUT" "Labels: bug, backend"
check "dos issues: la referencia cruzada trae numero y titulo de origen" tiene "$OUT" 'PR #77 "PR de origen cruzado"'
check "dos issues: la linea de tiempo omite labeled" no_tiene "$OUT" "| labeled |"
check "dos issues: la linea de tiempo omite commented" no_tiene "$OUT" "| commented |"
check "dos issues: la linea de tiempo une las paginas de --paginate (assigned)" tiene "$OUT" "| assigned |"
check "dos issues: n_issue con formato '#4 y #30'" tiene "$OUT" "líder del ticket #4 y #30 de acme/widgets"
check "dos issues: no aparece '##' por n_issue" no_tiene "$OUT" "##4"
check "dos issues: ninguna linea del prompt tiene '##' + digito" test "$(grep -c -E '##[0-9]' "$OUT")" -eq 0
check "dos issues: los expedientes se separan con una linea de 60 '#'" \
  test "$(grep -c -x '#\{60\}' "$OUT")" -eq 1
check "dos issues: el bloque de reglas aparece una sola vez" test "$(grep -c 'REGLAS-MARCA-UNICA-456' "$OUT")" -eq 1
check "dos issues: el bloque de perfil aparece una sola vez" test "$(grep -c 'PERFIL-MARCA-UNICA-123' "$OUT")" -eq 1
check "dos issues: el bloque de respuestas aparece una sola vez" test "$(grep -c 'RESPUESTAS-MARCA-UNICA-789' "$OUT")" -eq 1
check "dos issues: el titulo del issue aparece una sola vez (expediente unico)" test "$(grep -c 'Titulo: Primer issue de ejemplo' "$OUT")" -eq 1
check "dos issues: {{doc_indice}} dentro de reglas se sustituye" tiene "$OUT" "Indice obligatorio: /ruta/doc-indice.md"
check "dos issues: {{doc_indice}} dentro del perfil se sustituye" tiene "$OUT" "Primero: leer /ruta/doc-indice.md completo."
check "dos issues: la prosa usa la referencia corta a las reglas" tiene "$OUT" "las reglas descubiertas de la seccion 2 de este documento"
check "dos issues: el prompt no incluye el preambulo de la plantilla" no_tiene "$OUT" "Plantilla del líder de ticket (la rellena el orquestador)"
check "dos issues: la rama base se sustituyo" tiene "$OUT" "origin/develop"
check "dos issues: sale el aviso o ok de rama coincidente" tiene "$T/stdout.txt" "OK: el checkout esta en la rama feat-ejemplo"
check "dos issues: imprime la linea ENVOLTURA:" tiene "$T/stdout.txt" "ENVOLTURA:"
check "dos issues: la envoltura menciona el rol de lider, MODELO_TICKET y la ruta" \
  bash -c "grep -A1 -x 'ENVOLTURA:' '$T/stdout.txt' | tail -n 1 | grep -q 'lider de ticket' && grep -A1 -x 'ENVOLTURA:' '$T/stdout.txt' | tail -n 1 | grep -q 'MODELO_TICKET' && grep -A1 -x 'ENVOLTURA:' '$T/stdout.txt' | tail -n 1 | grep -qF '$OUT'"
check "dos issues: imprime lineas, tamano e issues" \
  bash -c "grep -q '^Lineas del prompt: ' '$T/stdout.txt' && grep -q '^Tamano: .* KB' '$T/stdout.txt' && grep -q '^Issues: 2' '$T/stdout.txt'"

# ---------- un solo issue ----------
armar "$T/prompt1.md" 4 --expediente-dir "$T/exp" --sin-gh > "$T/stdout1.txt" 2>&1
check "un issue: codigo 0" test "$?" -eq 0
check "un issue: n_issue con formato '#4'" tiene "$T/prompt1.md" "líder del ticket #4 de acme/widgets"
check "un issue: sin separador de 60 '#'" test "$(grep -c -x '#\{60\}' "$T/prompt1.md")" -eq 0
check "un issue: el comando gh issue view lleva el numero" tiene "$T/prompt1.md" "gh issue view 4 --comments"

# ---------- tres issues: formato de la lista ----------
cp "$T/exp/issue-30.json" "$T/exp/issue-35.json"; cp "$T/exp/timeline-30.json" "$T/exp/timeline-35.json"
armar "$T/prompt3.md" 4,30,35 --expediente-dir "$T/exp" --sin-gh > "$T/stdout3.txt" 2>&1
check "tres issues: n_issue con formato '#4, #30 y #35'" tiene "$T/prompt3.md" "#4, #30 y #35"

# ---------- etiquetas de fin de turno y bloques condicionales de la plantilla nueva ----------
check "etiquetas: nombra las seis etiquetas de fin de turno" \
  bash -c "for e in PR_ABIERTO LISTO_PARA_PR TRAMO_LISTO ESCALACION BLOQUEO BLOQUEO_DELEGACION; do grep -qF \"\$e\" '$OUT' || exit 1; done"
check "etiquetas: trae LISTO_PARA_PR y la compuerta mecanica" \
  bash -c "grep -qF 'LISTO_PARA_PR' '$OUT' && grep -qF 'compuerta-mecanica.sh' '$OUT'"
check "modelo viejo: sin senales GO_* ni turnos de navegador" \
  bash -c "! grep -qE 'GO_(PR|INFRA|PLAYWRIGHT)|NAVEGADOR_(PEDIDO|LIBRE)' '$OUT'"
check "condicionales: no queda ninguna marca <!-- SI/NO --> en el prompt final" \
  bash -c "! grep -qE '<!-- /?(SI|NO):' '$OUT'"
check "por defecto: el lider abre el navegador con candado y no es el modo probador" \
  bash -c "grep -qF 'navegador.lock' '$OUT' && grep -qF 'tú, con el candado del navegador' '$OUT' && ! grep -qF 'NO abras el navegador visible' '$OUT'"
check "por defecto: el bloque de grupo y el de ayudantes estan presentes" \
  bash -c "grep -qF 'son un grupo: UNA rama' '$OUT' && grep -qF 'Ayudantes en paralelo (regla H)' '$OUT'"
check "por defecto: no aparece el bloque de tramo ni el traspaso" \
  bash -c "! grep -qF 'Tramo de la unidad' '$OUT' && ! grep -qF 'traspaso-<unidad>' '$OUT'"

armar "$T/prompt-probador.md" 4 --expediente-dir "$T/exp" --sin-gh --sin-navegador-propio > "$T/stdout-probador.txt" 2>&1
check "--sin-navegador-propio: codigo 0" test "$?" -eq 0
check "--sin-navegador-propio: pide PARA_EL_PROBADOR y prohibe abrir el navegador" \
  bash -c "grep -qF 'PARA_EL_PROBADOR' '$T/prompt-probador.md' && grep -qF 'NO abras el navegador visible' '$T/prompt-probador.md'"
check "--sin-navegador-propio: no queda el bloque del navegador propio" \
  bash -c "! grep -qF 'tú, con el candado del navegador' '$T/prompt-probador.md' && ! grep -qF 'navegador.lock' '$T/prompt-probador.md'"

armar "$T/prompt-sin-ui.md" 4 --expediente-dir "$T/exp" --sin-gh --sin-interfaz > "$T/stdout-sin-ui.txt" 2>&1
check "--sin-interfaz: codigo 0 y sin seccion de prueba visible" \
  bash -c "test -s '$T/prompt-sin-ui.md' && ! grep -qE 'Prueba visible en la app|navegador.lock|NO abras el navegador visible' '$T/prompt-sin-ui.md'"
check "--sin-interfaz: el resto del prompt sigue (expediente y cierre)" \
  bash -c "grep -qF 'Titulo: Primer issue de ejemplo' '$T/prompt-sin-ui.md' && grep -qF 'Cierre de calidad' '$T/prompt-sin-ui.md'"

armar "$T/prompt-sin-grupo.md" 4,30 --expediente-dir "$T/exp" --sin-gh --sin-grupo > "$T/stdout-sin-grupo.txt" 2>&1
check "--sin-grupo: quita el texto de grupo y conserva el expediente" \
  bash -c "! grep -qF 'son un grupo: UNA rama' '$T/prompt-sin-grupo.md' && grep -qF 'Titulo: Segundo issue de ejemplo' '$T/prompt-sin-grupo.md'"

armar "$T/prompt-sin-ayudantes.md" 4 --expediente-dir "$T/exp" --sin-gh --sin-ayudantes > "$T/stdout-sin-ayudantes.txt" 2>&1
check "--sin-ayudantes: quita la regla H y conserva la implementacion" \
  bash -c "! grep -qF 'Ayudantes en paralelo (regla H)' '$T/prompt-sin-ayudantes.md' && grep -qF 'Implementa el ticket COMPLETO' '$T/prompt-sin-ayudantes.md'"

armar "$T/prompt-tramo.md" 4,30 --expediente-dir "$T/exp" --sin-gh \
  --tramo "issues #4 y #30, tramo 1 de 2, traspaso-u1-1.md" > "$T/stdout-tramo.txt" 2>&1
check "--tramo: codigo 0" test "$?" -eq 0
check "--tramo: el bloque lleva el texto literal y pide el traspaso siguiente" \
  bash -c "grep -qF 'Tramo de la unidad: issues #4 y #30, tramo 1 de 2, traspaso-u1-1.md' '$T/prompt-tramo.md' && grep -qF 'escribe el traspaso del siguiente' '$T/prompt-tramo.md'"
check "--tramo: no queda ningun {{tramo}} sin sustituir" \
  no_tiene "$T/prompt-tramo.md" "{{tramo}}"
check "--tramo ninguno: el bloque no aparece" no_tiene "$T/prompt1.md" "Tramo de la unidad"

armar "$T/prompt-cola.md" 4,30 --expediente-dir "$T/exp" --sin-gh \
  --cola "2 tarjetas; corrida bb-demo; #4 rama feat-a orden 1 unidad U1; #30 rama feat-b orden 2 unidad U2 depende de #4" > "$T/stdout-cola.txt" 2>&1
check "--cola: codigo 0" test "$?" -eq 0
check "--cola: el bloque lleva el texto literal y las reglas de la cola" \
  bash -c "grep -qF 'Cola de tarjetas de la unidad: 2 tarjetas; corrida bb-demo; #4 rama feat-a' '$T/prompt-cola.md' && grep -qF 'PROPIA rama y su PROPIO PR' '$T/prompt-cola.md' && grep -qF 'ESCALACION > BLOQUEO > BLOQUEO_DELEGACION' '$T/prompt-cola.md'"
check "--cola con interfaz (default): commit local sin push, rama nueva con fetch y sin pasos de QA/Review" \
  bash -c "grep -qF 'git fetch origin && git switch -c <rama> origin/develop' '$T/prompt-cola.md' && ! grep -qF 'tablero-estado.sh <corrida> <unidad-de-la-tarjeta> QA' '$T/prompt-cola.md'"
check "--cola: no queda ningun {{cola}} ni otro {{campo}} sin sustituir" \
  bash -c "! grep -qE '\{\{(cola|tramo|rama_base|n_issue)\}\}' '$T/prompt-cola.md'"
armar "$T/prompt-cola-sin-ui.md" 4,30 --expediente-dir "$T/exp" --sin-gh --sin-interfaz --cola "2 tarjetas; corrida bb-demo" > "$T/stdout-cola-sin-ui.txt" 2>&1
check "--cola con --sin-interfaz: empuja, abre su PR y reporta QA y Review por tarjeta" \
  bash -c "grep -qF 'tablero-estado.sh <corrida> <unidad-de-la-tarjeta> QA' '$T/prompt-cola-sin-ui.md' && ! grep -qF 'git switch -c <rama> origin/' '$T/prompt-cola-sin-ui.md' && ! grep -qE '\{\{cola\}\}' '$T/prompt-cola-sin-ui.md'"
check "--cola ninguno: el bloque no aparece" no_tiene "$T/prompt1.md" "Cola de tarjetas de la unidad"
check "--cola ninguno: tampoco las reglas de cola" no_tiene "$T/prompt1.md" "PROPIA rama y su PROPIO PR"

# ---------- rama distinta: solo AVISO ----------
python3 -I "$SCRIPT" --nombre t-1 --repo acme/widgets --checkout "$T/repo-otra-rama" --rama feat-ejemplo --base develop \
  --issues 30 --perfil "$T/perfil.md" --reglas "$T/reglas.md" --respuestas "$T/respuestas.md" --doc-indice /x.md \
  --navegador n --prefijo-secretos ninguno --puertos p --otros ninguno --salida "$T/prompt-rama.md" \
  --expediente-dir "$T/exp" --sin-gh > "$T/stdout-rama.txt" 2>&1
check "rama distinta: sigue con codigo 0" test "$?" -eq 0
check "rama distinta: imprime AVISO" tiene "$T/stdout-rama.txt" "AVISO: la rama actual del checkout es 'main'"

# ---------- casos de error ----------
echo "contenido previo" > "$T/pisar.md"
armar "$T/no-debe.md" 999 --expediente-dir "$T/exp" --sin-gh > "$T/stdout-e1.txt" 2>&1
check "issue inexistente (sin datos): codigo 3" test "$?" -eq 3
check "issue inexistente: mensaje claro y RESULTADO de error" bash -c "grep -q 'no hay datos del issue 999' '$T/stdout-e1.txt' && tail -n 1 '$T/stdout-e1.txt' | grep -q '^RESULTADO: ERROR_DATOS'"
check "issue inexistente: no deja archivo de salida" test ! -e "$T/no-debe.md"

printf '%s\n' '=== PROMPT ===' 'Hola {{nombre_lider}} y {{campo_que_no_existe}}.' '{{reglas_descubiertas}}' > "$T/plantilla-mala.md"
armar "$T/no-debe2.md" 4 --expediente-dir "$T/exp" --sin-gh --plantilla "$T/plantilla-mala.md" > "$T/stdout-e2.txt" 2>&1
check "campo desconocido en la plantilla: codigo 3" test "$?" -eq 3
check "campo desconocido: lista el campo" tiene "$T/stdout-e2.txt" "{{campo_que_no_existe}}"

printf '%s\n' 'sin marca de prompt' > "$T/plantilla-sin-marca.md"
armar "$T/no-debe3.md" 4 --expediente-dir "$T/exp" --sin-gh --plantilla "$T/plantilla-sin-marca.md" > "$T/stdout-e3.txt" 2>&1
check "plantilla sin '=== PROMPT ===': codigo 3" test "$?" -eq 3

python3 -I "$SCRIPT" --nombre t-1 --repo acme/widgets --checkout "$T/repo" --rama feat-ejemplo --base develop --issues 4 \
  --perfil "$T/no-existe.md" --reglas "$T/reglas.md" --respuestas "$T/respuestas.md" --doc-indice /x.md --navegador n \
  --prefijo-secretos ninguno --puertos p --otros ninguno --salida "$T/no-debe4.md" --expediente-dir "$T/exp" --sin-gh > "$T/stdout-e4.txt" 2>&1
check "perfil inexistente: codigo 3" test "$?" -eq 3
check "perfil inexistente: nombra el archivo" tiene "$T/stdout-e4.txt" "no-existe.md"

python3 -I "$SCRIPT" --nombre t-1 --repo acme/widgets --checkout "$T/no-es-repo" --rama feat-ejemplo --base develop --issues 4 \
  --perfil "$T/perfil.md" --reglas "$T/reglas.md" --respuestas "$T/respuestas.md" --doc-indice /x.md --navegador n \
  --prefijo-secretos ninguno --puertos p --otros ninguno --salida "$T/no-debe5.md" --expediente-dir "$T/exp" --sin-gh > "$T/stdout-e5.txt" 2>&1
check "checkout inexistente: codigo 3" test "$?" -eq 3

mkdir -p "$T/carpeta-sin-git"
python3 -I "$SCRIPT" --nombre t-1 --repo acme/widgets --checkout "$T/carpeta-sin-git" --rama feat-ejemplo --base develop --issues 4 \
  --perfil "$T/perfil.md" --reglas "$T/reglas.md" --respuestas "$T/respuestas.md" --doc-indice /x.md --navegador n \
  --prefijo-secretos ninguno --puertos p --otros ninguno --salida "$T/no-debe6.md" --expediente-dir "$T/exp" --sin-gh > "$T/stdout-e6.txt" 2>&1
check "checkout que no es repo git: codigo 3" test "$?" -eq 3

python3 -I "$SCRIPT" --nombre t-1 --repo acme/widgets > "$T/stdout-e7.txt" 2>&1
check "faltan argumentos: codigo 4" test "$?" -eq 4
check "faltan argumentos: ultima linea RESULTADO: ERROR_USO" bash -c "tail -n 1 '$T/stdout-e7.txt' | grep -q '^RESULTADO: ERROR_USO'"

armar "$T/no-debe8.md" 4,4 --expediente-dir "$T/exp" --sin-gh > "$T/stdout-e8.txt" 2>&1
check "issue repetido en --issues: codigo 4" test "$?" -eq 4

armar "$T/no-debe9.md" abc --expediente-dir "$T/exp" --sin-gh > "$T/stdout-e9.txt" 2>&1
check "--issues no numerico: codigo 4" test "$?" -eq 4

# ---------- entradas hostiles y rutas raras ----------
RARO="$T/con espacios/ñandú"
mkdir -p "$RARO"
git init -q -b feat-ejemplo "$RARO/repo raro"
cp "$T/perfil.md" "$RARO/perfil raro.md"
printf '%s\n' '{"title":"Titulo 😀 \ud800 con nulos","body":null,"author":null,"labels":null,"assignees":null,"state":"OPEN","createdAt":null,"comments":[{"author":null,"body":"linea1\r\nlinea2","createdAt":"2026-01-01"}]}' > "$T/exp/issue-7.json"
echo '[]' > "$T/exp/timeline-7.json"
armar_raro() { # armar_raro <salida> [extra...]
  local salida="$1"; shift
  python3 -I "$SCRIPT" --nombre t-1 --repo acme/widgets --checkout "$RARO/repo raro" --rama feat-ejemplo --base develop \
    --issues 7 --perfil "$RARO/perfil raro.md" --reglas "$T/reglas.md" --respuestas "$T/respuestas.md" \
    --doc-indice "/ruta con espacios/doc.md" --navegador "{{perfil}}" --prefijo-secretos ninguno --puertos "{{x}} y {{repo}}" \
    --otros ninguno --salida "$salida" --expediente-dir "$T/exp" --sin-gh "$@"
}
armar_raro "$RARO/salida ñ.md" > "$T/stdout-r1.txt" 2>&1
check "rutas con espacios y Unicode: codigo 0" test "$?" -eq 0
check "rutas con espacios y Unicode: la ENVOLTURA lleva la ruta exacta entre comillas" tiene "$T/stdout-r1.txt" "\"$RARO/salida ñ.md\""
check "JSON con nulos, sustitutos sueltos y CRLF: el comentario se conserva" tiene "$RARO/salida ñ.md" "linea2"
check "JSON con nulos: autor desconocido, sin traceback" tiene "$RARO/salida ñ.md" "autor: (desconocido)"
check "valores con {{...}} literales no se rechazan ni se re-sustituyen" tiene "$RARO/salida ñ.md" "{{x}} y {{repo}}"
check "doc_indice con espacios se sustituye" tiene "$RARO/salida ñ.md" "Indice obligatorio: /ruta con espacios/doc.md"
check "ningun Traceback en la salida" no_tiene "$T/stdout-r1.txt" "Traceback"

cp "$RARO/perfil raro.md" "$T/perfil-intacto.md"
armar_raro "$RARO/perfil raro.md" > "$T/stdout-r2.txt" 2>&1
check "--salida igual a un archivo de entrada: codigo 3" test "$?" -eq 3
check "--salida igual a un archivo de entrada: no lo pisa" cmp -s "$RARO/perfil raro.md" "$T/perfil-intacto.md"
echo "intacto" > "$T/victima.txt"; ln -s "$T/victima.txt" "$T/enlace.md"
armar_raro "$T/enlace.md" > "$T/stdout-r3.txt" 2>&1
check "--salida es un enlace simbolico: codigo 3" test "$?" -eq 3
check "--salida es un enlace simbolico: no escribe a traves de el" test "$(cat "$T/victima.txt")" = "intacto"
mkdir -p "$T/repo/sub"
python3 -I "$SCRIPT" --nombre t-1 --repo acme/widgets --checkout "$T/repo/sub" --rama feat-ejemplo --base develop --issues 4 \
  --perfil "$T/perfil.md" --reglas "$T/reglas.md" --respuestas "$T/respuestas.md" --doc-indice /x.md --navegador n \
  --prefijo-secretos ninguno --puertos p --otros ninguno --salida "$T/no-debe10.md" --expediente-dir "$T/exp" --sin-gh > "$T/stdout-r4.txt" 2>&1
check "checkout que es subcarpeta de un repo: codigo 3" test "$?" -eq 3
rmdir "$T/repo/sub"
armar "$T/no-debe11.md" 4 --expediente-dir "$T/exp" --sin-gh --nombre "a b" > "$T/stdout-r5.txt" 2>&1
check "--nombre con espacios: codigo 4" test "$?" -eq 4
armar "$T/no-debe12.md" 4 --expediente-dir "$T/exp" --sin-gh --repo "../.." > "$T/stdout-r6.txt" 2>&1
check "--repo con '..': codigo 4" test "$?" -eq 4

# '#{{ n_issue }}' con espacios no debe producir '##'
printf '%s\n' '=== PROMPT ===' 'Ticket #{{ n_issue }} y gh issue view {{ n_issue }} --comments' '{{issue_verbatim}}' > "$T/plantilla-espacios.md"
armar "$T/p-espacios.md" 4 --expediente-dir "$T/exp" --sin-gh --plantilla "$T/plantilla-espacios.md" > "$T/stdout-r7.txt" 2>&1
check "'#{{ n_issue }}' con espacios: sin '##' y con el comando gh del issue" tiene "$T/p-espacios.md" "Ticket #4 y gh issue view 4 --comments"

# timeline vacio o error de la API
: > "$T/exp/timeline-8.json"; echo '{"title":"x"}' > "$T/exp/issue-8.json"
armar "$T/no-debe13.md" 8 --expediente-dir "$T/exp" --sin-gh > "$T/stdout-r8.txt" 2>&1
check "timeline-N.json vacio: codigo 3" test "$?" -eq 3
echo '{"message":"Not Found"}' > "$T/exp/timeline-8.json"
armar "$T/no-debe14.md" 8 --expediente-dir "$T/exp" --sin-gh > "$T/stdout-r9.txt" 2>&1
check "timeline-N.json con error de la API: codigo 3" test "$?" -eq 3

# ---------- ruta con gh (falso, sin red) ----------
mkdir -p "$T/bin-gh" "$T/bin-sin-gh"
cat > "$T/bin-gh/gh" <<'FINGH'
#!/usr/bin/env bash
echo "$*" >> "$FAKELOG"
if [ "$1" = issue ]; then
  if [ "$3" = 404 ]; then echo "Could not resolve to an Issue with the number of 404." >&2; exit 1; fi
  echo '{"title":"Desde gh falso","body":"b","author":{"login":"zed"},"labels":[],"assignees":[],"state":"OPEN","createdAt":"2026-01-01T00:00:00Z","comments":[]}'
else
  echo '[{"event":"closed","created_at":"2026-01-02T00:00:00Z","actor":{"login":"zed"}}]'
  echo '[{"event":"reopened","created_at":"2026-01-03T00:00:00Z"}]'
fi
FINGH
chmod +x "$T/bin-gh/gh"
ln -s "$(command -v git)" "$T/bin-sin-gh/git"
export FAKELOG="$T/gh.log"
PATH="$T/bin-gh:$PATH" armar "$T/p-gh.md" 5 --expediente-dir "$T/cache-gh" > "$T/stdout-g1.txt" 2>&1
check "con gh: codigo 0 y solo llama a issue view y api (solo lectura)" bash -c "test -s '$T/p-gh.md' && grep -q '^issue view 5 -R acme/widgets --json ' '$T/gh.log' && grep -q '^api repos/acme/widgets/issues/5/timeline --paginate' '$T/gh.log' && test \$(wc -l < '$T/gh.log') -eq 2"
check "con gh: une las paginas del timeline" bash -c "grep -q '| closed |' '$T/p-gh.md' && grep -q '| reopened' '$T/p-gh.md'"
check "con gh: guarda los JSON en --expediente-dir con permisos 600" bash -c "test \"\$(stat -c %a '$T/cache-gh/issue-5.json')\" = 600 && test -s '$T/cache-gh/timeline-5.json'"
rm -f "$T/gh.log"
PATH="$T/bin-gh:$PATH" armar "$T/p-gh2.md" 5 --expediente-dir "$T/cache-gh" > "$T/stdout-g2.txt" 2>&1
check "con gh: la segunda corrida usa el cache y no llama a gh" test ! -e "$T/gh.log"
PATH="$T/bin-gh:$PATH" armar "$T/no-debe15.md" 404 > "$T/stdout-g3.txt" 2>&1
g3=$?
check "con gh: issue inexistente: codigo 3" test "$g3" -eq 3
check "con gh: issue inexistente: mensaje claro y sin archivo" bash -c "grep -q 'el issue 404 no se pudo leer' '$T/stdout-g3.txt' && test ! -e '$T/no-debe15.md'"
PATH="$T/bin-sin-gh" "$(command -v python3)" -I "$SCRIPT" --nombre t-1 --repo acme/widgets --checkout "$T/repo" --rama feat-ejemplo --base develop \
  --issues 5 --perfil "$T/perfil.md" --reglas "$T/reglas.md" --respuestas "$T/respuestas.md" --doc-indice /x.md --navegador n \
  --prefijo-secretos ninguno --puertos p --otros ninguno --salida "$T/no-debe16.md" > "$T/stdout-g4.txt" 2>&1
check "gh no instalado y sin --sin-gh: mensaje claro" tiene "$T/stdout-g4.txt" "gh no esta instalado"

# ---------- bloques SOLO-ORQUESTADOR ----------
mkdir -p "$T/solo-orq"
cat > "$T/solo-orq/perfil.md" <<'EOF'
## Seccion del lider
REGLA-DEL-LIDER-ANTES
<!-- SOLO-ORQUESTADOR -->
## Credenciales
SECRETO-SOLO-ORQUESTADOR
<!-- /SOLO-ORQUESTADOR -->
REGLA-DEL-LIDER-ENTRE
<!-- SOLO-ORQUESTADOR -->
OTRO-BLOQUE-SOLO-ORQUESTADOR
<!-- /SOLO-ORQUESTADOR -->
REGLA-DEL-LIDER-DESPUES
EOF
"$(command -v python3)" -I "$SCRIPT" --nombre t-1 --repo acme/widgets --checkout "$T/repo" --rama feat-ejemplo --base develop \
  --issues 4 --perfil "$T/solo-orq/perfil.md" --reglas "$T/reglas.md" --respuestas "$T/respuestas.md" --doc-indice /x.md --navegador n \
  --prefijo-secretos ninguno --puertos p --otros ninguno --expediente-dir "$T/exp" --sin-gh --salida "$T/solo-orq/prompt.md" > "$T/solo-orq/stdout.txt" 2>&1
check "SOLO-ORQUESTADOR: los bloques no viajan al prompt del lider" \
  bash -c "! grep -q 'SOLO-ORQUESTADOR' '$T/solo-orq/prompt.md' && ! grep -q 'SECRETO-SOLO' '$T/solo-orq/prompt.md' && ! grep -q 'OTRO-BLOQUE' '$T/solo-orq/prompt.md'"
check "SOLO-ORQUESTADOR: lo que queda entre y alrededor de los bloques se conserva" \
  bash -c "grep -q 'REGLA-DEL-LIDER-ANTES' '$T/solo-orq/prompt.md' && grep -q 'REGLA-DEL-LIDER-ENTRE' '$T/solo-orq/prompt.md' && grep -q 'REGLA-DEL-LIDER-DESPUES' '$T/solo-orq/prompt.md'"

# ---------- sin tocar los repos ----------
check "el repo temporal sigue sin cambios (sin archivos nuevos)" test -z "$(git -C "$T/repo" status --porcelain)"

echo "Pruebas: $total, fallos: $fallos"
if [ "$fallos" -eq 0 ]; then
  echo "RESULTADO: PRUEBAS_OK"
  exit 0
fi
echo "RESULTADO: PRUEBAS_FALLAN"
exit 2
