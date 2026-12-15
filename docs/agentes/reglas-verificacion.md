# Verificación

## Flujo de trabajo

- Durante el desarrollo y las pruebas se usa `pnpm dev`: arranca en segundos y recarga al guardar. No se encadena `pnpm build` en cada prueba intermedia.
- No se corre `pnpm build` a mano al terminar: el gancho `pre-push` ejecuta typecheck, lint, build y test. Si algo falla, el propio gancho lo reporta y se corrige ahí. Si por algún motivo se corre el build, se borran `.next` y `.turbo`, porque quedan cacheados y estorban.
- Antes de sembrar contenido se ejecuta `pnpm --filter @lingua/db validar:contenido`. El seed agrupa las actualizaciones de ejercicios en lotes de 200 y el contenido completo tarda alrededor de 10 segundos.

## Comandos obligatorios antes de declarar una tarea terminada

```
pnpm typecheck
pnpm lint
pnpm test
```

Si el cambio toca interfaz o el flujo lo amerita, `pnpm build` solo cuando ningún gancho lo corre; el `pre-push` ya ejecuta build y test.

Si el cambio toca rendimiento o interfaz, se ejecuta `pnpm perf` con la app corriendo en local (`pnpm dev`, nunca contra producción ni hosts remotos): mide el bundle inicial contra el presupuesto de 350 KiB gzip y Lighthouse performance con umbrales LCP 2500 ms, CLS 0.1, INP 200 ms cuando Lighthouse lo entrega y puntaje mínimo 90. Los comandos separados son `pnpm perf:bundle` y `pnpm perf:lighthouse`.

## Cobertura de tests

- Al terminar cualquier tarea se mide la cobertura de lo tocado y se deja anotada en el reporte y en el body del PR.
- Comando: `pnpm --filter @lingua/web test:cobertura` (c8 sobre la suite de verificación; reporta `lib/**/*.ts`).
- Si la tarea tocó componentes, rutas de API o páginas, se dice: la cobertura de `lib` no incluye esas capas y su validación es la prueba en navegador manual.
- Un porcentaje bajo no bloquea la entrega, pero se explica qué no se pudo cubrir y por qué.

## Verificación manual con el MCP de Playwright

Al terminar cada tarea con interfaz:

1. Levantar la app con `pnpm dev`.
2. Abrir http://localhost:3000 con el MCP de Playwright (`browser_navigate`).
3. Verificar la consola sin errores (`browser_console_messages`).
4. Verificar la red sin respuestas 4xx o 5xx inesperadas (`browser_network_requests`).
5. Si el cambio toca diseño visual, tomar capturas de escritorio y 390x600 con `browser_take_screenshot` (`scale: "css"` y ruta absoluta en `~/.cache/playwright-mcp`), abrirlas y revisarlas antes de adjuntarlas al reporte.
6. Borrar las capturas y los `page-*.yml` y `console-*.log` de la sesión.
7. Actualizar las casillas que correspondan.

Una tarea sin verificación es una tarea no terminada.

## Eficiencia de verificación

- Para verificar funcionalidad (que una ruta cargue, que un dato aparezca, que no haya errores de consola) se usan comprobaciones livianas: `browser_evaluate` o `browser_find` que naveguen y afirmen en una sola llamada, más `browser_console_messages`.
- `browser_snapshot` y `browser_take_screenshot` se reservan para cambios de diseño o para adjuntar evidencia visual.
- Se reutiliza el mismo usuario de prueba durante toda la sesión de trabajo, en lugar de registrarlo y borrarlo en cada verificación. Se borra una sola vez al cerrar.

## E2E retirados

El 15/12/2026, por decisión de la persona responsable y en línea con la prohibición de E2E en proyectos personales de la guía externa, se eliminaron los specs de `apps/web/e2e`, `apps/web/playwright.config.ts`, los scripts `test:e2e*` y la dependencia `@playwright/test`. La verificación de interfaz se hace con el MCP de Playwright de forma manual. No se vuelven a configurar E2E por CLI en este proyecto personal.

## MCP de Playwright

El MCP se registra a nivel de usuario, no en un `.mcp.json` del proyecto, y sin `--headless`:

```
claude mcp add --scope user playwright -- npx -y @playwright/mcp@latest --output-dir ~/.cache/playwright-mcp
```

- Abre su propio Chromium dentro de WSL y lo muestra como ventana en el escritorio de Windows por WSLg, así la persona ve en vivo lo que hace el agente. Como el navegador corre en WSL, la app se ve directo en http://localhost:3000.
- **Navegador según el entorno del agente (decisión del 15/12/2026):** si el agente trabaja desde WSL se usa Chromium en WSL (este MCP); si trabaja desde Windows se usa Chrome en Windows; si trabaja desde macOS se usa Chrome en macOS. Nunca se usa el navegador de otro entorno.
- La ventana no se cierra sola al terminar: el agente no llama a `browser_close` por su cuenta, salvo que la persona lo pida o que la regla de cierre del push lo exija.
- `--output-dir ~/.cache/playwright-mcp`: los snapshots (`page-*.yml`), los logs de consola (`console-*.log`) y las capturas sin `filename` caen ahí. Un `filename` relativo se resuelve contra la raíz del workspace, así que las capturas con nombre llevan ruta absoluta.
- Sin hot-reload: hay que reiniciar la sesión tras instalar o cambiar el MCP, y confirmar con `claude mcp list`. Si las herramientas no aparecen, se declara como bloqueo, no se omite la prueba.
- Sesión propia: no comparte el login del navegador normal. Hay que iniciar sesión en `/iniciar-sesion`. Playwright usa un perfil persistente, así que el login debería conservarse entre sesiones.
- Equivalencias: `navigate_page` a `browser_navigate`; `click` a `browser_click`; `fill_form` a `browser_fill_form`; `take_snapshot` a `browser_snapshot`; `take_screenshot` a `browser_take_screenshot`; `emulate` a `browser_resize`; `evaluate_script` a `browser_evaluate`; `list_console_messages` a `browser_console_messages`; `list_network_requests` a `browser_network_requests`; `wait_for` a `browser_wait_for`.
- **Viewport móvil: 390x600, no 390x844.** `browser_resize` solo cambia el viewport de la página; la ventana real no se ajusta. Con 844 de alto la ventana baja por detrás de la barra de tareas de Windows y el final de la página queda tapado aunque el scroll llegue al fondo. Para ver la página completa se usan capturas con `fullPage: true`. Si el viewport reportado no coincide con el pedido, se mide con `browser_evaluate` (`innerWidth` e `innerHeight`) antes de sacar conclusiones.
- **Capturas:** en toda prueba manual se saca captura real, de escritorio y 390x600, y el agente abre y revisa cada una. `browser_take_screenshot` exige `scale: "css"` y su `filename` se resuelve contra la raíz del workspace: usar siempre ruta absoluta dentro de `~/.cache/playwright-mcp/` con prefijo descriptivo. Al cerrar la tarea se borran con `rm -f` las capturas del prefijo usado y los `page-*.yml` y `console-*.log` de la sesión. Nunca deben quedar dentro del repositorio.
- **Correo de prueba y captcha:** si yopmail pide captcha al abrir un mensaje, se detiene y se avisa; como la ventana es visible, la persona puede resolverla ahí. Alternativas sin captcha: mail.tm (API, recomendado para automatización) y Maildrop (uso manual rápido).
- **Mock de `window.fetch`:** si hace falta simular un endpoint, se intercepta con `browser_evaluate` solo en la pestaña de prueba y se restaura el fetch real al terminar.
- Lo que no cubre: Lighthouse ni trazas de rendimiento. Si una tarea los pide, se decide en ese momento.

## Cierre de la verificación (antes del push)

Apenas termina la prueba en pantalla, con las capturas revisadas y la consola limpia, se cierra el navegador con `browser_close` y se apaga el servidor de desarrollo. No se deja Playwright ni `pnpm dev` encendidos mientras corren los ganchos de `pre-push` ni después de abrir un PR: compiten por CPU y memoria con el build.

El `pre-push` borra `.next` y `.turbo` al terminar, así que el siguiente `pnpm dev` o build arranca en frío y tarda más. Es esperado.

Excepción: que la persona pida dejar la ventana abierta, o que haya un captcha, un login o un paso manual pendiente en esa ventana.

## Capturas y limpieza

Las capturas se toman cuando aportan valor (cambio de diseño, verificación visual específica o pedido de la persona). En la verificación manual de interfaz se revisan antes de adjuntarlas y se borran al cierre de la tarea. Los snapshots siguen el mismo criterio. La ubicación es la carpeta temporal de salida del MCP o una carpeta ignorada por git, nunca dentro del repositorio.
