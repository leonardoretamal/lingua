# Herramienta de prueba en navegador (la del repo, no una fija)

Toda prueba de UI o de flujo se hace con la herramienta que ese repo use de
verdad. Se descubre así:

1. Lo que digan `leonardo-flow.md`, `AGENTS.md` o `CLAUDE.md`.
2. Qué herramientas tiene realmente esta sesión: `ToolSearch` de
   `playwright` y `chrome-devtools`, que aparecen como
   `mcp__playwright__*` o `mcp__chrome-devtools__*`.

La herramienta de cada repo la dice su perfil (`profiles/<repo>.md`) o sus
docs: confírmala con `ToolSearch`, no la asumas.

- El nombre de la herramienta se pasa al subagente en
  `{{herramienta_navegador}}`.
- Si el repo no tiene ninguna disponible, decláralo en la Fase 2 y pregunta
  al usuario con `AskUserQuestion`.
- Si el ticket no tiene superficie de UI (backend puro, CLI, migración), la
  prueba se hace por su superficie real (`curl` a los endpoints, scripts de
  humo del repo, tests) y se declara qué se probó.
- La señal de turno se llama `GO_PLAYWRIGHT` aunque el repo use otra
  herramienta.

## Un solo navegador, compartido, en fila (regla del usuario, 25-sep-2026)

Regla vigente por defecto: **nunca se abren varios navegadores a la vez** (la máquina del
usuario se congelaba con 3 o 4 Chromium). Se usa UN único servidor de navegador y los líderes
hacen fila, uno a la vez. Como el usuario cambia de PC, esto sale de lo medido en la Fase 0
(paso 0b): si el perfil del repo o el usuario permiten más servidores, se reparten líderes entre
ellos con su perfil y carpeta propios.

- **Servidor único:** `playwright` (en opencode, herramientas `playwright_browser_*`; salida
  `~/.cache/playwright-mcp`). Aunque la sesión exponga varios servidores, usa solo ese: los
  servidores `playwright-2` y `playwright-3` ya no existen; no los
  registres ni los uses, y si un doc viejo los menciona, ignóralo. El `{{herramienta_navegador}}`
  de cada líder es siempre ese servidor con su carpeta de salida.
- Si algún día el usuario pide registrar el servidor: `--output-dir ~/.cache/playwright-mcp
  --user-data-dir <ruta propia>`; sin `--user-data-dir` el perfil es temporal y se pierden los
  logins al cerrar (con perfil temporal, el líder inicia sesión otra vez tras `browser_close`). No
  registres servidores adicionales salvo pedido explícito del usuario.
- **Fila estricta:** `GO_PLAYWRIGHT` se concede a **un solo líder por turno**. El resto espera.
  Cuando el líder activo termina de probar, borra sus capturas y logs, cierra el navegador con
  `browser_close` y manda una línea `NAVEGADOR_LIBRE <su nombre>`; recién entonces el
  orquestador concede `GO_PLAYWRIGHT` al siguiente según la regla A de `SKILL.md` (primero quien
  ya está listo). Quien necesite volver a probar pide turno con `NAVEGADOR_PEDIDO <su nombre>` y
  el orquestador lo ubica en la fila con ese mismo criterio.
- Si hay más de un líder con UI, dilo: la fila es el cuello de botella real, no lo ocultes, y
  reporta cuántos esperan turno. Un ticket con migración manual sin confirmar
  (`ESPERANDO_MIGRACION` sin `MIGRACION_APLICADA`) no recibe `GO_PLAYWRIGHT`.

## Viewport: ir a móvil y volver al tamaño nativo (regla del usuario, 2-oct-2026)

Principio: la regla NO depende de la resolución de ningún equipo (cada pantalla, escalado y ventana de
Chrome es distinta), así que nunca se escribe ni se calcula a mano el tamaño al que "se vuelve": se
vuelve dejando que el navegador abra la ventana a su tamaño nativo. Volver con `browser_resize` a una
medida (fija o tomada del inicio) es poco fiable (incluso un valor medido al inicio engaña: la barra
de aviso de automatización del primer arranque resta alto), y quitar la emulación por CDP con otra sesión
(`Emulation.clearDeviceMetricsOverride`) tampoco restaura: Playwright mantiene su propio override.

Método (el único válido). El viewport móvil por defecto es **390x600** para cualquier repo con
interfaz; el perfil del repo puede sobreescribirlo. La prueba móvil es obligatoria en todo ticket con UI.
1. **La verificación móvil (`browser_resize` a 390x600) va SIEMPRE al final de la sesión de navegador**, después
   de toda la prueba de escritorio. Así no hay que volver a escritorio con un resize.
2. **Al terminar lo móvil, vuelve a la normalidad con `browser_close`.** Cerrar la página descarta el
   viewport emulado; la próxima apertura (`browser_navigate`) trae el tamaño nativo de la ventana, sea el
   que sea. Si todavía necesitas más pruebas de escritorio después de lo móvil (por ejemplo un re-test tras
   un arreglo), haz `browser_close` y `browser_navigate` de nuevo (la sesión de la app se conserva con el
   perfil persistente; si no, inicia sesión otra vez) en vez de redimensionar.
3. **No uses `browser_resize` para "restaurar"** (ni a un número fijo, ni a lo medido antes, ni a nada
   calculado). `browser_resize` solo se usa para ir a móvil.
4. Si por una razón excepcional el navegador debe quedar abierto un rato en escritorio (captcha, login o un
   paso manual del usuario) tras haber pasado por móvil: `browser_close` y reábrelo con la URL en la que
   estabas, sin redimensionar.
5. Para el reporte, opcional: tras reabrir, `browser_evaluate` con
   `() => ({ iw: innerWidth, ih: innerHeight, ow: outerWidth, oh: outerHeight })` y declarar que `iw` coincide
   con `ow` (sin recortes laterales). No hace falta compararlo con nada medido antes.

## Desborde en móvil, sin capturas (regla del usuario, 7-oct-2026)

Cuando el viewport está en móvil (390x600), antes de volver con `browser_close`, en CADA vista tocada
(y con cada modal abierto) corre este `browser_evaluate`, que NO requiere captura ni snapshot:

```js
() => {
  const iw = window.innerWidth;
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const d = e => { const r = e.getBoundingClientRect(); return { tag: e.tagName, texto: (e.innerText || e.value || '').trim().slice(0, 40), izq: Math.round(r.left), der: Math.round(r.right) }; };
  const ctl = [...document.querySelectorAll('button, a[href], [role=button], input, select, textarea')].filter(vis);
  const modales = [...document.querySelectorAll('[role=dialog], [aria-modal=true], dialog[open]')].filter(vis);
  const botonesFuera = ctl.filter(e => { const r = e.getBoundingClientRect(); return r.right > iw + 1 || r.left < -1; });
  const cortadosEnModal = modales.flatMap(m => { const mr = m.getBoundingClientRect(); return ctl.filter(b => m.contains(b)).filter(b => { const r = b.getBoundingClientRect(); return r.right > mr.right + 1 || r.left < mr.left - 1; }); });
  return { scrollWidth: document.documentElement.scrollWidth, innerWidth: iw, desborde: document.documentElement.scrollWidth > iw, botonesFuera: botonesFuera.slice(0, 10).map(d), cortadosEnModal: cortadosEnModal.slice(0, 10).map(d) };
}
```

Pasa solo si `desborde` es `false` y las dos listas vienen vacías. Un control dentro de un contenedor con
scroll horizontal intencional (carrusel, tabla ancha con `overflow-x: auto`) puede salir como falso positivo:
confírmalo leyendo el contenedor y decláralo. Cualquier otro resultado es un defecto del ticket que se arregla
(la acción envuelve o se apila, el contenedor deja de forzar ancho), no una nota.

**Modales, botoneras y formularios en móvil: con el idioma de texto más largo del repo.** Los textos cortos del
español no revelan el desborde: se prueban cambiando al idioma más largo (en estos repos, alemán y francés; el
perfil del repo lo dice) y se corre el `browser_evaluate` de arriba con el modal abierto en ese idioma. Las
acciones de un modal (Cancelar, Guardar, Confirmar) deben envolver o apilarse en pantallas angostas: nunca
salirse del modal ni quedar cortadas (defecto real: Cancelar cortado en un modal en alemán, que la prueba no vio
por probar solo en español). Si hace falta mostrar el defecto o su arreglo, esa verificación SÍ lleva captura (hay
algo específico que mostrar); la comprobación de rutina no.

## Guion de verificación rápida: SOLO si el ticket no toca interfaz (regla M, 8-oct-2026)

**Cuándo sí y cuándo no (condición del usuario).** El guion es para tickets que NO cambian la interfaz pero cuyo efecto se
ve en pantallas que ya existen: un cambio de backend, de textos que llegan del servidor o de reglas de negocio. Ahí
reemplaza decenas de clics y lecturas sueltas por UNA ejecución que recorre los idiomas, lee el texto y mide el desborde
móvil. **Si el ticket SÍ toca interfaz** (componente, estilo, flujo, pantalla o selector nuevos o cambiados), el guion NO sustituye
la verificación completa de lo que se hizo: recorrer el flujo real, interactuar con lo nuevo, comprobar estados de carga,
vacío y error, capturas cuando es diseño, y el móvil con el idioma más largo. En ese caso el guion solo puede
complementarla (por ejemplo para barrer los idiomas de una pantalla que ya recorriste a mano). El navegador sigue siendo un
recurso único en fila: se usa solo tras `GO_PLAYWRIGHT`.

**Datos que pone el perfil del repo (una sola vez por repo; se descubren, no se asumen):** cómo se cambia el idioma de la
interfaz (la clave de `localStorage` y el valor por idioma, o el selector que hay que pulsar), la lista de idiomas, la
ruta de login y de cada vista, y una señal de «la vista terminó de cargar» (un texto o un selector). Sin esos datos el
líder los descubre una vez leyendo el código del cambio de idioma y los anota en su informe.

**Guion (una llamada a `browser_run_code_unsafe`, que recibe `page`).** Ajusta `CFG` con los datos del perfil; no escribe
nada en el repo ni en la base, solo lee la pantalla:

```js
async (page) => {
  const CFG = {
    url: 'http://localhost:5174/RUTA-DE-LA-VISTA',          // la vista ya existente que muestra el efecto
    idiomas: ['es', 'en', 'fr', 'de', 'pt'],                 // los del repo (se descubren)
    claveIdioma: 'CLAVE-LOCALSTORAGE-DEL-IDIOMA',            // o null si se cambia pulsando un selector
    listoSelector: 'main',                                   // algo que existe cuando la vista terminó de cargar
    leer: ['SELECTOR-DEL-TEXTO-A-COMPROBAR'],                // los textos que importan para este ticket
    viewports: [{ w: 1280, h: 720 }, { w: 390, h: 600 }],    // escritorio y móvil
  };
  const salida = [];
  await page.goto(CFG.url, { waitUntil: 'domcontentloaded' });   // primero un origen real: localStorage no existe en about:blank
  for (const v of CFG.viewports) {
    await page.setViewportSize({ width: v.w, height: v.h });
    for (const lang of CFG.idiomas) {
      if (CFG.claveIdioma) await page.evaluate(([k, l]) => localStorage.setItem(k, l), [CFG.claveIdioma, lang]);
      await page.goto(CFG.url, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector(CFG.listoSelector, { timeout: 15000 });
      const r = await page.evaluate((sel) => {
        const iw = window.innerWidth;
        const textos = sel.map((s) => [...document.querySelectorAll(s)].map((e) => (e.innerText || '').trim().slice(0, 200)));
        const fuera = [...document.querySelectorAll('button, a[href], [role=button], input, select, textarea')]
          .filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && (b.right > iw + 1 || b.left < -1); })
          .slice(0, 5).map((e) => (e.innerText || e.value || e.tagName).trim().slice(0, 40));
        return { textos, scrollWidth: document.documentElement.scrollWidth, innerWidth: iw, desborde: document.documentElement.scrollWidth > iw, fuera };
      }, CFG.leer);
      salida.push({ viewport: v.w + 'x' + v.h, lang, ...r });
    }
  }
  return salida;
}
```

**Cómo se usa y qué se comprueba.** (1) Lee `textos` por idioma: ninguno en español residual, sin claves sin traducir ni
voseo, y los datos exactos (números, correos, enlaces) intactos. (2) En móvil, `desborde` debe ser `false` y `fuera` vacío,
con el idioma más largo del repo incluido (alemán y francés en BuyBolivia). (3) Si falla un idioma, repítelo a mano para
ver el detalle. (4) La sesión debe estar abierta de antes (login una vez); el guion no hace login. (5) Al terminar,
`browser_close` (nunca `browser_resize` para restaurar) y borra lo que hayas generado. Declara en el `EVIDENCIA_CIERRE`
qué vistas e idiomas cubrió el guion y qué NO cubre (interacciones, estados de error).

## Capturas y limpieza

- Para verificar FUNCIONALIDAD (que una ruta cargue, que un dato aparezca, que
  no haya errores de consola) usa comprobaciones livianas: `browser_evaluate`,
  `browser_find`, `browser_wait_for` con texto, `browser_network_requests` y
  `browser_console_messages`. No uses `browser_snapshot` ni capturas para esto
  (los snapshots de accesibilidad pesan mucho en paneles con cientos de nodos y
  el MCP de Playwright es lento en WSL).
- `browser_snapshot` y `browser_take_screenshot` quedan reservados para
  cambios de DISEÑO o para adjuntar evidencia visual al reporte. Un
  `browser_snapshot` acotado solo como herramienta de trabajo cuando no hay otro modo de operar o
  leer (iframes de Maildrop, captcha). Declara en el reporte en qué verificaciones no hubo captura
  y por qué.
- `browser_take_screenshot` exige `scale: "css"`. Su `filename` relativo se
  resuelve contra la raíz del workspace, NO contra `--output-dir`: usa siempre
  ruta absoluta dentro de `~/.cache/playwright-mcp/` con prefijo descriptivo.
- Al cerrar la tarea se borran con `rm -f` las capturas del prefijo usado y los
  `page-*.yml` y `console-*.log` de la sesión. Nunca deben quedar dentro de un
  repo.
- Reusa UN mismo usuario de prueba durante toda la sesión; bórralo una sola vez
  al cerrar.

## Si el navegador o el runner de Playwright falla por versión o instalación (regla del usuario, 2-oct-2026)

Si el runner de Playwright por CLI pide un `chromium_headless_shell` de otra
versión que el instalado en `~/.cache/ms-playwright`, el navegador SÍ se
puede actualizar o instalar (`npx playwright install chromium`, o con `bunx` si ese es el gestor del repo; descarga a la
caché del usuario y no toca el repo), pero instalar o actualizar herramientas del
entorno NO lo decide el líder: es una decisión del usuario.

- El líder NO instala ni actualiza navegadores por su cuenta, ni cambia la versión
  de `playwright` del repo. Termina con `ESCALACION` (tipo `NAVEGADOR_FALLA`):
  el error exacto, qué versión pide el runner y cuál hay instalada, el comando
  propuesto y qué cubre mientras tanto el Playwright MCP, que sigue disponible y NO
  depende de ese runner. Mientras espera, sigue con el MCP y con lo demás.
- El orquestador, en modo normal, abre un `AskUserQuestion` con: **Actualizar el
  navegador (Recommended)** (se corre el comando propuesto, lo hace UN solo
  agente, de a uno, con `timeout` y en background con log), **Cubrir con el MCP y
  declararlo en el PR** ("E2E <suite> no ejecutable por CLI en este entorno: <causa>"),
  u **Otra** (el usuario indica cómo). Responde al líder con la decisión.
- En modo autónomo no hay selector: decide el orquestador. Por defecto actualiza el
  navegador (es una descarga a la caché de usuario, reversible y sin tocar el repo)
  si la suite E2E es obligatoria para el ticket; si no lo es, cubre con el MCP y lo
  declara. Lo registra en "Decisiones tomadas en modo autónomo".
- Lo mismo vale para cualquier otra herramienta de prueba que falte o esté vieja
  (versión de Node, `uv`, `opa`, certificados): se pregunta, o se decide en modo
  autónomo, nunca se rodea en silencio ni se instala sin avisar.

## Correo de prueba y CAPTCHA

**Orden de preferencia (regla del usuario, 29-sep-2026):**

1. **Lo que use el repo.** El orquestador lo descubre en la Fase 1 (punto 6b:
   Mailpit, Mailhog, MailDev, Inbucket, transporte `consolemail://` o de log,
   sandbox del proveedor, direcciones de prueba documentadas en README, compose,
   `.env.example` o tests E2E) y se lo pasa al líder en `{{reglas_descubiertas}}`
   con dónde ver los correos y cómo leer el enlace. Un buzón capturador local no
   pide captcha y no depende de un tercero.
2. **Maildrop** (`https://maildrop.cc/`, ingresando el nombre del buzón) solo si
   el repo no trae ningún mecanismo. Un buzón por ticket y reconocible.
3. **Yopmail** (`https://yopmail.com/es/?login=<buzón>`, los mensajes se leen
   dentro de iframes) como SEGUNDO respaldo (regla del usuario, 5-oct-2026): si
   el correo no llega a Maildrop (buzón vacío tras ~5 minutos (los correos de Resend a Maildrop pueden tardar hasta unos 3; espera con sondeo por condición y tope, nunca con sleep fijo) y un reenvío, con
   el log del backend mostrando que el envío fue aceptado, sin error), repite el
   mismo flujo con un buzón Yopmail reconocible (`<repo-corto>-<n>-<tema>@yopmail.com`),
   no con el mismo buzón de Maildrop.
4. **Si tampoco llega a Yopmail**, el paso del correo se declara «NO VERIFICADO:
   el correo no llegó a Maildrop ni a Yopmail (el envío fue aceptado por el
   proveedor)» en el `EVIDENCIA_CIERRE` y en «Qué probé en vivo» del PR. No se
   usan buzones personales del usuario, no se confirma la cuenta por la Admin
   API ni por ningún atajo, no se inventa el paso del enlace, y no se abre un
   issue por eso. El orquestador avisa en el informe final que el envío de
   correos en dev podría tener un problema de entrega para que lo revise quien
   administra el proveedor.

En todos los casos se abre el correo real y se sigue el flujo entero por la app.

El Chromium de Playwright es más fácil de detectar como automatizado, así que
Maildrop puede pedir CAPTCHA más seguido: el líder se detiene y escala, nunca lo
rodea. Protocolo completo (incluido el modo autónomo) en `references/captcha.md`.

## Mock de `window.fetch`

Si hace falta simular un endpoint, se intercepta `window.fetch` con
`browser_evaluate` solo en la pestaña de prueba (filtrando por el path y dejando
pasar el resto al fetch real) y se restaura el fetch real al terminar. No toca
archivos del repo ni escribe datos falsos. Restáuralo siempre.

## Entorno del repo

- Para verificar hace falta el servidor de desarrollo del repo vivo (el comando
  que diga su perfil). Se lanza en background con log (ver `SKILL.md`; lanzarlo con `&` o `nohup`
  suelto puede colgar el shell del tool) y se
  sondea su ruta de salud (por ejemplo `/api/salud` o `/health`) con
  `curl --max-time 2`; la primera compilación tarda 30-60 s. Evita bloquear el
  turno esperando: sondea pocas veces y sigue.
- Al terminar, no apagues servicios locales sin preguntar antes.
- Lighthouse y las trazas de performance son de chrome-devtools y no están
  disponibles con Playwright MCP; si una tarea los pide, se decide en ese
  momento.


