# Captcha y pasos que solo el usuario puede hacer

Cuando quien prueba se encuentra un captcha (Maildrop, Yopmail u otro; mail.tm no lo pide), el usuario debe enterarse al instante para resolverlo él en la ventana del navegador.

## Quien prueba (el líder o el probador)

Se detiene en el acto: no reintenta, no toca esa pestaña, no lo rodea (otro buzón, Admin API, otra vía) ni lo resuelve.

- **Líder:** termina su turno con `ESCALACION` en ese momento (nada de seguir con otra cosa y avisar después), indicando la página que muestra el captcha (URL o buzón de Maildrop exacto), el paso del flujo y qué hará cuando esté resuelto. La continuación la lanza el orquestador con la respuesta en `respuestas_previas`.
- **Probador:** deja el navegador abierto en la página del captcha, NO libera el candado (el directorio sigue con su nombre en `owner`) y termina su informe con veredicto `DEFECTS` y el primer defecto marcado `BLOQUEO_CAPTCHA` (página, buzón, paso). Nada de cerrar la ventana ni de seguir con las demás páginas.

## El orquestador

1. **Aviso al recibir la `ESCALACION` o el informe del probador**, en el mismo turno: mensaje al usuario arriba de todo, «Hay un captcha en la ventana de Playwright, en el buzón `<buzón>@maildrop.cc`. Resuélvelo ahí y avísame» (suma `PushNotification` si está disponible), y nada de seguir con esa unidad.
2. Abre «selector»: «¿Ya resolviste el captcha del buzón `<buzón>` (unidad `<n>`)?» con «Sí, ya lo resolví» y «Todavía no». No asumas que está resuelto.
3. **«Sí, ya lo resolví»:** lanza la continuación de esa unidad (líder o probador, según quién se detuvo) con «captcha resuelto, sigue desde el correo real» en `respuestas_previas`, y borra el aviso. **«Todavía no»:** no insistas ni repitas el selector en bucle; esa unidad queda en pausa, atiende lo demás y vuelve a preguntar cuando el usuario escriba o no quede otro trabajo. Si tras el sí el captcha reaparece, es uno nuevo: repite el ciclo.
4. Si otra unidad necesita el navegador y el captcha sigue sin resolverse, el usuario decide: se espera (el candado sigue tomado) o se cierra esa ventana con `browser_close` y el paso queda declarado como no verificado. Nunca se cierra a la fuerza ni se libera el candado por cuenta propia.
5. Un candado de navegador de más de 25 min sin cambio en `owner` es `ESCALACION` (recurso colgado); al cerrar la corrida se borran los candados huérfanos.

**Aviso automático (opcional, no es señal de turno).** Mientras hay una sesión de navegador abierta se puede armar un `Monitor` sin LLM, solo shell, sobre la carpeta de salida del navegador (`~/.cache/playwright-mcp*/`) que emita una línea cada vez que un `page-*.yml` nuevo contenga "captcha", con el buzón si aparece; dura 30 minutos y se rearma mientras la sesión siga. Sirve para enterarse antes de que llegue la `ESCALACION`, no para conceder ni quitar turnos.

Lo mismo aplica a cualquier paso que solo el usuario puede hacer (login interactivo, SMS, aprobación en otra cuenta): aviso arriba de todo y selector de confirmación antes de lanzar la continuación.

## Modo autónomo (solo si el usuario lo pidió explícito)

Con "toma tú todas las decisiones por <motivo>" NO se abre el selector: el orquestador decide y lo registra en el informe final (`references/modo-autonomo.md`). Quien prueba igual se detiene y lo declara. Orden de decisiones:

1. Si el repo tiene un buzón de prueba propio sin captcha (Mailpit, consola, sandbox), cambia la unidad a ese camino y sigue.
2. Si no, un solo reintento manual de recarga (nunca un bucle) por si el captcha era pasajero.
3. Si persiste, esa verificación queda declarada como "no verificada por captcha" en el informe (paso, buzón, unidad y qué falta probar a mano) y la unidad continúa con lo que no dependa de ese correo. El ticket no se bloquea por esto.

Límite firme, también en modo autónomo: el captcha es un control de seguridad del sitio. Nadie (ni líder, ni probador, ni orquestador) lo resuelve con herramientas, servicios de terceros o scripts, ni lo esquiva con la API del proveedor de correo, otro buzón "para saltarlo" o cualquier atajo. Iniciativa significa elegir el camino legítimo alternativo o dejarlo declarado como pendiente.
