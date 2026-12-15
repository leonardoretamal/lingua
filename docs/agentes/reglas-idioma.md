# Reglas de idioma y estilo

## Idioma del repositorio

Lingua usa **español** en todo el repositorio: identificadores de código, nombres de variables, funciones, clases, archivos, carpetas, rutas, tablas, columnas, nombres de campos y mensajes de commit. Es una decisión del 01/11/2026 y una excepción documentada a la regla general de escribir identificadores en inglés.

La guía `setup-para-programar-algo.md` mantiene la prohibición de escribir identificadores y contratos en inglés en su versión de 1733 líneas. El 15/12/2026 la persona responsable ratificó D1 frente a esa regla: Lingua sigue en español y la excepción queda registrada en la matriz de trazabilidad.

Motivo: el repositorio entero está escrito en español desde la FASE 0, con rutas como `/panel` y `/api/progreso`, tablas como `user_progress` y columnas como `titulo`. Cambiar de idioma a mitad de camino produce un repositorio mixto, rompe contratos y contradice la regla de no hacer refactorizaciones no solicitadas.

Consecuencia práctica:

- No se traduce código existente.
- El código nuevo sigue en español, para no mezclar dos idiomas en el mismo archivo.
- Si en el futuro se inicia un repositorio nuevo, ese sí arranca en inglés.

## Documentación

Toda la documentación (`.md`, guías, bitácora, informes) va en español neutro latinoamericano.

## Comentarios

Los comentarios de código pueden ir en español, que es el idioma del repositorio. Se escriben solo cuando explican una decisión no evidente; no se comenta lo que el código ya dice.

## Mensajes de commit

En español y con el formato de Conventional Commits adaptado: `tipo: descripción breve en imperativo`. Tipos usados: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `perf`.

## Plantillas de PR e issues

En español, igual que el resto del repositorio. Las palabras clave que interpreta GitHub (`Closes`, `Fixes`, `Resolves`) se escriben en inglés porque son sintaxis de la plataforma.

## Estilo de escritura

Aplica a documentación, textos de interfaz, mensajes de error, comentarios de revisión y respuestas en el chat.

- Español neutro latinoamericano, con "tú". Sin voseo, sin modismos y sin jergas regionales.
- Tono claro y directo, cercano sin ser infantil.
- Sin emojis ni emoticonos.
- Prohibido el guion largo (em dash, U+2014) y el guion medio (en dash, U+2013). Para incisos se usan paréntesis, comas o un guion simple.
- Sin atribución de autoría a una IA.

## Textos de interfaz

- Todo texto visible va en español, con la terminología del producto: lección, unidad, nivel, repaso, racha, meta diaria, gramática.
- El coreano se muestra siempre con hangul, romanización y traducción, salvo la excepción documentada del emparejar en modo audio de A0.
- Los mensajes de error son amables y no contienen datos técnicos.

## Nombres de archivos

En español, en kebab-case, descriptivos: `preferencias-recordatorio.tsx`, `with-error-handler.ts`, `reglas-frontend.md`. Las excepciones son los archivos que un estándar externo fija en inglés (`README.md`, `AGENTS.md`, `CHANGELOG`, configuración de herramientas).

## Alcance de esta excepción

La excepción cubre identificadores y documentación propia. No cubre contratos externos: las variables de entorno, los nombres de proveedores, los nombres de modelos, los encabezados HTTP y las claves de configuración de terceros se escriben como los define el proveedor.
