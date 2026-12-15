# Reglas de frontend

Aplican a `apps/web` y a `packages/ui`. Antes de tocar cualquier interfaz se lee `DESIGN.md`.

## Asincronía y estados

- **Toda la app es asíncrona.** Toda acción que crea, actualiza o elimina muestra estado de carga visible, y el botón que la dispara se deshabilita de inmediato para impedir el doble clic y las condiciones de carrera.
- Hook reutilizable `useAccionAsincrona` que devuelve `{ ejecutar, cargando, error }`. El estado `cargando` es la única fuente de verdad: nunca `setTimeout` ni trucos manuales.
- **Cuatro estados obligatorios** en cada componente que consume datos:
  1. Carga: skeleton o spinner.
  2. Éxito: datos normales.
  3. Vacío: mensaje claro, nunca pantalla en blanco.
  4. Error: mensaje amable y botón "Reintentar".
- Componentes globales reutilizables: `EstadoCarga`, `EstadoVacio`, `EstadoError` y `EstadoExito`.
- **Skeletons al cambiar de sección.** El esqueleto refleja la estructura del contenido (tarjetas, listas, tablas) y usa `animate-shimmer` del sistema. No se usa un spinner genérico para una carga de sección; para acciones puntuales va el loading del botón.
- **Pantalla de arranque.** Si la carga inicial o el inicio de sesión tardan, se muestra una pantalla visual del sistema mientras llegan los datos, con transición suave a la vista final.

## Mobile-first

- El diseño base es móvil y escala a tablet y escritorio.
- Toda verificación visual se hace en 390x600 y en escritorio.
- Los menús largos se resuelven con barra inferior o menú hamburguesa, nunca con una fila que desborde.
- Los objetivos táctiles tienen al menos 44x44 píxeles.

## Ciclo de vida y limpieza

- Todo `useEffect` que crea timers, listeners, suscripciones u observadores devuelve su función de limpieza.
- Las peticiones HTTP con posibilidad de desmontaje usan `AbortController`.
- WebSockets, `EventSource` y `MediaRecorder` se cierran al desmontar. Si se usa `EventSource`, se maneja la reconexión.
- Los handlers de Media Session se registran y se limpian al desmontar.

## Interacción

- **Confirmación de acciones destructivas.** Toda eliminación o mutación irreversible se interrumpe con el modal `DialogoConfirmacion` antes de disparar la petición.
- **Manejo visual de excepciones.** Prohibido `alert`, `confirm` y `prompt` nativos. Toda excepción se notifica con un Toast personalizado, con un mensaje acorde a la acción y sin datos técnicos (cadenas de conexión, tokens, URLs privadas, nombres de tablas ni stack traces).
- **Campos de contraseña.** Icono de ojo para alternar la visibilidad, accesible y operable por teclado.
- **Navegación.** Jerarquía de máximo dos niveles con subsecciones consistentes (tabs, sidebar o breadcrumbs). Estado activo visible y con `aria-current="page"`. Flecha de retroceso cuando la persona llegó desde otra sección, complementaria al navbar y a las migas de pan; al usarla vuelve al historial anterior.
- **Restauración al retroceder.** Al volver se restauran filtros, búsqueda, paginación, posición de scroll, ítem seleccionado y foco, con los mecanismos del framework o el estado en URL.
- **Diseño de URLs.** Slug para rutas legibles (`/gramatica/particula-tema`), query params para búsqueda, filtros, orden y paginación, params de ruta para identificadores, hash solo para anclas. Sin información sensible.
- **Responsive.** Menú hamburguesa o barra inferior en móvil y flecha de retroceso visible en móvil.

## Formularios

- Validación en `onBlur`, limpieza del error en `onChange` y todos los errores visibles a la vez cuando se envía.
- El mensaje de error va debajo del input, con el color y el borde de error del sistema, y se anuncia a lectores de pantalla.
- Prohibido usar solo un toast para errores de validación de campos.

## Listados y paginación

- Búsqueda y filtros en todo listado paginable, con el estado en la URL y debounce de 300 a 500 ms.
- Indicador de filtros activos.
- La interfaz muestra el rango ("Mostrando 1 a 20 de 340") y la página actual ("Página 3 de 15").
- La paginación se hace en el backend, nunca trayendo la colección completa.

## Rendimiento

- Debounce de 300 a 500 ms en búsquedas.
- Virtualización por encima de cien ítems.
- Imágenes en WebP o AVIF con `srcset` y `loading="lazy"`.
- Presupuestos: LCP menor a 2500 ms, INP menor a 200 ms en datos de campo, CLS menor a 0.1, bundle inicial menor o igual a 350 KiB gzip (ajustado al proyecto el 15/12/2026: la ruta más pesada mide 343.5 KiB) y Lighthouse performance mínimo 90 en móvil.
- Medición local: `pnpm perf` ejecuta el bundle y Lighthouse; `pnpm perf:bundle` mide las rutas de `.next/app-build-manifest.json` y exige un build de producción (`.next/BUILD_ID`), que genera `pnpm build` o el gancho `pre-push`; `pnpm perf:lighthouse` exige la app corriendo en una URL local (`pnpm dev` o `PERF_URL`). Nunca se ejecuta contra producción ni hosts remotos. No hay CI en la nube por R1, así que la medición es local.

## Accesibilidad

- Navegación por teclado y foco visible en todo elemento interactivo.
- `alt` obligatorio en imágenes.
- Contraste WCAG AA, verificado en los tres modos de `DESIGN.md`.
- ARIA correcto y sin roles inventados.
- Los estados de error nunca se comunican solo con color.

## Tipado y modularidad

- TypeScript estricto. Prohibido `any` y `as` para silenciar al compilador.
- Sin componentes de miles de líneas: arquitectura de padre, hijos y nietos con responsabilidades atómicas.
- Los textos largos y las listas se extraen a constantes del módulo, no se escriben dentro del JSX cuando se repiten.

## Seguridad en el cliente

- No se escriben URLs sensibles, tokens, llaves ni endpoints internos en el código fuente. Todo pasa por variables de entorno.
- `NEXT_PUBLIC_` solo para valores realmente públicos.
- Prohibido `dangerouslySetInnerHTML` sin sanitización previa.
- La validación del cliente es solo experiencia de uso y nunca sustituye la del servidor.
- Prohibido guardar tokens o datos sensibles en el almacenamiento del navegador.

## Estado

- Estado en URL con nuqs. Estado global con Zustand. Prohibido mezclarlos.
- El estado de filtros, búsqueda y paginación vive en la URL para que se pueda compartir y restaurar.
- **Separación entre estado de servidor y de cliente.** Los datos del servidor se leen en Server Components, Server Actions o el caché de Next; si se agrega caché de cliente, TanStack Query o SWR. El store global (Zustand) es solo para estado del cliente. Prohibido duplicar datos del servidor en el store global.
- **Estado de URL como fuente de verdad.** Búsqueda, filtros, paginación, pestaña activa y orden viven en la URL. Prohibido duplicarlos en el store global.
- **Estado de formulario.** Lo maneja el estado local del formulario o una librería de formularios; no pasa al store global. El multi-paso usa estado local del formulario, no el store global.
- **Estado global solo para lo compartido entre componentes no relacionados.** Tema, idioma, usuario autenticado, carrito, notificaciones y preferencias de UI. Todo lo demás es estado local (`useState`, `useReducer`, `ref`).
- **Selectores.** Zustand, Redux Toolkit, Pinia o Signals se consumen con selectores para evitar re-renders. Prohibido suscribirse al store completo cuando solo se necesita una parte.
- **Persistencia.** Solo se persiste lo necesario, con validación del estado rehidratado mediante Zod y versión del formato. Prohibido guardar tokens o datos sensibles en `localStorage`, `sessionStorage` o `IndexedDB`.
- **Autenticación.** El estado de sesión se rehidrata desde cookies httpOnly o el servidor y se limpia al cerrar sesión.
- **Tiempo real.** Los datos de servidor que llegan por WebSocket o SSE se actualizan con `setQueryData` o invalidación; si son estado del cliente no persistido, van en el store local.

## Autenticación en la interfaz

Si la pantalla toca el flujo de sesión:

- Registro con el canal indicado, verificación con código y reenvío, inicio de sesión, olvidé mi contraseña, restablecer y cierre de sesión.
- Aviso persistente mientras la cuenta no esté validada.
- Nunca se muestra el código ni el token en pantalla.

## Ajustes y cuenta

- Ajustes en subsecciones: perfil, seguridad, sesiones, notificaciones y privacidad.
- Cambio de contraseña pide la actual. Cambio de correo pide verificación.
- Los cambios críticos se confirman con el modal del sistema.
- La eliminación de cuenta se trata en `reglas-backend.md`.
- **2FA (regla escrita, funcionalidad pendiente):** si se implementa TOTP, la configuración muestra el código QR desde `otpauth://`, un campo para el código de 6 dígitos y la pantalla de códigos de respaldo (copiar y avisar que no se vuelven a mostrar). El login pide el código si 2FA está activo. Queda documentado el 15/12/2026 por decisión de la persona responsable; no está implementado.

## Lo que no aplica hoy

- **Internacionalización:** Lingua es monolingüe en español. No se extraen textos a un sistema de mensajes. Ver `reglas-idioma.md`.
- **Banner de cookies:** solo hay cookies de sesión, primeras y necesarias. No hay banner ni consentimiento de terceros.
- **Server-Side Events:** la app no usa SSE.
- **Legal y privacidad:** aviso legal, política de privacidad, aviso de cookies y lectura de acuerdos con scroll quedan excluidos por R10 y la ratificación del 15/12/2026. Hay issue de seguimiento.
- **E2E por CLI:** la suite de Playwright se eliminó el 15/12/2026 por decisión de la persona responsable; la verificación de interfaz es manual con el MCP de Playwright.

Estas ausencias se revisan si el producto cambia, y mientras tanto no se implementan por adelantado.

## Antislop

Todo cambio que toque interfaz carga las skills de antislop antes de escribir. Ver `reglas-ui.md`.

Antes de cerrar el cambio se pasa el Delivery Gate del core de antislop sobre el resultado y se deja constancia PASS/FAIL en el reporte, con las skills leídas y las áreas que aplican. Un FAIL se corrige y se repite antes de entregar.
