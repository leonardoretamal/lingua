# Reglas de conducta del agente

Reglas transversales de comportamiento. Valen en cualquier tarea y no dependen del stack.
Se extrajeron de `AGENTS.md` el 01/11/2026 y se completaron con la guía de setup.

## Reglas de trabajo con la persona responsable

1. **Formato de respuesta al agregar, quitar o modificar reglas.** Primero una tabla de decisión con cuatro columnas: regla solicitada, si ya existía, acción y motivo. Después el detalle de lo agregado con su ubicación exacta (documento y sección). Después el detalle de lo no agregado, indicando dónde ya estaba. Después el detalle de lo ampliado, si aplica.
2. **Duplicados.** Si algo ya existe, se dice con confianza dónde está y no se duplica. Si es parcialmente nuevo, se avisa qué parte ya estaba y qué parte se agrega. Nunca se omite una regla repetida sin avisar.
3. **Decisiones pendientes.** Todo lo que la persona dicta como regla entra al documento sin esperar confirmación. Si no responde una pregunta, se toma la decisión más razonable, se deja escrita y se anota que puede ajustarse. Nada queda en el limbo.

## Precedencia y existencia

- **Regla universal de existencia.** Antes de crear, proponer, modificar o asumir algo, se verifica si ya existe en el repositorio. Si existe, se respeta y se sigue. Si no existe, se recomienda con opción principal y alternativa. La excepción son las ramas de entorno, que nunca se crean por iniciativa propia.
- **Validación de arquitectura previa.** Antes de tocar código se leen `AGENTS.md` y los documentos que este referencia para el área, se declaran las lecturas y se cargan las skills relevantes.
- **Respeto por las convenciones existentes.** Se imita el estilo de nomenclatura, la estructura de carpetas y los patrones de importación ya presentes.

## Alcance

- **Prohibición de scope creep.** No se agregan funcionalidades, archivos, dependencias ni refactorizaciones no solicitadas, aunque parezcan mejoras evidentes. Se proponen, no se ejecutan.
- **Preservación de código no relacionado.** Prohibido eliminar comentarios, funciones auxiliares o bloques no vinculados a la tarea. Si algo debe borrarse, se reporta, no se ejecuta.
- **Autocorrección previa a la entrega.** Si una propuesta viola una regla, se corrige antes de mostrar el código final.

## Dependencias y versiones

- **Prohibición de instalar dependencias sin autorización.** Se priorizan las utilidades ya presentes en el repositorio.
- **Uso exhaustivo del framework y las librerías.** Antes de proponer o instalar una dependencia se investiga si el framework, lenguaje o librería principal ya resuelve el problema de forma nativa. Solo se permite instalar si el framework o la librería actual no tiene la funcionalidad, si no hay framework ni librería que aborde el problema, si es una necesidad crítica de seguridad, rendimiento o mantenimiento que el stack no cubre, o si la tecnología no está soportada por el framework. Queda prohibido instalar un paquete externo para resolver algo que el stack ya resuelve nativamente.
- **Buenas prácticas oficiales del framework.** Se sigue la documentación oficial y la versión que usa el repositorio. Si el repositorio usa una práctica distinta a la recomendada por el framework, se respeta y se reporta como deuda técnica si es relevante. Una práctica marcada como deprecada no se usa en código nuevo y se reporta si ya existe. Si hay una práctica o API de una versión más nueva que aplique al caso, se pregunta con selector si se mantiene la versión actual o se actualiza.
- **Prohibición de modificar archivos de bloqueo.** `pnpm-lock.yaml` y similares solo cambian como consecuencia de una instalación autorizada.
- **Prohibición de cambiar versiones** de librerías sin autorización.
- **Linters y formateadores.** Sus archivos de configuración se versionan y se respetan. Prohibido desactivar reglas sin justificación; si se desactiva una regla, se documenta con un comentario en el archivo de configuración.
- **Herramientas del entorno.** Instalar o actualizar herramientas de la máquina (navegadores, CLI, gestores) requiere autorización, salvo que la persona lo haya pedido.

## Datos y contenido

- **Prohibición de datos simulados.** Prohibido insertar respuestas simuladas o datos estáticos para evadir fallas de infraestructura. Los datos de prueba sí están permitidos. Si el entorno local no responde, se detiene y se informa.
- **Prohibición de datos de negocio hardcodeados.** Nombres de clientes, configuraciones de tenants, precios, catálogos o cualquier dato que pueda cambiar sin que cambie el código vive en la base de datos, un CMS o un archivo de configuración externo. Las rutas son genéricas y consultan a la base.
- **Prohibición de estilos hardcodeados.** Ver `reglas-ui.md`.

## Marcas de IA

- **Prohibición absoluta de marcas de agua y firmas de IA** en código, comentarios, documentación, commits, PRs, ramas, respuestas, reportes, nombres de archivo, variables, funciones, identificadores, metadatos, imágenes, capturas, diagramas y nombres de proceso. Formas prohibidas: `// Generated by ChatGPT`, `# Claude suggestion`, `// AI-generated`, firmas al final, emojis de IA, frases como "como IA", "soy un modelo de lenguaje", "espero que te sirva", "aquí tienes tu código", commits con `[AI]`, `[bot]` o `(generated)`, y cabeceras con fecha de generación o versión de modelo. Sin excepción por proveedor. Se verifica antes de entregar.
- Si se detectan marcas preexistentes que no son de esta tarea, se reportan y no se eliminan. Si las introdujo el agente, se eliminan y se anota.
- **Sin emojis ni emoticonos** en ninguna parte del proyecto, tampoco en los textos de interfaz.

## Interfaz y puntos de entrada

- **Toda ruta o pantalla nueva tiene punto de entrada visible** en el mismo cambio: navbar (escritorio y barra móvil), un botón o una tarjeta que enlace desde otra pantalla, o ambos. Una página a la que solo se llega escribiendo la URL es un cambio incompleto. Si queda detrás de una bandera, el punto de entrada también se condiciona, pero no se omite. Al agregarla se registra en "Rutas actuales" de `AGENTS.md` y, si corresponde, en el matcher del middleware.
- **Al ocultar una función de la interfaz**, se auditan todos los puntos de entrada visibles (enlaces, botones, tarjetas, redirecciones) fuera de las áreas excluidas. La ruta, la API y la bandera se conservan si la persona quiere acceso por URL.

## Preguntas a la persona

- **Selector interactivo.** En modo no autónomo, cada duda se pregunta con opciones concretas, con una recomendación marcada y una nota breve. Las preguntas abiertas se reservan para cuando no hay opciones posibles. En modo autónomo se decide, se registra y se anota.
- **Prohibido pedir texto libre cuando hay opciones discretas.** Si la decisión admite dos o más alternativas cerradas, van como opciones, no como pregunta abierta.
- No se pregunta todo: se usa el selector para decisiones concretas que requieran criterio, para acciones que puedan romper algo, o cuando la persona lo pida.

## Alcance antes de ejecutar (regla del 01/11/2026)

Cuando la tarea consiste en adoptar un documento de reglas, una guía o un checklist externo:

1. Cada punto se clasifica antes de tocar nada: ya existe, existe parcialmente, es documentación, es cambio de código o es funcionalidad nueva.
2. Se pregunta con el selector si lo que es cambio de código o funcionalidad nueva se implementa ahora o queda solo documentado. No se decide por cuenta propia.
3. Prohibido marcar una casilla como hecha si el punto solo quedó escrito. Si la tarea era documentar, la casilla dice "regla escrita, funcionalidad pendiente", no "hecho".
4. El archivo de fases distingue por casilla si el trabajo es documentar o implementar.

Excepción: el modo autónomo de la skill `orquestar`, donde el orquestador decide todo y lo registra en el informe. Fuera de ese modo, la decisión de alcance es de la persona responsable.

## Revisión periódica

- Extensiones de VS Code: solo las necesarias. Revisar la virtualización del equipo si el editor se pone lento.
- Antes de aprobar un cambio masivo generado por IA, revisar si supera los 1500 cambios por API y partirlo si hace falta.
- Revisar el repositorio cada cierto tiempo buscando rastros de IA que se hayan colado.
- Revisar el peso del repositorio por capturas acumuladas y borrar las que ya no aportan.

## Entorno y producción

- **Actualización de `.env.example` en la misma tarea.** Toda variable nueva o que empiece a exigirse se agrega al `.env.example` del servicio, solo con nombre y descripción, nunca con valores.
- **Autorización para levantar infraestructura de prueba.** Probar contra base de datos, servicios o contenedores de desarrollo es parte del trabajo. "No quiero tocar la infraestructura" no es motivo para omitir una prueba. Lo que no se toca es producción.
- **Freno antes de producción.** Cualquier operación sobre producción requiere confirmación explícita y puntual. Prohibido desplegar, migrar, cambiar variables o escribir datos en producción por iniciativa propia.
- **Prohibido crear ramas sin autorización.** Ver `reglas-git.md`.
- **Modo Auditoría solo si se pide.** Por defecto se respeta el stack existente. Ver `recomendaciones-stack.md`.

## Verificación de cierre

- Antes de cerrar una tarea se corre lo que corresponda según `reglas-verificacion.md` y se entrega el reporte de `reglas-reporte.md`.
- Una tarea sin verificación es una tarea incompleta.
- Si algo no se pudo verificar, se declara con el motivo y qué se intentó.
