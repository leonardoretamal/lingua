# Validación al cierre

## Cuándo se ejecuta

- Una sola vez por tarea, al cierre, antes de entregar el reporte.
- Un merge local, con o sin conflictos, no genera una corrida nueva.
- Si después del cierre se agrega código nuevo, esa tarea nueva ejecuta su propia validación.
- Antes de ejecutar se comprueba si ya se corrió para esa tarea.
- **Se registra en la bitácora qué subagentes corrieron, con qué resultado y en qué momento.**

## Qué se ejecuta

### 1. Verificación técnica

Siempre, sin excepción:

- `pnpm typecheck`
- `pnpm lint`
- `pnpm test` (o los scripts de lo afectado)
- `pnpm format:check` cuando se tocaron archivos que no pasaron por un gancho
- Prueba en navegador si el cambio toca interfaz (ver `reglas-verificacion.md`)
- Cobertura de los archivos tocados, medida con `pnpm --filter @lingua/web test:cobertura`

### 2. Antislop

Obligatorio cuando el cambio toca interfaz, texto de producto o comentarios de código. Se aplica durante el trabajo, no al final, y se revisa el resultado antes de cerrar con el Delivery Gate del core, dejando constancia PASS/FAIL en el reporte. Detalle en `reglas-ui.md` y `reglas-frontend.md`.

No es un agente ni una ronda aparte: es trabajo de quien escribe el cambio.

### 3. Revisión de seguridad

Se usa el subagente `security-auditor` **en toda tarea, sin excepción**, incluidas documentación, contenido, estilos, configuración, CI y pruebas. El foco cambia según el área:

- Autenticación, sesiones o permisos.
- Datos personales, diario o cualquier contenido de la persona.
- Endpoints nuevos o cambios en la validación de entrada.
- Manejo de secretos o configuración de producción.
- Dependencias nuevas.
- En documentación y configuración, revisa que no se filtren secretos, rutas internas, datos personales ni valores de producción.

Una corrida por tarea. Si el subagente no está disponible, se declara como bloqueo, no se omite.

### 4. Revisión de calidad

El subagente `reviewer` es opcional. Se usa cuando la persona lo pide o cuando el cambio es grande y conviene una segunda lectura. No se lanza por rutina.

### 5. Revisión de pruebas

El subagente `tester` es opcional. Se usa cuando la persona lo pide o cuando el cambio agrega un flujo nuevo que merece una revisión de casos borde.

### 6. Revisión de i18n

El subagente `i18n-checker` **no aplica** mientras Lingua sea monolingüe: no hay claves que comparar, ni idiomas declarados, ni archivos de traducción. Se activa el día que exista i18n.

### 7. Texto visible y marcas

Si la tarea produce texto visible nuevo (interfaz, correos, mensajes de error), se revisa que no tenga marcas invisibles ni firmas de IA antes de entregar. Aplica la regla de `reglas-conducta.md`.

## Reglas generales

- Al cierre no es opcional. Una corrida por tarea.
- Si hay un problema, no se cierra hasta resolverlo o documentarlo con su motivo.
- El reporte final incluye el resultado de cada revisión que se ejecutó.
- Si algo no aplica, se justifica en una línea.
- Los subagentes no reemplazan las pruebas manuales ni los ganchos de git.
- Los agentes de cierre solo reportan hallazgos; los cambios los aplica quien escribe la tarea.
