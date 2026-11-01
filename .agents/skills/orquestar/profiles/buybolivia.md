# Perfil: BuyBolivia (soultech-OS)

Se aplica cuando el `origin` del repo contiene `soultech-OS/discover-stc` (frontend o
backend) o el `pwd` cuelga de `~/dev/buybolivia` (incluido `old-buybolivia/`). Completa
lo que descubras en el repo; si el repo dice algo más reciente, gana el
repo y lo avisas. Fuente original: `~/dev/buybolivia/old-buybolivia/leonardo-flow.md` y
los archivos que ese índice cita. Léelo siempre de verdad.

## Fuente de verdad: los documentos de Cristhian (decisión de Leonardo, 19-oct-2026)

**Dónde está el documento índice de BuyBolivia:** `~/dev/buybolivia/old-buybolivia/leonardo-flow.md` (movido el 19-oct-2026 a pedido de Leonardo; ya no está en la raíz del workspace). Donde la skill general diga `leonardo-flow.md`, para BuyBolivia es ese archivo: léelo ahí, completo, antes de lanzar líderes. Trae las secciones «Fuente de verdad», §9.4 y §9.5 con lo que fijan los docs de Cristhian.

Lo que digan los documentos de Cristhian (CTO) manda sobre cualquier regla anterior de este perfil
cuando haya contradicción. Detalle completo y lectura obligatoria: la sección «Fuente de verdad» de
`~/dev/buybolivia/old-buybolivia/leonardo-flow.md`. Resumen operativo para el orquestador y los líderes:
- Repo de docs: `soultech-OS/soultech-marketplace-docs` (privado; Leonardo solo tiene lectura). La
  versión más nueva está en la rama `docs/hexagonal-event-driven-target-2026-10-17` (PR #2 abierto);
  `main` está atrasada. El clon local está en `~/dev/buybolivia/soultech-marketplace-docs/` (rama
  `docs/hexagonal-event-driven-target-2026-10-17`; hazle `git pull` al empezar una corrida y léelo ahí; solo lectura);
  los clones de `soultech-marketplace-web` y `-agents` están al lado. Los documentos viejos del workspace viven en
  `~/dev/buybolivia/old-buybolivia/` (legado: ante contradicción mandan los docs de Cristhian).
  En la Fase 1, además de los documentos de siempre, lee `AGENTS.md`, `README.md`,
  `01-product-vision/00-kickoff-agreement-2026-10-11.md` y `03-roadmap/06-delivery-timeline-2026-27.md`,
  y el documento que especifica el ticket (`BR-`, `NFR-`, `UC-`, `RN-`, `ADR-`) según
  `05-cross-references/01-subagent-dispatch-index.md`.
- Los docs se leen con sus propias reglas: estados *proposed/agreed/implemented/verified*; una fecha es
  objetivo, no hecho; el kickoff manda en decisiones registradas, el código en lo implementado, el
  CI y el despliegue en lo operativo; el más nuevo no gana por serlo.
- El lanzamiento (25-nov-2026, go/no-go 20-nov) va sobre React y Fastify en `discover-stc-*`. La
  reescritura (`soultech-marketplace-web` y `soultech-marketplace-agents`) es condicional y NO es parte
  de ningún ticket de lanzamiento: si un ticket la toca, el líder se detiene y el orquestador pregunta.
- Reglas de trabajo que salen de los docs: toda migración nueva es reversible (sección «Down»); pruebas de
  bypass de seguridad en cambios sensibles; commits sin hacer hasta que pasen la revisión de cumplimiento
  del spec y la de calidad (desde el 27-oct-2026 las cubre el propio líder, contra el spec y con sus pruebas y relectura del diff,
  más la ronda única de `security-auditor` de la compuerta de cierre; el `reviewer` solo si Leonardo lo pide); nombres con
  prefijo de dominio en código nuevo (ADR-0002); decisiones técnicas escritas en el ticket.
- Máximo 2 tickets abiertos por ingeniero (kickoff §2.1). Si Leonardo pide más en una corrida, el
  orquestador lo avisa antes de lanzar, con el costo de tener más de 2 abiertos para Cristhian.

## Personas y flujo

- Usuario: Leonardo (b0nfire, GitHub `leonardoretamal`), dividido entre BuyBolivia y BridgeLATAM.
  **Miro = Ramiro** (`ramirin83`, dueño): negocio, precios, cuentas y la decisión final del
  lanzamiento. **Cristhian** (`lithqube`, CTO desde el 12-oct-2026): revisa los PR en 48 horas y hace
  todo el flujo de `dev` a `main` y producción. **Thom** (`THOMROEDER`, «Tom Roeder» en el git log; en prosa siempre «Thom», nunca «Tom»)
  terminó su handover el 10-oct-2026: ya NO es reviewer ni administra producción. Solicita a Cristhian
  como único reviewer.
- Flujo real (kickoff del 11-oct, §2.1): el ticket lo deja listo Cristhian; Leonardo lo toma (máximo 2
  abiertos), deja una nota corta por día en el ticket, abre el PR, y Cristhian lo revisa.
  Revisión y merge (regla de Leonardo, 28-oct-2026), solo para los PR de una rama a `dev` creados por
  Leonardo: si Cristhian aprueba (review APPROVED de `lithqube` o comentario suyo que diga que está
  aprobado; un comentario que solo dice «sin bloqueos» no cuenta), el PR se puede mergear a `dev`,
  pero SOLO si Leonardo lo autoriza de forma expresa en esa invocación (guardarraíl de la skill); sin
  esa autorización el perfil prepara el comando y no mergea. Si el PR NO tiene la aprobación de Cristhian (incluido el caso de un comentario suyo
  «no aprobar aún» o «sin bloqueos» sin aprobar), no se deja parado ni se rechaza el pedido de mergear: aplica la «Regla S» de `SKILL.md` (selector con
  «Solucionar el problema y mergear», «Reportar a Cristhian» o «No hacer nada»), y la opción que elija Leonardo es su autorización expresa. Antes de mergear: aprobación sobre el SHA
  actual del head, sin CHANGES_REQUESTED sin atender, `mergeStateStatus` limpio y CI en verde si hay.
  Si Cristhian pide cambios (review CHANGES_REQUESTED o comentario), se entra en modo corrección de PR:
  se corrige lo que dijo, se responde punto por punto y se vuelve a pedirle el review (con
  `gh pr edit <n> --add-reviewer lithqube` o la API, solo si Leonardo lo pidió en esa tarea). Los PR de
  `dev` a `main` (los de «paso de dev a main»): Leonardo solo los prepara; Cristhian los repara, los
  mergea y ejecuta producción, y este perfil nunca los mergea ni los repara; solo deja escrito en su
  body que es de Cristhian. **Excepción por orden explícita (regla de Leonardo, 30-oct-2026):** si
  Leonardo ordena de forma explícita, en esa invocación, mergear el PR de `dev` a `main` del backend y/o
  del frontend, el orquestador lo hace y su orden cuenta como autorización expresa; no hace falta otro
  selector ni citar esta prohibición como excusa. Sigue valiendo el resto: orden de release
  (migraciones de producción, luego backend, luego frontend), CI verde del SHA final,
  `mergeStateStatus` limpio, sin `--admin`, sin saltarse el ruleset y sin `--no-verify`; en el informe
  se declara que Cristhian no los había aprobado, si es el caso. Sin esa orden explícita, la
  prohibición de arriba rige.
- Gitflow: ramas desde `dev`, PRs a `dev`, nunca `main`. Rama base: `dev`.
- Producción ya no es de Thom. La administran Cristhian (CTO) y Miro (dueño de las cuentas); quién
  ejecuta las migraciones de producción está por confirmar con Cristhian (kickoff: Supabase PROD solo
  lectura para Cristhian al inicio). Orden de release: migraciones en Supabase PROD, luego backend,
  luego merge del frontend a `main`. Canal con Cristhian: el grupo de WhatsApp del equipo (texto plano,
  español neutro, sin saltos duros). El `Closes #N` cierra el issue al mergear porque la rama por
  defecto de GitHub es `dev` en los dos repos.
- Dos repos git separados (no monorepo): `discover-stc-backend` y
  `discover-stc-frontend`, en `~/dev/buybolivia/old-buybolivia/` (movidos el 19-oct-2026; la raíz `~/dev/buybolivia/` no es repo y trae los clones de docs, web y agents). Si
  un ticket toca ambos, hay un PR por repo y cada bloque dice a cuál
  corresponde. Un `#N` solo linkea dentro del mismo repo: entre repos
  usa `soultech-OS/<repo>#N`. **Un issue de backend cuyo resultado consume el frontend**
  (claves de `tr()`, errores traducidos, parámetros del cliente) se resuelve con su PR de
  frontend en el mismo ticket (`SKILL.md`, «Un ticket incluye lo que el OTRO repo necesite
  para funcionar»): `Closes #N` en el PR de backend y `Refs soultech-OS/discover-stc-backend#N`
  en el de frontend. Antes de lanzar, `grep` de solo lectura en `discover-stc-frontend/src`
  y `src/locales`.
- Cristhian dijo el 19-oct que mergea a `dev` sin supervisión (y Thom empujaba commits directos). En el
  chequeo de choques revisa siempre `git log origin/dev` además de los PRs abiertos.

## Ramas, commits y PR

- Prefijos: `feat/`, `fix/`, `docs/`, `chore/`, `plan/`. Rama:
  `<prefijo>/<slug>-issue-<n>`.
- Conventional Commits en español (`feat:`, `fix:`, `docs:`, `chore:`,
  `refactor:`, `test:`, `perf:`, `style:`, `ci:`). Nunca `WIP`/`temp`,
  nunca `Co-authored-by`, nunca "Generated with Claude Code". Nunca merge
  commits salvo el encadenado local de la Fase 5 de la skill.
- Título del PR termina en `(Issue #N)`. En el body: `Closes #N` (solo si
  el PR cierra el issue completo; si es avance parcial, dilo y no pongas
  Closes) y `Refs` cuando aplique, siempre en inglés, no excluyentes.
  `Refs` nunca cierra nada.
- El body va en **primera persona de Leonardo** ("corregí", "implementé",
  "verifiqué"), nunca "el agente" ni "Claude". Usa el template real
  `.github/PULL_REQUEST_TEMPLATE.md` de cada repo, sin comentarios de
  guía, conciso. Agrega una línea de i18n si hubo, una nota para Cristhian si
  necesita contexto, y "Known gaps / follow-ups" solo con issues que ya
  existan por su número real.
- Labels: solo los reales, nunca vacíos (lista vigente en «Caché de descubrimiento y
  riesgo»; verifica con `gh label list`). Bug de QA: `bug`. Feature: `enhancement`.
- No documentes en el PR la pasada de skills ni el build de producción.
- n8n (cambio del 19-oct-2026, decisión de Leonardo: los docs de Cristhian mandan): ya NO está prohibido. Los docs lo listan
  como infraestructura viva y abren B-n8n-1 a B-n8n-4 (antes regla de Thom del 5-oct; Thom ya no está). Antes de tocar una
  automatización, el líder confirma cuál es el patrón real del código (WhatsApp por Kapso y correos por Resend salen directo
  del backend; los workflows de `discover-stc-backend/n8n/` siguen en el repo) y, si el ticket obliga a elegir entre los dos, avisa
  al orquestador, que pregunta a Cristhian. Nunca valores ni secretos de `N8N_*` en tickets, PR ni documentos.
- Kapso y Meta (regla de Leonardo, 5-oct-2026): por CLI, API o MCP de Kapso con la key del
  `.env` del API (extraída sin imprimirla NI guardarla); detalle y lección del HTTP 402 en
  `old-buybolivia/infraestructura.md`, «Kapso y Meta por CLI y API». Primero solo lectura; crear o borrar
  solo con autorización de Leonardo, tocando solo lo propio y borrando las pruebas por su nombre exacto. Los errores
  van al orquestador y de ahí a Leonardo con código y subcódigo exactos, sin reintentos en
  bucle. Los pasos de terceros se entregan como texto listo para el grupo de WhatsApp del equipo (párrafos de una
  línea, sin blockquote; Discord era el canal de Thom). Saldo y facturación solo en el informe al usuario, nunca en un PR,
  issue ni bitácora.
- Follow-ups y hallazgos (regla del 19-oct-2026, por el índice de despacho de los docs de Cristhian; reemplaza la del
  2-oct): el líder NO cambia archivos fuera del alcance del ticket ni crea issues por su cuenta. Lo que está dentro del
  alcance se resuelve en el mismo ticket, rama y PR, con evidencia en el body (Resumen, primera persona) y en la bitácora.
  Lo que queda fuera se reporta al orquestador (qué, archivo y línea, gravedad); el orquestador avisa a Leonardo en el chat
  y lo deja en «Known gaps / follow-ups» del PR y en un comentario del ticket para que Cristhian decida si abre un ticket
  nuevo (él deja los tickets listos). Solo lo MUY CRÍTICO se pregunta con selector. Si el reviewer dijo explícito «not
  requesting a change», no se toca. **Matiz (regla de Leonardo, 30-oct-2026, `SKILL.md`, «Refuerzo: los Known gaps tienen lista
  cerrada»):** «fuera del alcance» NO es «de otro archivo». Un defecto de la misma clase que lo que el ticket arregla (mismo
  patrón, texto, función o caso hermano, en cualquier archivo) y que se resuelve en unos 15 min sin decisión ajena se
  arregla en el mismo PR; solo va a «Known gaps» lo que cae en los seis motivos de la lista cerrada, cada ítem con su motivo
  y su conteo si es trabajo grande. No se crean issues por esto; Cristhian ve los gaps reales en el body del PR.

## Idioma y tono

Español neutro latinoamericano. Cero voseo (vos, tenés, podés, acá,
avisame, decime, dejame, mostrame, fijate, dale, che). El patrón que más
se cuela es imperativo + enclítico ("-ame"/"-ime"). Revisa palabra por
palabra tu texto antes de entregarlo. Cero emojis: íconos reales del set
`IC`/SVG de `uix-revamp-pilot/ui.tsx`. La guía de prueba y el resumen no
técnico van impersonales ("iniciar sesión con la cuenta de prueba"), no
en segunda persona. Nunca uses blockquote `>` en texto que el usuario va a
copiar; usa bloque de código.

## i18n (en TODO ticket que toque texto visible)

Idiomas del repo: español (`es`, clave base y locale de fechas `es-BO`) más `en`, `fr`, `de`
y `pt`, o sea 5 contando el español (`LANGS` en `discover-stc-frontend/src/lib/i18n.tsx`;
los archivos viven en `discover-stc-frontend/src/locales/`). Para las pruebas de layout en
móvil (modales, botoneras, formularios), los idiomas de texto más largo son el alemán (`de`)
y el francés (`fr`). Todo texto visible por `tr()`, con la clave en español neutro. Cada clave
nueva o cambiada va en `discover-stc-frontend/src/locales/{en,fr,de,pt}.json`
con las mismas claves en todos y sin valores idénticos al español (salvo
nombres propios, "Admin", "Total"). Backend con errores visibles: sigue el
patrón de traducción de errores que el repo ya tiene. Contenido dinámico o
prepoblado en masa: lee antes la memoria `project_i18n_panel_locales_prepopulation`
(la caché `content_translations` puede devolver inglés). Verificación con
Playwright cambiando el idioma en CADA vista tocada, escritorio y móvil,
y reporta qué vistas e idiomas se verificaron. Si el ticket no tiene
superficie de texto, decláralo explícito.

## Diseño y estándares (lectura obligatoria)

Lee `old-buybolivia/design.md`, `old-buybolivia/estandares-ux.md`, `old-buybolivia/estandares-backend.md`, `old-buybolivia/stack-tecnico.md`,
`old-buybolivia/contribuciones.md`, `old-buybolivia/infraestructura.md`, `old-buybolivia/start-app.md`. Conviven dos
sistemas: el base (`tokens.css` + `ui.tsx`, Space Grotesk/Lora) y el
rebranding acotado a `.bb-panel` (negocio) y `.bb-cuenta` (viajero), con
Outfit + Figtree y sin Tailwind. Referencia visual externa: similar, no
idéntica; mandan los tokens del repo. Convenciones técnicas de los docs de Cristhian (tope de líneas, transacciones, sin fallback a mocks, secretos con `REPLACE_ME`, etc.): `old-buybolivia/leonardo-flow.md` §9.5. Gates: español neutro y cero emojis; los
criterios genéricos de interfaz (mobile-first, loading visible, cursor según estado
real) viven en la plantilla del líder y en `references/compuerta.md`. Backend: validación
estricta de entrada, errores seguros, paginación, sin `any`, sin `as`
para silenciar el compilador.

## Servicios locales (los levanta el orquestador, no el usuario)

Siempre los TRES, sobre `dev`, aunque el ticket parezca no necesitarlos:

1. Frontend: `discover-stc-frontend`, `npm run dev`, puerto 5174.
2. Backend API: `discover-stc-backend/api`, `npm run dev`, puerto 3000.
3. Agentes: `discover-stc-backend/agents`, `source .venv/bin/activate`
   y `uvicorn server:app --reload --port 8001`.

Antes de levantar cada uno, `curl -sf http://localhost:3000/health` y
`curl -sf http://localhost:8001/docs`. Lánzalos en background, desacoplados
(subshell con `&`, sin `sleep` fijo, y `curl` de verificación aparte).
Si el #3 no puede levantarse por falta de `.env` (secretos que administra Cristhian),
decláralo como bloqueo, no lo omitas en silencio. El `.env` del frontend
es `.env.local` (verifica con `ls .env*`).

**Varios tickets de frontend en paralelo (máximo 2 abiertos en total, kickoff §2.1;
más de 2 solo con confirmación explícita de Leonardo por selector):** el backend y los agentes se comparten (mismos `:3000` y
`:8001`, sobre `dev`). El primer ticket usa el Vite del checkout principal
(`:5174`); cada ticket adicional, en su worktree, necesita su propio Vite en
un puerto distinto y sin repetir (`npx vite --port 5175`, luego 5176, 5177 y
así), porque su código es distinto al del checkout principal, y el proxy
fijo a 3000 se mantiene. Verifica que el backend
acepte ese origen (CORS); si no lo acepta, decláralo como `BLOQUEO`, no lo
rodees. Si un ticket escribe backend real (no mockeado) y otro también
puede tocar backend, cada ticket adicional usa SU PROPIO worktree de
`discover-stc-backend`, y solo se comparten los procesos que corren.

**Frontend pareado con un backend sin mergear:** no se checkoutea esa
rama. Se lee el contrato real en el PR del backend, se construye contra
él, se cubre con tests mockeados (`vitest`) y se documenta en el PR que
falta la verificación de punta a punta. Para ver el camino de éxito en
vivo, se intercepta `window.fetch` solo en la pestaña de Playwright con
`browser_evaluate` (memoria `reference_mock_backend_fetch_playwright`) y se
restaura después.

## Prueba en la app (Playwright MCP)

- Consola admin (regla de Leonardo, 30-oct-2026): NO está en `/admin` (da 404 a propósito). Para probarla se entra por
  `https://dev.buybolivia.org/ops-kb8mlk0mt4qvvanwlbl3/` y, en local, con el mismo camino sobre el Vite de la unidad
  (`http://localhost:<puerto>/ops-kb8mlk0mt4qvvanwlbl3/`; es el `POR_DEFECTO` de `src/modules/admin/base.ts`, salvo que el `.env`
  defina `VITE_ADMIN_PATH`). Hace falta una cuenta con rol admin (allowlist `admin_users`): si la de prueba no lo es, se declara
  como bloqueo concreto, no como «ruta no adivinable». Esta ruta NUNCA va en un PR, un issue ni un comentario de GitHub; solo en
  chat, memoria y los prompts de los líderes.
- Login en `/sign-in`. Las credenciales de la cuenta de prueba viven SOLO
  en la memoria del usuario (`reference_mcp_test_account`); nunca las
  copies a archivos, PRs ni a este perfil. Teléfono de prueba autorizado:
  +56927546301.
- Móvil, capturas, borrado de capturas y cierre del navegador: plantilla del líder, sección 6
  «Prueba en la app», y `references/navegador.md` («Viewport», «Desborde en móvil»,
  «Capturas y limpieza»). Específico de BuyBolivia: se considera DISEÑO visual también la
  comparación con Lovable; usa `fullPage: true` cuando aplique, con `filename` de ruta
  absoluta en `~/.cache/playwright-mcp/`; i18n por idioma = leer el texto de cada vista
  tocada, con captura solo si un texto largo (`de`, `fr`) puede romper el layout; declara
  en el reporte en qué verificaciones no hubo captura y por qué; espera la hidratación
  real, no un `sleep` fijo.
- Navegador compartido en fila (`references/navegador.md`): servidor `playwright`, con su
  perfil y su carpeta de salida. El login de la app se hace una vez; el de Lovable vive en ese
  perfil, y el ticket que lo necesite lo recibe en su turno.
- Correo de prueba: Maildrop (`https://maildrop.cc/`, ingresando el nombre del buzón), salvo
  que el repo traiga su propio buzón de prueba (Fase 1, punto 6b, que tiene prioridad). El
  respaldo con Yopmail, el «NO VERIFICADO» y el captcha: `references/navegador.md`, «Correo de
  prueba y CAPTCHA», y `references/captcha.md`. Verifica el correo real y sigue el flujo entero
  por la app; nunca "se envió".
- No pruebes lo que dependa de una migración hasta que esté aplicada en dev: la aplica el
  orquestador (`MIGRACION_APLICADA`, ver la sección Migraciones) o, si el ejecutor no puede, la confirma el usuario.

## Migraciones (dev semiautomático desde el 6-oct-2026; producción por el orquestador con selector desde el 29-oct-2026)

Modo SEMIAUTOMÁTICO fijado por este perfil: el usuario NO aplica migraciones a mano (flujo,
bloqueantes, informe final y nota del PR: `references/migraciones-y-ci.md`, sección 1.2).
- Las migraciones viven en `discover-stc-backend/supabase/migrations/`: siguiente número libre REAL
  con `ls`, y revalida contra `origin/dev` justo antes del PR (Cristhian también agrega). Toda migración nueva es
  reversible: lleva su sección «Down» (plan de rollback de los docs de Cristhian, 04-launch-plan/04-rollback-plan.md). Las hasta
  la 125 se aplicaron a mano y no se reaplican.
- Los líderes y los agentes de cierre NUNCA aplican nada: el líder termina con `ESPERANDO_MIGRACION`
  y el ORQUESTADOR la aplica en dev con `node ~/.claude/skills/orquestar/scripts/aplicar-migracion-dev.mjs --perfil buybolivia ...`,
  y responde `MIGRACION_APLICADA` (o `MIGRACION_NO_APLICADA` con el motivo). Producción: ya no es de Thom
  desde el 10-oct-2026 (la administran Cristhian y Miro). **Desde el 29-oct-2026 (decisión de Leonardo, dueño de `AGENTS.md`) el
  ORQUESTADOR también puede aplicar migraciones en producción**, solo con `scripts/aplicar-migracion-prod.mjs` y el protocolo de `references/migraciones-y-ci.md`,
  sección 1.3: selector con la lista exacta, `--confirmo <código del dry-run>`, `--respaldo-ok` declarado por Leonardo, nunca en modo autónomo,
  nunca un líder. Sin el archivo de token de producción, producción sigue 100 % manual y vale el bloque «Migraciones para producción» del informe.
  Por defecto NO se aplica con el script la 147 (datos del Sello Discover, «la ejecuta @lithqube» según el issue de producción): solo con orden expresa de Leonardo en esa corrida (el 29-oct-2026 la ordenó y
  se aplicó, con 0 filas afectadas y la tabla de respaldo vacía). Tampoco todo lo que no sea una migración SQL (despliegues, variables, contenedores: desde el 30-oct-2026 el despliegue del backend de producción es AUTOMÁTICO: el workflow `deploy-prod.yml` corre al hacer push o merge a `main` y despliega solo el código, así que las migraciones de producción se aplican ANTES de mergear a `main`;
  el merge de `dev` a `main` del frontend también publica `buybolivia.org` por su workflow; variables y contenedores siguen siendo de Cristhian). `fueraDeBase: [65]` en el perfil: la 065 (`site_enabled`) estaba bajo la línea base pero
  NO aplicada en producción (comprobado por comparación de esquema el 29-oct-2026) y se aplicó ese día; la comparación dev contra producción es la prueba de la línea base, no un supuesto.
- Credencial de producción: otro token personal de Supabase, distinto del de dev, con permisos Project (lectura) y Database (SQL con escritura), en `~/.config/orquestar/buybolivia-prod.env` (variable `SUPABASE_PROD_ACCESS_TOKEN`, permisos 600,
  vence el **2027-01-27**, 90 días desde el 29-oct-2026), que se crea con `! ~/.claude/skills/orquestar/scripts/configurar-credencial-prod.sh token 90`. Un solo token sirve para leer y escribir; las lecturas del script van siempre por el endpoint de solo lectura
  de Supabase. El bloque `produccion` de `buybolivia.migraciones.json` fija `lineaBaseHasta: 136` (hasta la 125 por historia; la 126 a la 136 se verificaron en producción con consultas de solo lectura el 29-oct-2026; la 137 en adelante se registran en la tabla de control al aplicarse),
  `ramaFuente: origin/dev` (el archivo debe ser el versionado ahí; `git fetch` antes), `exigirRespaldo: true` y el timeout. Verificado el 29-oct-2026 contra producción real (solo lectura): `--check` `CONEXION_OK` (proyecto `soultech-dev`, eu-central-1), el estado de la 137 a la 153 es «ninguna aplicada»
  (el paso 2 del issue #251 da todo `false`) y las compuertas de escritura rechazan sin confirmación, sin respaldo, con otras banderas, en modo autónomo y sin token. Primera escritura real el 29-oct-2026 (prueba con tablas de juguete, autorizada por Leonardo con respaldo declarado): crear, borrar con `--allow-destructive`, una migración que falla a medias (se revirtió entera) y la limpieza de las filas de prueba; producción quedó sin residuos (la tabla de control `public.orquestar_migraciones` existe y está vacía). El mensaje «NO se pudo verificar la fila de control» de una migración que borra su propia fila es esperado. Proyecto de producción por ref (no por nombre): `prodRef`
  del JSON; en el panel de Supabase se llama `soultech-dev` (memoria `reference_supabase_project_names_28oct`).
- Credencial: TOKEN PERSONAL de Supabase (`driver management-api`) en `~/.config/orquestar/buybolivia-dev.env`,
  permisos 600, que vence el **2027-01-04**. Los `.env` del repo no sirven (la llave de servicio no
  ejecuta DDL y `DATABASE_URL` es de la base retirada). La contraseña de la base de dev es
  compartida con otros devs y NO se cambia (por eso se usa el token personal). Verificado el 28-oct-2026 con `GET /v1/projects`
  (solo lectura): el token solo ve el proyecto de dev, el de producción NO aparece; aun así el script solo usa el proyecto de
  dev de `profiles/buybolivia.migraciones.json` y rechaza por código cualquier mención del de producción.
- Se crea y renueva con `! ~/.claude/skills/orquestar/scripts/configurar-credencial-dev.sh token 90`
  (token nuevo en la página de tokens de Supabase; nada pasa por el chat). Si el usuario pega un
  token en un comando o en el chat, hay que decirle que lo revoque en el acto.
- Tabla de control en la base de dev: `public.orquestar_migraciones` (con RLS, sin acceso para
  anon ni authenticated).
- Informe final y PR: ver 1.2, puntos 7 y 8; el destinatario del bloque de producción es Cristhian
  (CTO), que lo coordina con Miro.

## Variables de entorno (van a Cristhian por el usuario, nunca por el repo)

Ver `SKILL.md`, Fase 7, y `references/env-example.md`. Destinatario: Cristhian (CTO) por un canal
privado (ver «Personas y flujo»); Thom ya no recibe nada. Nunca en issues, PR ni documentos. `.env.example` canónico: `discover-stc-backend/api/.env.example`
(`api/env.example` sin punto es una copia vieja, no se toca); también
`discover-stc-backend/agents/.env.example`. `discover-stc-frontend/.env.example` hoy NO existe:
el orquestador pregunta en la Fase 2 si crearlo.

## Verificación técnica y build

Sin ESLint/Prettier: el gate real es TypeScript strict. `npx tsc --noEmit` en
`discover-stc-frontend` y en `discover-stc-backend/api`, y `npx vitest run` si hay tests. Política
de build y borrado de `dist/`: plantilla del líder, sección 5, paso 3 (aquí ningún gancho lo
corre, así que va UNA vez al final).

## Caché de descubrimiento y rutas críticas (reglas de tiempo C y D; llenada el 8-oct-2026)

Medido en la corrida del 8-oct-2026 (backend #4, #30, #35, #38, #39, #40, #46, #50). Si la huella de cada checkout
coincide con la guardada, reutiliza esto sin redescubrir; los documentos obligatorios (`old-buybolivia/leonardo-flow.md` y los que cita)
se leen completos igual en cada corrida.
- Huella (`scripts/huella-descubrimiento.sh`, 8-oct-2026): discover-stc-backend `d29ea2910a9712057d29607291743e45` (6
  archivos), discover-stc-frontend `e0e4af6b58057a9437a5e05c80b10f04` (3 archivos).
- `ci_minutos`: no aplica HOY (19-oct-2026; cambia cuando aterricen backend #93 y #92 y haya un `ci.yml` en cada
  repo: vuelve a medir y a leer `gh pr checks`). Los PR de los dos repos NO disparan ningún check de GitHub (`gh pr checks`: «no checks
  reported»); el único workflow, `deploy-dev.yml`, corre al hacer push a `dev` y DESPLIEGA al servidor de dev (tardó
  menos de 2 minutos, 8-oct). Por eso mergear a `dev` es desplegar a dev; los líderes terminan en `PR_ABIERTO` sin esperar CI.
- `tiempos_tramo` (regla Q de `SKILL.md`; medidos el 26-oct-2026 en UNA corrida de 3 unidades con 2 issues cada una, backend y frontend, con
  migración; son estimaciones, no medianas firmes; actualízalas al cerrar cada corrida): lectura y línea base 11 a 35 min (mediana 11);
  código y pruebas 40 a 60 en las grandes (matriz de roles en 172 rutas) y 15 a 25 en las chicas; integración previa y ronda única 6 a 26
  (medido con la regla de los 3 agentes de entonces: la ronda tardaba 6 a 9 min y el tester de una unidad grande llegó a 18; desde el
  27-oct-2026 solo corre `security-auditor`, así que la ronda debería acortarse; vuelve a medir); prueba en la app 11 a 19; textos del PR,
  compuerta y apertura 6 a 8. Tiempo total de la corrida: 2 h 23 min (unidades de 71, 71 y 126 min). Fila de infra y navegador: casi cero
  espera real; el cuello fue la unidad más grande y que la última esperaba a las otras para integrar.
- Corrida de corrección de PR del 27-oct-2026 (4 unidades: BE #103, BE #102, FE nuevo #263, FE #257+#256+BE #101; 1 h 13 min en total; huellas sin cambios, caché válida): lectura y línea base 11 a 20 min; código y pruebas 15 a 30; ronda única de `security-auditor` 3 a 5 min por unidad (solo ese agente); prueba en la app 11 y 12 min; textos, compuerta y publicación 5 a 10. Unidad más larga: la de 3 PR con navegador (62 min). Navegador sin espera real (se pidió en orden). Lecciones: (1) las ramas de BE #103 y FE #257 estaban APILADAS sobre las de BE #102/#101 y FE #256: quien termina primero lanza su ronda (`SIN_CADENA`) y integra después con merge local sin ronda nueva; el `bitacora.md` de la rama última se anexa con líneas «Cambios de la revisión» en las entradas existentes. (2) Docker no estaba en esta WSL (hay que activar la integración de Docker Desktop; BridgeLATAM levanta ~10 contenedores solos al encender Docker y se apagan con `docker stop`, sin borrar). (3) Un commit ajeno traído por merge local (p. ej. de la rama de Ramiro) puede traer `Co-Authored-By: Claude`: se integra con `git merge --squash` y commit propio. (4) PostgREST corta cada respuesta en 1.000 filas aunque se pida `limit=5000`: lecturas con tope fijo son defecto de la misma clase. (5) El API de dev para las pruebas se levanta desde un worktree de `origin/dev` (`CORS_ORIGINS` con :5174 a :5176, `PORT=3000`), porque los checkouts principales suelen estar en ramas de PR.
- Ganchos de git: ninguno en los dos repos (sin lefthook ni husky). El build de producción NO lo corre ningún gancho: se
  hace UNA vez al final (`npm run build` en `api/` y en el frontend, por `pesado.sh`) y se borra `dist/`.
- Pruebas: backend con vitest (`cd api && npx vitest run`, ~140 archivos; suite completa en tickets de seguridad o
  autorización); frontend con `npm run typecheck`, `npm run test` (atlas-test), `npm run test:pilot` y vitest de
  `src/locales` y `src/services`. Sin ESLint ni Prettier.
- Migraciones: modo SEMIAUTOMÁTICO (`aplicar-migracion-dev.mjs --perfil buybolivia --repo discover-stc-backend --check`
  dio `CONEXION_OK`). Varias unidades que cambian backend: cada una con worktree de frontend y de
  backend, su API (`PORT=3001 CORS_ORIGINS=http://localhost:5175`) y su Vite
  (`PORT=5175 VITE_API_BASE_URL=http://localhost:3001/api`; la URL DEBE terminar en `/api`); como
  todas escriben al final de `src/locales/*.json`, se encadenan con `git merge`
  local (regla J de `SKILL.md` y Fase 5, punto 0) cuando hay solape de archivo; la bitácora ya no choca porque la anexa el
  orquestador en el último PR (regla O), así que `bitacora.md` no cuenta como solape. `--repo` de `aplicar-migracion-dev.mjs` es una RUTA: para una
  migración en un worktree se pasa la ruta del worktree de backend.
- Labels reales: bug, documentation, duplicate, enhancement, good first issue, help wanted, invalid, question, wontfix,
  priority: high, priority: low. El frontend además tiene `needs:CEO` (decisiones de Ramiro). Los PR llevan `--assignee leonardoretamal --reviewer lithqube`
  (Cristhian; verificado el 19-oct-2026 que es admin del repo).
  Sin protección de rama en `dev` (el merge no exige checks ni aprobaciones).
- Servicios locales: tras reiniciar el PC no corre nada; el orquestador levanta API (:3000), agentes (:8001), Vite
  (:5174) y el servicio de `remove-ai-marks` (`cd ~/.local/share/watermarks-remover && make serve`, :8765).
- Texto de pago: en dev está definido un texto propio de instrucciones de pago (override del entorno); se traduce con la
  traducción de contenido, no con los textos fijos por idioma.

Rutas críticas (`security-auditor` corre SIEMPRE en toda unidad, SKILL.md «Compuerta de cierre»; estas rutas solo le
dicen al orquestador dónde revisar el diff a fondo): autenticación y sesión, permisos y roles, RLS o políticas de Supabase,
migraciones SQL (`supabase/migrations`), pagos o facturación, exportaciones y borrado de datos personales, y cualquier
endpoint público nuevo de `discover-stc-backend/api`. Confirma estas rutas con la primera corrida.

## Skills de cierre

- `/clean-user-facing-text`: cada em dash de texto visible se reemplaza
  por puntuación contextual, nunca un guion simple. Con i18n, todos los idiomas del repo.
- `/remove-ai-marks`: arranque, health check e inspección según la plantilla del
  líder (sección 5, paso 2) y `references/herramientas-de-cierre.md`. Falso positivo
  conocido en este repo: el BOM
  `U+FEFF` de los CSV exportados de `huespedes.tsx` y `PilotNegocioPage.tsx`
  es intencional.

## Cierre

Los 4 entregables de la Fase 6 de la skill. Con choque contra Cristhian, Thom u otra
persona, agrega la sección «Comentario para el grupo» (corto, nombre en prosa,
qué archivos solapan y qué se necesita, en bloque de código, para el grupo de WhatsApp del equipo).
