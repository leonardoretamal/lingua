# Reglas de logging

## Herramienta

- Pino en Node, a través de `apps/web/lib/registro.ts`. Desde el 01/11/2026 es el único punto de registro del servidor.
- Nivel de log por entorno: `debug` en desarrollo, `info` en producción. El nivel se controla con `LOG_LEVEL` si está definida.
- El formato es JSON en una línea, con `fecha`, `nivel`, `evento`, `traceId` y los datos del evento.
- En el cliente no hay logger propio: los errores de interfaz se muestran con un Toast y se capturan con Sentry cuando corresponde.

## Qué debe mostrar

- Inicio y fin del proceso, con la ruta, el método y la duración en milisegundos.
- Los parámetros que llegan, sin datos sensibles (ver la lista de abajo).
- La obtención de datos y el resultado de la operación, incluida la volumetría (cuántos registros).
- Los errores controlados y los inesperados, con `traceId`.
- La decisión de un proveedor de IA cuando se cae a un respaldo, con el motivo y la latencia.

## Qué nunca debe mostrar

- Contraseñas, tokens, claves, credenciales y secretos.
- Datos sensibles o personales identificables: correo completo, nombre, teléfono, dirección.
- Códigos de verificación o enlaces de restablecimiento.
- Cadenas de conexión, URLs privadas, valores de variables de entorno.
- Stack traces al cliente. En el log del servidor sí, nunca en la respuesta HTTP.

## Trazabilidad

- Cada petición genera un `traceId` (uuid) al entrar. Se propaga al log de error, a la respuesta JSON y a la etiqueta de Sentry.
- Las operaciones de IA registran además el proveedor, si fue respaldo, el motivo, la latencia y si vino de caché.
- Los eventos de dominio (lección completada, entrada de diario, reto enviado, preferencias guardadas) se registran con un nombre estable, en snake_case.

## Estructura de un evento

```ts
registrar('info', {
  evento: 'peticion_fin',
  traceId,
  datos: { ruta: '/api/progreso', metodo: 'POST', estado: 200, duracionMs: 42 },
})
```

Reglas del evento:

- `evento`: nombre estable, en snake_case, sin datos variables.
- `traceId`: obligatorio en errores.
- `datos`: objeto plano con los campos del evento, sin objetos anidados profundos ni valores de credenciales.

## Retención

- Los logs estructurados van a la salida estándar, que Vercel retiene según su plan.
- Sentry retiene los errores según su plan gratuito.
- Los logs de IA y los eventos de analítica viven en la base. Se pueden borrar los registros secundarios viejos (hard delete), nunca las entidades auditables.
