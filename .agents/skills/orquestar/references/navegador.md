# Herramienta de prueba en navegador (la del repo, no una fija)

Toda prueba de UI o de flujo usa la herramienta que ese repo use de verdad. Se descubre así:

1. Perfil del repo (BuyBolivia: `profiles/buybolivia.md`, sección «Prueba en la app»), `AGENTS.md` y `CLAUDE.md`. En BuyBolivia `leonardo-flow.md` y derivados son legado y no se leen.
2. «búsqueda de herramientas» de `playwright` y `chrome-devtools` (`mcp__playwright__*`, `mcp__chrome-devtools__*`): confírmala, no la asumas.

- El nombre de la herramienta va al subagente en `{{herramienta_navegador}}` y a la tarea del probador.
- Si el repo no tiene ninguna, decláralo en la Fase 2 y pregunta con «selector».
- Ticket sin UI (backend puro, CLI, migración): se prueba por su superficie real (`curl`, scripts de humo del repo, tests) y se declara qué se probó.
- En una corrida normal la prueba visible la hace el probador (`references/verificador.md`); un líder solo abre el navegador si se lanzó sin `--sin-navegador-propio` (modo antiguo).

## Un solo navegador, compartido, en fila (regla del usuario, 25-sep-2026)

**Nunca se abren varios navegadores a la vez** (la máquina se congelaba con 3 o 4 Chromium): un único servidor y quien lo use hace fila con un candado de directorio. Si el perfil o el usuario permiten más servidores (sale de lo medido en la Fase 0, paso 0b), se reparten con perfil y carpeta propios.

- **Servidor único:** `playwright` (en opencode, `playwright_browser_*`; salida `~/.cache/playwright-mcp`). Aunque la sesión exponga varios, usa solo ese: `playwright-2` y `playwright-3` ya no existen. El `{{herramienta_navegador}}` de cada líder es ese servidor con su carpeta de salida.
- Si el usuario pide registrarlo: `--output-dir ~/.cache/playwright-mcp --user-data-dir <ruta propia>`; sin `--user-data-dir` el perfil es temporal y quien lo use inicia sesión otra vez tras `browser_close`. No registres servidores adicionales sin pedido explícito.
- **Candado de directorio, no señales.** Antes de abrir el navegador: `mkdir ~/.cache/orquestar/<corrida>/navegador.lock` (atómico). Si existe, otro lo tiene: sondea cada 15 s con tope de 25 min y haz otra cosa útil mientras; escribe tu nombre en `navegador.lock/owner` al tomarlo y bórralo con `rm -rf` al terminar, después de `browser_close`. Un candado de más de 25 min sin cambio en `owner` es `ESCALACION` (recurso colgado), nunca motivo para abrir un segundo navegador.
- El probador es el usuario normal del candado: el orquestador lo lanza de a uno y en cola (`references/verificador.md`), así que dos probadores nunca se pisan. Un líder en modo antiguo espera su turno por el mismo candado.
- Con varias unidades con interfaz la fila es el cuello de botella: dilo y reporta cuántas esperan. Una unidad con `ESPERANDO_MIGRACION` no se verifica hasta que la migración esté aplicada: su probador se lanza después, en la continuación.

## Viewport: ir a móvil y volver al tamaño nativo (regla del usuario, 2-oct-2026)

Nunca se calcula a mano el tamaño al que "se vuelve": se deja que el navegador abra la ventana a su tamaño nativo. `browser_resize` para restaurar es poco fiable y `Emulation.clearDeviceMetricsOverride` por otra sesión CDP tampoco restaura (Playwright mantiene su override).

El viewport móvil por defecto es **390x600** en cualquier repo con interfaz (el perfil puede sobreescribirlo con `viewport_movil`); la prueba móvil es obligatoria en toda unidad con UI.
1. **La verificación móvil (`browser_resize` a 390x600) va SIEMPRE al final de la sesión de navegador**, tras toda la prueba de escritorio.
2. **Al terminar lo móvil, `browser_close`.** La próxima apertura (`browser_navigate`) trae el tamaño nativo. Si hace falta más escritorio (re-test tras un arreglo), `browser_close` y `browser_navigate` de nuevo (el perfil persistente conserva la sesión; si no, inicia sesión otra vez), nunca redimensionar.
3. **`browser_resize` solo se usa para ir a móvil**, jamás para "restaurar".
4. Si debe quedar abierto en escritorio tras móvil (captcha, login, paso manual): `browser_close` y reábrelo con la URL en la que estabas.
5. Opcional: tras reabrir, `browser_evaluate` con `() => ({ iw: innerWidth, ih: innerHeight, ow: outerWidth, oh: outerHeight })` y declarar que `iw` coincide con `ow`.

## Desborde en móvil, sin capturas (regla del usuario, 7-oct-2026)

Con el viewport en móvil, antes de `browser_close`, en CADA vista tocada (y con cada modal abierto) corre este `browser_evaluate`, sin captura ni snapshot:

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

Pasa solo si `desborde` es `false` y las dos listas vienen vacías. Un contenedor con scroll horizontal intencional (carrusel, tabla con `overflow-x: auto`) puede dar falso positivo: confírmalo leyendo el contenedor y decláralo. Todo otro resultado es un defecto del ticket que se arregla (la acción envuelve o se apila, el contenedor deja de forzar ancho), no una nota.

**Modales, botoneras y formularios: con el idioma de texto más largo del repo** (alemán y francés en estos repos; el perfil lo fija en `idiomas_largos`). Los textos cortos del español no revelan el desborde: corre el `browser_evaluate` con el modal abierto en ese idioma. Las acciones de un modal (Cancelar, Guardar, Confirmar) deben envolver o apilarse en pantallas angostas: nunca salirse del modal ni quedar cortadas. Mostrar un defecto o su arreglo SÍ lleva captura; la comprobación de rutina no. El probador aplica este método igual que el líder. **Los idiomas largos son para el layout, no el único idioma probado:** toda pantalla con texto tocada se recorre en TODOS los idiomas que el repo soporta (`idiomas_visibles` del perfil o los descubiertos del repo; regla del 26-nov-2026), con lectura del texto en cada uno.

## Guion de verificación rápida: SOLO si el ticket no toca interfaz (regla M, 8-oct-2026)

**Cuándo.** Para unidades que NO cambian la interfaz pero cuyo efecto se ve en pantallas existentes (backend, textos del servidor, reglas de negocio): UNA ejecución recorre los idiomas, lee el texto y mide el desborde móvil. **Si la unidad SÍ toca interfaz** (componente, estilo, flujo, pantalla o selector nuevos o cambiados), el guion NO sustituye la verificación completa (flujo real, interactuar con lo nuevo, estados de carga, vacío y error, capturas si es diseño, móvil con el idioma más largo); solo la complementa (por ejemplo, barrer idiomas de una pantalla ya recorrida a mano). Lo corre quien tenga el candado del navegador: el probador, si el orquestador lo lanza para esa unidad, o un líder en modo antiguo.

**Datos que pone el perfil del repo (se descubren, no se asumen):** cómo se cambia el idioma (clave de `localStorage` y valor por idioma, o selector a pulsar), lista de idiomas, ruta de login y de cada vista, y una señal de «la vista terminó de cargar». Si faltan, se descubren leyendo el código del cambio de idioma y se anotan en el informe.

**Guion** (una llamada a `browser_run_code_unsafe`, que recibe `page`; ajusta `CFG`; solo lee la pantalla, no escribe en el repo ni en la base):

```js
async (page) => {
  const CFG = {
    url: 'http://localhost:5174/RUTA-DE-LA-VISTA',          // la vista ya existente que muestra el efecto
    idiomas: ['es', 'en', 'fr', 'de', 'pt'],                 // los del repo (se descubren)
    claveIdioma: 'CLAVE-LOCALSTORAGE-DEL-IDIOMA',            // o null si se cambia pulsando un selector
    listoSelector: 'main',                                   // algo que existe cuando la vista terminó de cargar
    leer: ['SELECTOR-DEL-TEXTO-A-COMPROBAR'],                // los textos que importan para esta unidad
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

**Qué se comprueba.** (1) `textos` por idioma: ninguno en español residual, sin claves sin traducir ni voseo, datos exactos (números, correos, enlaces) intactos. (2) En móvil, `desborde` `false` y `fuera` vacío, incluido el idioma más largo. (3) Si falla un idioma, repítelo a mano. (4) La sesión debe estar abierta de antes (el guion no hace login). (5) Al terminar, `browser_close` y borra lo generado. Declara qué vistas e idiomas cubrió y qué NO (interacciones, estados de error).

## Servidor de desarrollo con Vite o Nuxt: carga atascada o `browser_navigate` que agota 60 s (medido el 17-nov-2026)

Síntoma: `browser_navigate` agota `Timeout 60000ms ... "domcontentloaded"` con la página ya visible. No es fallo de la app ni de Playwright. Causas: (1) **caché obsoleta del perfil persistente** tras reiniciar el servidor en el mismo puerto (Vite re-optimiza: `504 Outdated Optimize Dep`); (2) **contención de CPU/RAM** con varios líderes compilando (hipótesis): la PRIMERA carga por prefijo de idioma (`/en`, `/de`, `/fr`, `/pt`) llegó a ~99 s y se resolvió con `reload`.

Procedimiento obligatorio con servidor Vite o Nuxt (lo aplica el probador, y el líder en modo antiguo):
- **Al abrir el navegador y tras cualquier reinicio del servidor:** `browser_run_code_unsafe` con `async (page) => { const c = await page.context().newCDPSession(page); await c.send('Network.clearBrowserCache'); await c.send('Network.setCacheDisabled', { cacheDisabled: true }); }` y deja la caché desactivada toda la sesión. No reinicies el servidor a mitad de sesión salvo imprescindible.
- **Navega con `waitUntil: 'commit'`:** `await page.goto(url, { waitUntil: 'commit' })`, luego `await page.waitForSelector('<selector de la vista>', { timeout: 90000 })` y, antes de interactuar, `await page.waitForFunction(() => !(window.useNuxtApp && window.useNuxtApp().isHydrating), { timeout: 90000 })` (sin `window.useNuxtApp`, un selector que solo exista tras hidratar). `browser_navigate` solo con la vista ya caliente.
- **Calienta antes con `curl`** cada ruta por cada prefijo de idioma que vayas a abrir; si aun así tarda, espera con `waitForSelector` sin repetir la navegación.
- **Si una vista se queda cargando:** `await page.reload({ waitUntil: 'commit' })` en vez de esperar 60 s. Un timeout con la vista ya visible no invalida la prueba ni es defecto de la app.
- Registra en el informe cuántas navegaciones usaste, cuántas agotaron el tiempo y cuánto tardó cada vista.

Calentar por HTTP el grafo de módulos del cliente está DESCARTADO (cubría ~43 de ~221). Si vuelven atascos de ~99 s con el equipo ocioso, la causa es la caché obsoleta o la re-optimización de Vite: se ataca con la caché desactivada por CDP.

## Capturas y limpieza

- Para FUNCIONALIDAD (ruta que carga, dato que aparece, errores de consola) usa comprobaciones livianas: `browser_evaluate`, `browser_find`, `browser_wait_for` con texto, `browser_network_requests`, `browser_console_messages`. Nada de `browser_snapshot` ni capturas (pesan en paneles grandes y el MCP es lento en WSL).
- `browser_snapshot` y `browser_take_screenshot` quedan para cambios de DISEÑO o evidencia visual del reporte; un `browser_snapshot` acotado solo si no hay otro modo de operar o leer (iframes de Maildrop, captcha). Declara en el reporte qué verificaciones no tuvieron captura y por qué.
- `browser_take_screenshot` exige `scale: "css"`. Su `filename` relativo se resuelve contra la raíz del workspace, NO contra `--output-dir`: usa siempre ruta absoluta dentro de `~/.cache/playwright-mcp/` con prefijo descriptivo.
- Al cerrar, `rm -f` de las capturas del prefijo usado y de los `page-*.yml` y `console-*.log` de la sesión. Nunca deben quedar dentro de un repo.
- Reusa UN mismo usuario de prueba durante toda la sesión; bórralo una sola vez al cerrar.

## Si el navegador o el runner de Playwright falla por versión o instalación (regla del usuario, 2-oct-2026)

Si el runner de Playwright por CLI pide un `chromium_headless_shell` de otra versión que el instalado en `~/.cache/ms-playwright`, el navegador SÍ se puede actualizar (`npx playwright install chromium`, o `bunx` si ese es el gestor del repo; descarga a la caché del usuario, no toca el repo), pero instalar o actualizar herramientas del entorno lo decide el usuario, no quien prueba.

- Quien prueba NO instala ni actualiza navegadores ni cambia la versión de `playwright` del repo. Termina con `ESCALACION` (tipo `NAVEGADOR_FALLA`): error exacto, versión pedida e instalada, comando propuesto y qué cubre mientras tanto el Playwright MCP (no depende de ese runner). Mientras tanto sigue con el MCP y con lo demás que no dependa de la decisión.
- Orquestador, modo normal: «selector» con **Actualizar el navegador (Recommended)** (lo corre UN solo agente, de a uno, con `timeout` y en background con log), **Cubrir con el MCP y declararlo en el PR** ("E2E <suite> no ejecutable por CLI en este entorno: <causa>") u **Otra**; con la decisión tomada lanza la continuación de esa unidad (o la del probador) con la respuesta en `respuestas_previas`.
- Modo autónomo: por defecto actualiza el navegador (reversible, sin tocar el repo) si la suite E2E es obligatoria para el ticket; si no, cubre con el MCP y lo declara. Lo registra en "Decisiones tomadas en modo autónomo".
- Lo mismo para cualquier otra herramienta de prueba que falte o esté vieja (Node, `uv`, `opa`, certificados): se pregunta (o se decide en modo autónomo), nunca se rodea en silencio ni se instala sin avisar.

## Correo de prueba y CAPTCHA

**Orden de preferencia (reglas del usuario, 29-sep y 4-nov-2026):**

1. **Lo que use el repo.** El orquestador lo descubre en la Fase 1 (punto 6b: Mailpit, Mailhog, MailDev, Inbucket, transporte `consolemail://` o de log, sandbox del proveedor, direcciones de prueba en README, compose, `.env.example` o tests E2E) y lo pasa en `{{reglas_descubiertas}}` con dónde ver los correos y cómo leer el enlace. Un buzón local no pide captcha ni depende de un tercero.
2. **Maildrop** (`https://maildrop.cc/`, ingresando el nombre del buzón) para pruebas MANUALES rápidas, solo si el repo no trae mecanismo. Un buzón por unidad y reconocible.
3. **mail.tm** (API pública sin captcha, `https://api.mail.tm`) para flujos AUTOMATIZADOS: se crea el buzón y se lee por la API. Un buzón por unidad y reconocible; credenciales de prueba, nunca en el repo, el PR ni el informe.
   Si no llega a Maildrop o mail.tm (buzón vacío tras ~5 minutos (Resend puede tardar hasta ~3; sondeo por condición con tope, nunca sleep fijo) y un reenvío, con el log del backend mostrando envío aceptado sin error), repite el flujo con el otro, con un buzón nuevo y reconocible.
4. **Yopmail** (`https://yopmail.com/es/?login=<buzón>`, mensajes dentro de iframes): ÚLTIMO recurso, solo si fallaron Maildrop y mail.tm; avisa al usuario de que pide CAPTCHA (quien prueba se detiene y termina el turno con `ESCALACION`, como en `references/captcha.md`). Buzón `<repo-corto>-<n>-<tema>@yopmail.com`.
5. **Si tampoco llega a Yopmail**, el paso se declara «NO VERIFICADO: el correo no llegó a Maildrop, mail.tm ni Yopmail (el envío fue aceptado por el proveedor)» en el informe y en «Qué probé en vivo» del PR. Sin buzones personales del usuario, sin confirmar la cuenta por la Admin API ni otro atajo, sin inventar el paso del enlace, sin abrir un issue. El orquestador avisa en el informe final que el envío de correos en dev podría tener un problema de entrega para quien administra el proveedor.

Siempre se abre el correo real y se sigue el flujo entero por la app (no se da por probado un paso con «se envió»).

El Chromium de Playwright se detecta más fácil como automatizado: Maildrop (y Yopmail) pueden pedir CAPTCHA seguido; quien prueba se detiene y avisa, nunca lo rodea. mail.tm, por API, no lo pide. Protocolo completo (incluido modo autónomo): `references/captcha.md`.

## Mock de `window.fetch`

Para simular un endpoint, intercepta `window.fetch` con `browser_evaluate` solo en la pestaña de prueba (filtrando por path y dejando pasar el resto) y restaura siempre el fetch real al terminar. No toca archivos del repo ni escribe datos falsos. Con el build de verificación servido con el motor simulado normalmente no hace falta.

## Entorno del repo

- Si el perfil trae `build_verificacion` (comando y puerto), la prueba corre sobre ese build de producción servido con el motor simulado, como el CI, y no sobre el servidor de desarrollo. Si no, hace falta el servidor de desarrollo del repo vivo (el comando de su perfil), lanzado en background con log (ver `references/ritmo-y-eficiencia.md`, Eficiencia operativa; `&` o `nohup` suelto puede colgar el shell del tool) y sondeado en su ruta de salud (`/api/salud`, `/health`) con `curl --max-time 2`; la primera compilación tarda 30-60 s. Sondea pocas veces y sigue.
- Al terminar, no apagues servicios locales sin preguntar; el servidor que arrancaste tú se apaga por PID o puerto.
- Lighthouse y trazas de performance son de chrome-devtools, no de Playwright MCP; si una tarea los pide, se decide en ese momento.
