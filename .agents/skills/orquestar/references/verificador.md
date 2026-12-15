# Verificación visible en el navegador: el probador (`orq-verifier`)


> **CORRECCIÓN DEL 2026-11-23 (decisión de Leonardo; manda sobre todo lo que sigue):** el probador corre ANTES del push y del PR, no después. Una unidad con interfaz no se empuja ni abre su PR sin haberse probado en el Chrome visible (escritorio y 390x600). Orden: líder (`LISTO_PARA_PR` o `BLOQUEO_DELEGACION`, sin push) → ronda de seguridad (orquestador) → probador sobre el checkout local ya commiteado → finalizador (aplica seguridad y defectos, empuja, abre el PR). Donde abajo diga «cuando una unidad abre su PR» o «PR_ABIERTO», léase «cuando el líder termina sin empujar». El recorrido se hace sobre el árbol local; el build de verificación sale del checkout de la unidad.
El navegador visible es UNO y compartido (`references/navegador.md`). En una unidad con interfaz la prueba visible la hace un agente aparte, el probador, no el líder: los líderes de unidades con interfaz se lanzan con `--sin-navegador-propio`, escriben los specs e2e por CLI y dejan el flujo verificable con datos simulados. El probador solo verifica: no edita código, no commitea, no hace push.

## Cuándo se lanza

- Cuando una unidad con interfaz termina: el líder reporta `PR_ABIERTO` o `LISTO_PARA_PR` con la sección `PARA_EL_PROBADOR` de su informe.
- UNO a la vez por defecto, en cola, y solo después de que `scripts/puerta-carga.sh` abra (como cualquier líder). **Un SEGUNDO probador en paralelo (decisión de Leonardo, 26-nov-2026; todos los modos y repos):** solo si la máquina lo aguanta con margen (RAM libre de al menos 4 GB, swap por debajo de 25 %, carga por debajo del número de núcleos y menos de 3 agentes vivos contando al probador; `puerta-carga.sh` lo decide) Y el arnés ofrece un segundo navegador aislado (otro servidor de Playwright con su propio perfil y carpeta de salida, o un perfil con `--user-data-dir` propio). Cada probador con su candado `navegador-<k>.lock`, su puerto, su build y su `.output` propios; nunca comparte el servidor de otra unidad. Sin ese segundo navegador, sigue uno solo. La máquina manda: en esta máquina (6 núcleos, 8,7 GB) el cuello de botella puede ser la RAM y no el navegador, así que no es el valor por defecto. Mecanismo del segundo navegador: por verificar en cada arnés antes de usarlo. Mientras el probador recorre una unidad, los demás líderes siguen trabajando.
- Antes de lanzarlo, el candado del navegador debe estar libre; el probador toma el candado en su turno y, si otro lo tiene, sondea cada 15 s con tope de 25 min.
- Una unidad sin interfaz no lleva probador: queda la prueba por su superficie real (CLI, `curl`, tests), se declara en el PR y no se inventa un recorrido de pantallas.

## Qué lleva la tarea (todo literal, nada de "mira el repo")

- Checkout y rama de la unidad, y el puerto o el build de verificación (sección siguiente).
- Páginas y criterios: copiados de `PARA_EL_PROBADOR` del informe del líder (URL exacta por página o flujo, cómo entrar con sesión simulada o fixture, qué mirar, criterios de aceptación relacionados y estados vacío, de carga y de error).
- Ruta del archivo de reglas de la corrida (las reglas descubiertas del líder) y ruta de fixtures (`e2e/fixtures/` o la que fije el perfil).
- Ruta del candado del navegador: `~/.cache/orquestar/<corrida>/navegador.lock`.
- Ruta del informe de salida: `verificacion-<unidad>.md` en el scratchpad.
- Viewport móvil, idiomas visibles e idiomas largos del perfil (`viewport_movil`, `idiomas_visibles`, `idiomas_largos`). **Regla permanente (26-nov-2026, decisión de Leonardo): el probador recorre TODOS los idiomas que el repo soporta**, descubiertos del repo (`idiomas_visibles` del perfil; si no lo trae, las carpetas o archivos de traducciones), nunca solo los largos. Pasada de lectura en escritorio de cada pantalla tocada en cada idioma (texto traducido y completo, sin claves crudas ni mezcla de idiomas, formatos de fecha, número y moneda del idioma); los idiomas largos (`idiomas_largos`) además se prueban en 390x600 para desborde en modales, botoneras y formularios. Si el perfil no fija los largos, los dos idiomas más largos que el líder declare. El informe lista idioma por pantalla y qué NO se miró.
- Modelo explícito, y las prohibiciones: no editar código, no ejecutar git que cambie algo, no hacer push, no leer `.env`.

## Lista de comprobación obligatoria del probador (26-nov-2026; modo clásico y modo tablero)

En la corrida tablero-20261126-1039 dos defectos caros (iconos del checklist vacíos por un nombre que no existía en el registro y un OAuth que perdía sus códigos de error) los encontró el revisor y NINGUNO de los probadores. Por eso, además de recorrer la guía, el probador comprueba SIEMPRE, en cada pantalla tocada:
1. **Registros:** todo nombre de icono, clave de traducción, token o clase que usan los componentes tocados existe en su registro (archivo de iconos, diccionarios, tokens). Extráelos con una búsqueda de solo lectura sobre los archivos de la unidad y compáralos con el registro; y mide en pantalla que ningún `svg` de icono quede sin trazo (sin hijos `path`) ni ningún `img` con `naturalWidth` 0.
2. **Flujos de error reales:** provoca cada código o estado de error que la unidad maneja (HTTP 4xx y 5xx, OAuth cancelado o expirado, vacío, tiempo agotado) con el payload que el motor REAL manda según el contrato, no el que usa el e2e (el e2e suele empujar el estado final directo al router y no recorre el camino de error). Si el contrato usa valores en un idioma o formato distinto del diccionario (por ejemplo valores en español del motor frente a claves en inglés), pruébalos todos.
3. **Claves crudas:** barre el texto visible de cada pantalla, en todos los idiomas, con una expresión como `\b[a-z][A-Za-z0-9]*(\.[A-Za-z0-9_]+){2,}\b` y reporta cualquier coincidencia.
4. **Recursos y descargas:** todo QR, imagen o descarga carga de verdad (`naturalWidth` mayor que 0) y lo descargado tiene el contenido esperado (por ejemplo un SVG que empieza por `<svg`, no `{}`).
El informe lista, por pantalla, qué se comprobó de estas cuatro y qué no se pudo.

## Modelo

`opencode-go/deepseek-v4.1-flash:high` en omp y `opencode-go/deepseek-v4.1-flash#high` en opencode (`references/modelo-por-familia.md`). Va explícito en la tarea, siempre. El probador siempre usa `high`: juzgar pantallas no se hace con el peldaño de lectura.

## Un build de producción por unidad, servido con el motor simulado

Si el perfil trae `build_verificacion` (comando y puerto), el probador corre ese build UNA vez por unidad y sirve su salida con el motor simulado, igual que el CI, en vez del servidor de desarrollo: un arranque en frío de desarrollo tarda de 30 a 300 s con la máquina cargada. Levanta sus procesos en background y los apaga por PID al terminar, y deja el puerto libre. Si el perfil no lo trae, usa el servidor de desarrollo con el calentamiento de `references/navegador.md` («Servidor de desarrollo con Vite o Nuxt»).

## Qué devuelve

- Veredicto `PASS` o `DEFECTS` en la primera línea del informe.
- Si hay `DEFECTS`: lista numerada con severidad (alta, media, baja), pantalla, viewport, idioma, pasos exactos, evidencia (texto de consola, anchos medidos, texto visto) y el archivo sospechoso cuando es obvio.
- Qué revisó en cada página, para que el orquestador sepa qué NO quedó cubierto.
- Informe en la ruta fijada (markdown, inglés, sin emojis) y un mensaje final de 6 líneas como máximo con veredicto, conteo por severidad y ruta. El orquestador marca `hitos.sh marcar <corrida> <unidad>:verificador_listo`.

## Qué hace el orquestador con el resultado

- `PASS`: se anota en el informe final; la unidad queda verificada y su PR sigue su curso (CI, revisión, merge autorizado).
- `DEFECTS`: lanza un líder de ARREGLO de esa unidad, un tramo de continuación sobre la misma rama (`references/tramos-y-traspaso.md`) con el informe del probador como entrada: arregla esos defectos, un solo commit y un solo push, y no reabre la ronda de cierre. Después el probador revisa SOLO esos defectos y devuelve `PASS` o los que quedan.
- Un defecto que cambia el alcance de la unidad se escala al usuario; no se arregla por cuenta propia ni se convierte en issue.
- Nadie edita código para "hacer pasar" al probador, ni el probador repite la unidad entera por un arreglo puntual.

## Sin herramienta de navegador

- Si el navegador no está disponible (MCP caído, Chromium de otra versión, host sin navegador), el orquestador declara `BLOQUEO_VERIFICACION` en el informe final y en el PR, con la causa exacta.
- Fallback obligatorio: NO hay. La prueba visible no se reemplaza por E2E, por `curl` ni por capturas de otra pantalla. E2E no sustituye esta verificación y su política depende del tipo de proyecto: prohibido en personales, con selector en comerciales y solo flujos críticos; si el repo ya los tiene, se corren solo los specs afectados.
- El probador saca capturas de las pantallas y estados que toca el cambio, solo cuando aportan evidencia, y las guarda en el scratchpad con su ruta para que el usuario también las mire; se borran al cerrar la corrida (regla E) salvo que el usuario pida conservarlas.
- Omitir la verificación de frontend en silencio es una falta de la skill, igual que saltarse un hook o un agente de cierre. Si el probador no arranca o no devuelve veredicto, se relanza una vez y, si sigue igual, se declara el bloqueo.

## Sin agente probador en el arnés

Si el arnés no tiene `orq-verifier`, se lanza un subagente `general` con las mismas herramientas de navegador y el mismo encargo de esta referencia. Nunca se cae al orquestador: el orquestador no toma el navegador, no recorre pantallas y no llena su contexto con capturas. Si tampoco hay un `general` con navegador, se declara `BLOQUEO_VERIFICACION` según la sección anterior.

Con `--sin-navegador-propio` apagado (lo pide el usuario), el LÍDER de la unidad toma el candado del navegador y hace la prueba él mismo con la sección 6 de la plantilla; sigue siendo un subagente, nunca el orquestador, y el contenido técnico es el mismo de `references/navegador.md`.
