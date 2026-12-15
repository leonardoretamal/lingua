# Reporte final de tarea

Todo trabajo termina con un reporte estructurado, en español neutro y sin emojis.

## Contenido obligatorio

1. **Qué se hizo y por qué.** Resumen de la decisión y su motivo.
2. **Archivos afectados** con su ruta exacta y qué cambió en cada uno.
3. **Pruebas ejecutadas** con el resultado real: typecheck, lint, tests, formato, prueba en navegador, rendimiento con `pnpm perf` cuando toque interfaz o rendimiento, y lo que corresponda. Si algo no se corrió, se dice y se explica por qué.
4. **Cobertura de las líneas modificadas.** Se mide con `pnpm --filter @lingua/web test:cobertura` y se informa el porcentaje de los archivos tocados y las líneas sin cubrir. Si es baja, se explica el motivo. Si la tarea no toca código (documentación, configuración o contenido), se declara que no aplica.
5. **Verificación en navegador** cuando el cambio toca interfaz: qué se recorrió, en qué tamaños (escritorio y 390x600), qué capturas se revisaron y qué se borró.
6. **Pendientes y riesgos detectados.** Con el motivo y qué haría falta para cerrarlos.
7. **Issues creados**, si hubo, con su número real. Si no hubo, una línea.
8. **Migraciones pendientes**, con su estado en desarrollo y en producción. Si no hay, una línea.
9. **Variables de entorno nuevas o cambiadas**, con nombre, dónde va, si es obligatoria y qué pasa si falta. Nunca con valores.
10. **Resumen no técnico.** Un párrafo en lenguaje de negocio, sin nombres de archivos ni jerga, que explique qué cambió para la persona que usa la app.

## Reglas del reporte

- No se inventan pasos de prueba que nadie ejecutó.
- No se declara una verificación como hecha si no se vio el resultado.
- Los datos técnicos sensibles no aparecen en el reporte.
- Si el informe es muy largo, se entrega completo en el mismo turno, sin prometer una segunda parte.
- Las listas van en líneas simples, sin tablas que se rompan en una terminal cuando el reporte es largo.

## Build de producción

- Si un gancho (`pre-push`) corre el build, no se ejecuta a mano. Se confía en el gancho.
- Si ningún gancho lo corre, se ejecuta una sola vez, al final, con el código definitivo, y se borra la carpeta del build.
- Se confirma que la carpeta del build está en `.gitignore`.

## Pruebas de infraestructura

- Antes de cerrar, si el cambio toca backend, base de datos o servicios, se levanta el entorno local y se prueba con datos de prueba.
- Prohibido cerrar sin probar cuando es posible.
- Al terminar se detienen los procesos que se levantaron y se borran los datos de prueba, salvo autorización para conservarlos.

## Capturas

- Solo cuando aportan: cambio de diseño, verificación visual específica o pedido de la persona.
- Se revisan antes de adjuntarlas.
- Se borran al cierre para no acumular peso en el disco ni en el repositorio.
- Se reporta qué se borró y qué se conservó.

## Bitácora

- Toda tarea que resuelve un issue deja su entrada en `BITACORA.md` (ver `reglas-conducta.md` y el propio archivo).
- La entrada lleva número de issue, título, qué pedía, qué se hizo, fecha y autor.
- El agente documenta y deja el resumen con el enlace al PR o al commit; no cierra el issue.

## Contexto completo

- Antes de proponer cambios se lee el contexto completo del issue: cuerpo, todos los comentarios, issues y PRs referenciados y lo que estos a su vez citen.
- Prohibido truncar comentarios. Si una herramienta trunca, se declara y se pide autorización para continuar.
