# Reglas de código recomendadas (piso cuando el repo no las tiene)

Estas reglas son el piso recomendado para una unidad que toca código. NO se imponen sobre lo que el repo ya tenga escrito: primero se descubren el `AGENTS.md`, el documento de reglas del repo, el perfil y la configuración real (linters, validadores, ORM, tests). Si el repo ya define una regla, manda la del repo, con una excepción: el idioma del código sigue la regla global (todo lo técnico y las URLs en inglés, solo comentarios y documentación en español). Si no la define, el líder aplica esta recomendación, lo declara en su informe y, si es una regla estable del repo, propone registrarla en `AGENTS.md` sin reemplazar lo existente.

Regla universal de existencia: antes de crear, proponer, modificar o asumir algo, se verifica si ya existe. Si existe, se respeta y se sigue. Si no existe, se recomienda. Prohibido migrar de stack, renombrar o reemplazar por iniciativa propia.

Uso exhaustivo del framework: antes de instalar una dependencia se investiga si el framework, lenguaje o librería principal ya resuelve el problema. Solo se instala si el stack no tiene la funcionalidad, no hay framework, es una necesidad crítica de seguridad, rendimiento o mantenimiento, o la tecnología no está soportada. Instalar sin justificarlo es una falta.

## Backend

- **Arquitectura:** se respeta la que exista. Si no hay, la recomendación principal es hexagonal (dominio en el centro, puertos como interfaces, adaptadores como implementaciones; `domain/`, `application/`, `infrastructure/`). Complementarias: event-driven para flujos asíncronos (reintentos, DLQ, idempotencia) y SSE para servidor a cliente.
- **API:** RESTful de verdad si se diseña desde cero. Rutas con sustantivos en plural, nunca verbos (`/users`, no `/createUser`). La acción la define el método HTTP. Stateless. Códigos correctos (200, 201, 204, 400, 401, 403, 404, 409, 500). Versionado en la URL (`/api/v1/users`). Si el repo usa GraphQL, gRPC o SOAP, se respeta.
- **Validación en el límite:** body, params y query se validan antes de la lógica y de la base. El backend nunca confía en la validación del cliente. La base es la última defensa con `NOT NULL`, `UNIQUE`, `FOREIGN KEY` y `CHECK`.
- **Errores:** try/catch en operaciones importantes, middleware centralizado, código HTTP correcto, respuesta uniforme, sin trazas ni datos internos al cliente en producción.
- **Datos:** prohibida la concatenación de strings en consultas; sentencias preparadas o query builder. Transacción con rollback cuando se modifica más de una tabla o se lee antes de escribir. Sin `SELECT *` en producción. Join, include o carga anticipada para evitar N+1.
- **Listados:** paginación, búsqueda, filtros y orden en la sentencia de la base de datos, nunca trayendo la colección completa para filtrar en memoria. Respuesta con total, página, tamaño y total de páginas o cursores. Lista blanca de campos filtrables y ordenables. Índices en `WHERE`, `ORDER BY` y `JOIN`. `EXPLAIN` en consultas críticas.
- **Abuso:** idempotencia en escrituras reintentables, rate limiting en auth, recuperación y operaciones costosas, CORS con orígenes explícitos (nunca `*` en producción), captcha o Turnstile en formularios públicos, resuelto del lado del servidor y con al menos rate limiting, y validación real de archivos subidos (MIME, tamaño, nombre).
- **CRUD:** toda entidad de negocio principal implementa Create, Read, Update y Delete. Excepción: entidades inmutables, de auditoría o financieras llevan soft delete (`deleted_at`) o solo lectura, con el motivo declarado. Nada de entidades inventadas para cumplir la regla.
- **Borrado:** soft o hard por entidad; antes de borrar se verifica existencia (404), autorización (403), integridad (409 o cascada), estado e idempotencia. El backend no confía en la confirmación del frontend.
- **Autenticación:** se descubre y se respeta el mecanismo del repo (hashing, sesión o token, 2FA). Si no hay, se recomienda uno. Flujo completo: registro, verificación, login, recuperación, reset, logout, sesiones y 2FA con códigos de respaldo. Códigos y tokens nunca se devuelven ni se loguean.
- **Integridad:** migraciones forward-only y auto-migrate al arrancar (`references/migraciones-y-ci.md`). Fechas en UTC. Dinero en entero o decimal nativo, nunca `float`.
- **Datos y dependencias:** prohibido hardcodear datos de negocio (clientes, tenants, precios, rutas). Prohibido insertar respuestas simuladas para tapar fallas de infraestructura; fixtures y seeds controlados sí.
- **IA en el producto:** prompts del sistema en el backend, input del usuario delimitado y validado, respuesta del modelo validada contra esquema, sin datos sensibles al modelo, rate limiting y límite de tokens, `trace_id` por llamada y logs sin el prompt completo cuando tiene datos del usuario.

## Frontend

- **Asíncrono:** nada bloquea la interfaz. Toda petición tiene estado de carga; los botones de crear, actualizar y borrar se deshabilitan mientras corre la petición.
- **Carga:** pantalla de arranque si hay login o carga pesada, skeletons al cambiar de sección (no spinners genéricos), loading en el botón para acciones puntuales.
- **Mobile-first:** base para móvil, escala a tablet y escritorio. Las pruebas responsivas usan 390x600; nunca 390x844.
- **Ciclo de vida:** limpiar temporizadores, escuchas, suscripciones y observadores al desmontar; `AbortController` en peticiones de componentes que se desmontan.
- **Estados:** carga, error y éxito en todo componente que consume datos; estado vacío con el componente global; confirmación antes de eliminar; try/catch con toast; prohibido `alert`, `confirm` y `prompt` nativos.
- **Seguridad en cliente:** sin URLs sensibles ni tokens hardcodeados; variables de entorno del framework; prohibido `innerHTML`, `dangerouslySetInnerHTML` o `v-html` sin sanitizar; la validación de cliente es UX, no seguridad; prohibido guardar tokens o datos sensibles en `localStorage`, `sessionStorage` o `IndexedDB`; datos reales desde el backend, nunca simulados en producción.
- **Contraseñas:** estado oculto por defecto, ícono de ojo accesible y operable por teclado, independiente por campo.
- **Navegación:** máximo dos niveles, estado activo con `aria-current="page"`, flecha de retroceso si se llegó desde otra sección, restauración de filtros, búsqueda, paginación, scroll y foco al volver, URLs legibles con slug y query params (hash solo para anclas), menú hamburguesa en móvil.
- **Modularidad:** sin componentes de miles de líneas; padre, hijos y nietos.
- **Estilos:** prohibido hardcodear colores, tamaños, márgenes, paddings, bordes o sombras; todo valor visual sale de variables CSS, config de Tailwind o tema central. Inline styles solo si son dinámicos y calculados en ejecución.
- **Rendimiento:** debounce de 300 a 500 ms en búsquedas, virtualización con más de 100 ítems, imágenes WebP o AVIF con dimensiones, `loading="lazy"` y `srcset`, Lighthouse mínimo 90 en móvil.
- **Accesibilidad:** teclado, foco visible, `alt` obligatorio, contraste WCAG AA (4.5:1), ARIA correcto.
- **Tipado:** TypeScript sin `any` ni `as` para silenciar.
- **Formularios:** error debajo del input, borde de error, `onBlur` valida y `onChange` limpia, mensajes específicos, todos los errores a la vez, `aria-describedby` y `aria-invalid`; nunca un bloque único al final.
- **Internacionalización:** textos por i18n, archivos por módulo y `common`, BCP 47, cambio dinámico; si no hay idiomas declarados, se buscan en config, carpetas, `package.json` o docs; si no hay, se propone un conjunto razonable.
- **SSE:** `EventSource` nativo, reconexión y cierre al desmontar.
- **Listados:** búsqueda, filtros y orden en backend, estado en la URL, debounce, paginación en backend y rango visible («Mostrando 1 a 20 de 340») junto a la página actual.
- **Acuerdos legales:** si la app exige leer un acuerdo extenso, los botones de aceptar y rechazar se habilitan solo al llegar al final (IntersectionObserver o scroll), con pista visual y sin bloquear lectores de pantalla; no se repite si ya aceptó, y se guarda fecha y finalización del scroll.
- **Anti-slop:** obligatorio en toda tarea de interfaz antes de cerrar; no reemplaza el `design.md` del repo.

## Logs

- Deben mostrar qué parámetros llegaron, cuándo empieza un proceso, si se obtuvieron datos, si la operación funcionó, cuántos registros se encontraron, errores controlados e inesperados con `trace_id`.
- Nunca contraseñas, tokens, claves, credenciales, datos sensibles, datos personales identificables ni códigos de verificación.
- Herramienta: la del repo; si no hay, Pino o Winston en Node, structlog en Python, zap o slog en Go, Logback con SLF4J en Java.

## SEO, legal, cookies y analítica

- SEO técnico: títulos y descripciones únicos, JSON-LD, `sitemap.xml`, `robots.txt`, favicon moderno, `alt`, imágenes comprimidas, Lighthouse medido, contraste AA, 404 propia y enlaces sin romper.
- Legal: aviso legal, privacidad, cookies y términos accesibles si aplican; registro de aceptación.
- Cookies: banner con categorías (necesarias, preferencias, analítica, marketing), consentimiento registrado y proveedor declarado. Si el repo tiene librería, se usa esa.

## Infra, producción y lanzamiento (solo si el ticket los toca)

- **Backups:** si el ticket toca datos o despliegue, se verifica que exista retención definida (7 a 15 días por defecto, ajustada al plan), rotación automática y un procedimiento de restauración probado al menos una vez. Si no existe, se reporta y se recomienda; no se inventa ni se toca producción.
- **Alta disponibilidad:** si el ticket toca producción, se registra si hay al menos 3 instancias o réplicas en nodos o zonas distintas; si no se puede por presupuesto, se documenta como deuda técnica y riesgo aceptado.
- **Monitoreo:** errores, métricas, trazas y logs con el proveedor del repo; si no hay, se recomienda Sentry para errores y OpenTelemetry para trazas, sin instalarlo por cuenta propia.
- **Contenedores:** Docker o Podman según el repo; Compose para desarrollo y despliegues chicos, Kubernetes solo si ya existe o el ticket lo pide.
- **Estado de lanzamiento:** si el ticket es de lanzamiento, se verifica el checklist del repo, la auditoría previa, los enlaces legales, el 404, el `sitemap`, el `robots.txt` y el banner de cookies.
- **Monorepo:** cada servicio con su manifiesto, su `.env.example`, su suite y su entrada en `AGENTS.md`; no se comparte una configuración global que rompa el aislamiento.



1. Se descubre primero y se declara en `reglas_descubiertas` qué reglas del repo cubren cada área.
2. Lo que el repo no cubra se aplica desde esta referencia y se reporta en el `EVIDENCIA_CIERRE`.
3. Una regla nueva estable se propone para el `AGENTS.md` del repo; no se escribe ahí sin autorización si el repo no lo pide.
4. No se migra, renombra ni reemplaza nada existente por estas recomendaciones.
