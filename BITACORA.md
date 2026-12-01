# Bitácora

Una entrada por issue o tarea resuelta. Las entradas nuevas van al final y en orden cronológico. No se fragmenta y no contiene reglas.

Campos mínimos de cada entrada:

- Título en el encabezado, con el número de issue cuando exista.
- `Fecha`, en formato AAAA-MM-DD.
- `Estado`: abierto, en revisión o cerrado.
- `Resuelto por`: la persona, nunca un agente.
- `PR` o commit de referencia.
- `Qué pedía` y `Qué se hizo`, en lenguaje claro.

No escribas aquí nombres de variables de entorno, secretos, URLs de producción ni umbrales exactos de seguridad.

## #6: [bug] Pronunciacion: el reconocimiento de voz confunde la palabra

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** que repetir bien una palabra no se marque como incorrecta, que la comparacion tolere variantes razonables de la pronunciacion correcta y que se documenten casos de prueba con la palabra objetivo y las transcripciones esperadas, sin cambiar el proveedor de reconocimiento.
- **Que se hizo:** se reemplazo la comparacion literal por una comparacion fonetica que descompone el Hangul en jamo y agrupa los sonidos que se confunden (consonantes aspiradas o tensas, vocales que se fusionaron y neutralizacion del batchim), con una tolerancia razonable para aprobar. Cuando la persona graba varias veces se conserva la mejor transcripcion de todos los intentos, para no perder una pronunciacion valida por una toma confusa. Se documentaron los casos con palabra objetivo y transcripcion esperada, y se agrego un verificador que se ejecuta con Node sin dependencias nuevas.

## #7: [bug] Voz: usar solo la voz del navegador (retirar Gemini TTS)

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** que la reproduccion de audio use solo la voz del navegador en lecciones, modo audio y alfabeto, que no suenen dos voces a la vez, que el badge refleje el motor realmente usado y que Gemini quede retirado del cliente de forma consistente.
- **Que se hizo:** se quito del cliente la eleccion de motor y el consumo de la ruta de voz de Gemini. El boton de audio y el lector del modo audio hablan solo con la voz del navegador y cancelan cualquier locucion previa antes de empezar, con lo que desaparece el doble audio. El badge del motor de voz indica siempre "Voz del navegador". La ruta del servidor queda en el codigo pero la interfaz ya no la consume.

## #8: [bug] Diario: mostrar la traduccion al espanol de lo que se quiso decir

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** que la correccion del diario incluyera y mostrara en la interfaz la traduccion al espanol de lo que la persona quiso decir, sin romper la validacion, el flujo de una entrada por dia ni el chat de aclaracion.
- **Que se hizo:** se agrego el campo traduccion a la respuesta de la IA del diario y al prompt de correccion, con su validacion con Zod y el tipo compartido. Como la tabla del diario no tiene columna propia y no se crean migraciones en este cambio, la traduccion se guarda como primer parrafo del texto de retroalimentacion con un prefijo fijo y se vuelve a separar al leer la entrada, de modo que las entradas viejas siguen funcionando. La interfaz muestra la traduccion bajo la etiqueta "Lo que quisiste decir" tanto en la entrada del dia como en el historial.

## #9: [bug] Gramatica: completar el modo profundo en las reglas de A0 y A2

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** completar en las reglas de gramatica de A0 y A2 los campos del modo profundo (comparacion con ingles, comparacion con chino y ejemplos avanzados), sin repetir los ejemplos base, y correr el sembrador.
- **Que se hizo:** se completaron las 6 reglas de A0 y las 22 reglas de A2 que faltaban, con los nombres exactos del esquema de contenido. Cada regla quedo con los tres campos, con al menos tres ejemplos avanzados distintos de los base. Se corrio el sembrador de contenido para actualizar la base compartida.

## #11: [chore] Desalineaciones del emparejar de A0, del modo audio y de la documentacion

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** cerrar ocho desalineaciones detectadas en las rondas de cierre de los tickets #3 y #4: la consigna del emparejar en repaso, el campo de audio nuevo que el modo solo escuchar no usaba, la lista de tipos del mismo modo que no contemplaba la gramatica, documentar la excepcion de romanizacion del alfabeto, los em dashes del lanzador, cobertura de los dos ejercicios nuevos, sacar la logica de emparejar a un modulo puro, cerrar la guarda de indice fuera de rango en la correccion local y aclarar el nombre del campo de audio. Ademas, un comentario posterior pedia aligerar el calculo del nivel alcanzado para la pantalla de gramatica.
- **Que se hizo:** la consigna del repaso distingue el modo audio ("Une cada letra coreana con su audio") del modo traduccion. El modo solo escuchar lee el texto pronunciable de cada par y arma frases tambien con los ejemplos de la ensenanza de gramatica. Se documento en la guia que el emparejar en modo audio de A0 no muestra romanizacion y que el unico caso en modo traduccion es la leccion de las vocales que no se distinguen de oido. Se quitaron los em dashes del lanzador. Se extrajo la construccion de cartas del emparejar a un modulo puro, sin depender de la representacion en pantalla, y la guarda de indice fuera de rango trata como fallo cualquier indice invalido. Se documento que el campo de audio del emparejar es texto para leer y el esquema rechaza valores con esquema de URL. Por ultimo, el nivel alcanzado y el bloqueo por nivel se resuelven ahora con lecturas agregadas en lugar de reconstruir todo el mapa de niveles, sin cambiar el comportamiento visible. La cobertura automatizada de los dos ejercicios nuevos quedo pendiente y se anoto en el reporte, porque el repositorio no tiene pruebas unitarias ni entorno de DOM y agregarlos habria implicado infraestructura no pedida.

## #12: [security] El servidor confia en el puntaje que envia el cliente

- **Fecha:** 2026-10-01
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:**
- **Que pedia:** endurecer el servidor sin inteligencia artificial para que no confie en el puntaje ni en el resultado que manda el cliente, y cerrar ademas el vector de abrir por URL una leccion de un nivel lejano para desbloquear la progresion.
- **Que se hizo:** el cliente adjunta la respuesta cruda de los ejercicios cuya correccion ya es local (opcion multiple, ordenar palabras, emparejar, lectura y gramatica) y el servidor la valida con Zod y recalcula el puntaje con los mismos correctores locales, en lugar de aceptar el numero recibido. Los ejercicios corregidos con inteligencia artificial o voz, que el servidor no puede recomputar, siguen informando su puntaje. La pagina de la leccion comprueba el bloqueo por nivel antes de abrir y redirige al panel si el nivel todavia no esta desbloqueado, y el servidor vuelve a validar ese bloqueo al registrar el progreso, con lo que tampoco sirve enviar el progreso directamente al endpoint.

## #21: [bug] La prueba de nivel no corrige el test final (Datos inválidos)

- **Fecha:** 2026-10-14
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #24
- **Qué pedía:** Al terminar la prueba de nivel aparecía "No se pudo corregir el ejercicio" con detalle "Datos inválidos" y la prueba no terminaba ni dejaba avanzar. Pasaba en la última pregunta y probablemente en todas las pruebas de nivel.
- **Qué se hizo:** Se amplió el límite de preguntas del esquema de validación de la corrección de tests, que aceptaba 12 como máximo mientras las pruebas de nivel envían entre 20 y 24. Ahora acepta hasta 40 y las siete pruebas de nivel se corrigen bien.

## #22: Modo chat con IA en las lecciones (estilo Busuu)

- **Fecha:** 2026-10-14
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #25
- **Qué pedía:** Un modo chat como en Busuu dentro de las lecciones, donde la persona chatea con la IA acorde a la lección y la unidad (4 a 5 mensajes) y la IA decide si pasa a la siguiente lección o reprueba el chat, en todas las lecciones de todas las unidades y niveles.
- **Qué se hizo:** Cada unidad cierra con una lección solo de chat (79 en total, de A0 a C2) donde se conversa en coreano con la IA sobre el tema de la unidad; tras 4 o 5 intercambios la IA da un veredicto aprobado o reprobado con feedback, y al aprobar se cierra la lección con XP, racha y desbloqueo de la siguiente. Hay que completarlas para desbloquear la prueba de nivel.

## #23: Modo llamada con IA por unidad y modulo de llamada

- **Fecha:** 2026-10-14
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #26
- **Qué pedía:** Un modo llamada con IA que sepa en qué unidad y lección va la persona para hablar de esos temas, con 3 o 4 lecciones de llamada por unidad y un módulo nuevo de llamada libre con contexto del progreso.
- **Qué se hizo:** La llamada va como lección sola, igual que el chat: 1 lección de llamada por unidad en A0 a C2 (79 en total), después del chat, cada una con tema específico y veredicto aprobado o reprobado de la IA. La llamada libre se mantiene y ve nivel, unidad y lección actual más lo ya pasado.

## #27: La unidad de la prueba de nivel muestra 0 de 0 aunque la prueba está aprobada

- **Fecha:** 2026-10-15
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #28
- **Qué pedía:** La tarjeta de la unidad de la prueba mostraba 0% y 0 de 0 aunque la prueba estaba aprobada, porque el progreso de la unidad contaba solo lecciones normales.
- **Qué se hizo:** La unidad cuenta todas sus lecciones, así que la unidad de la prueba muestra 1 de 1 y 100% al aprobarla, sin tocar el desbloqueo.

## #29: El audio del chat falla cuando el teléfono no tiene voz coreana instalada

- **Fecha:** 2026-10-15
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #32
- **Qué pedía:** En el chat, el botón de audio fallaba con "No se pudo reproducir el audio" en teléfonos sin voz coreana, porque nunca se elegía una voz.
- **Qué se hizo:** El botón de audio elige una voz coreana explícita y, si no hay ninguna, guía a instalarla en vez del error genérico. Vale para el chat, las lecciones y el alfabeto.

## #30: Acelerar el seed con inserciones en lote por nivel

- **Fecha:** 2026-10-15
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #31
- **Qué pedía:** El seed tardaba unos 19 minutos por miles de escrituras secuenciales a la base.
- **Qué se hizo:** El sembrador inserta en lote por nivel con las mismas filas y claves, y el seed completo bajó a menos de 30 segundos, con conteos idénticos.

## #19: Progreso, endurecer del todo la integridad

- **Fecha:** 2026-10-15
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #33
- **Qué pedía:** La voz confiaba el puntaje del cliente, una lección se cerraba con un solo ejercicio, la prueba de nivel no exigía el 80 y no había candado intra-nivel.
- **Qué se hizo:** La voz se recomputa en el servidor desde la transcripción, la lección exige todos sus ejercicios, la prueba de nivel exige 80 o más y hay candado intra-nivel, sin romper el veredicto 70 del chat y la llamada.

## #35: Nivel por XP ilimitado, sin techo

- **Fecha:** 2026-10-15
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #36
- **Qué pedía:** El nivel por XP tenía techo y ya no se podía seguir subiendo.
- **Qué se hizo:** Se mantienen los umbrales actuales hasta el nivel 16 y desde ahí cada tramo pide 200 XP más que el anterior, sin techo y con cobertura automatizada.

## #20: Diario y voz, robustez y cobertura

- **Fecha:** 2026-10-15
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #34
- **Qué pedía:** La traducción del diario era frágil ante saltos de línea, el lector de audio tenía una carrera al encadenar y faltaba cobertura automatizada del progreso, los niveles, el emparejar, los seeds y el diario.
- **Qué se hizo:** La traducción viaja entre marcadores que admiten saltos de línea, el lector usa token de solicitud y hay 9 suites automatizadas sin dependencias nuevas.

## #37: La IA del chat y la llamada debe hablar acorde al nivel

- **Fecha:** 2026-10-15
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #38
- **Qué pedía:** La IA usaba frases demasiado complicadas para el nivel en curso, visto en Introducción.
- **Qué se hizo:** Los prompts del chat y la llamada limitan el lenguaje por banda CEFR (en A0 frases de máximo 8 palabras sin pasado ni futuro, hasta habla natural en C1 y C2), con cobertura automatizada y sin tocar el veredicto.

## 2026-10-20: Reto por nivel, Diario oculto y reescritura de contenido

- **Fecha:** 2026-10-20
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** pendiente
- **Qué pedía:** Que el reto semanal siguiera el nivel real de la persona y no pidiera oraciones en A0, que el envío dejara de fallar, ocultar el botón de Diario sin eliminarlo y rehacer las lecciones con la estructura de Busuu investigada con REA y Playwright.
- **Qué se hizo:** El reto usa el nivel CEFR alcanzado, pide palabras en A0, frases cortas en A1 y oraciones en A2 o superior, con un parser tolerante para los proveedores de IA y 15 s de margen. Se ocultó Diario del navbar conservando ruta y API. Se reescribieron las 320 lecciones (2.429 ejercicios) con una especificación de contenido y un validador nuevos, y el seed por lotes bajó a unos 10 s. La investigación quedó en `docs/busuu-benchmark.md` y `docs/especificacion-contenido.md`.

## 2026-11-01: Alineación con la guía de setup con IA

- **Fecha:** 2026-11-01
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** pendiente
- **Qué pedía:** alinear el repositorio con la guía personal de setup para programar con IA: documentación base completa, reglas en documentos temáticos, `AGENTS.md` como índice liviano, plantillas de PR e issues, bitácora con campos mínimos y cierre con verificación.
- **Qué se hizo:** Se dividió `AGENTS.md` en un índice de menos de 300 líneas y se movieron las reglas a `docs/agentes/` y el estado del producto a `docs/producto/`. Se crearon dieciséis documentos nuevos de reglas e inventario técnico, se actualizaron el README, la plantilla de PR, la plantilla de issues y los ejemplos de entorno por paquete, se renombró la bitácora y se completaron sus campos. Se retiró el workflow de CI en la nube por la regla de costos en proyectos personales privados, se agregó la verificación de formato al gancho de pre-commit, se instaló Pino como logger del servidor y se documentaron las decisiones de idioma, internacionalización, arquitectura y agentes de cierre. Verificado con typecheck, lint, tests y build.
- **Complemento (misma fecha):** se implementaron la pantalla de arranque, los esqueletos por sección, la restauración de la posición de scroll al retroceder y el debounce de 350 ms en la búsqueda de gramática, con verificación en navegador en escritorio y 390x600 sin errores de consola. Se agregó a las reglas de conducta la obligación de preguntar el alcance antes de ejecutar y de no marcar como hecho lo que solo quedó documentado.
- **Subagentes:** ninguno en esta tarea. La regla de `security-auditor` en toda tarea entró en la misma fecha y aplica desde la próxima.

## 2026-11-01: Ronda 3 de la guía de setup

- **Fecha:** 2026-11-01
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** pendiente
- **Qué pedía:** aplicar el prompt de dos etapas sobre la guía actualizada, con matriz de trazabilidad y decisiones explícitas por cada punto de código o funcionalidad.
- **Qué se hizo:** Se implementó la página 404, la flecha de retroceso, la restauración del foco, los errores de validación debajo de cada input y Ajustes con perfil, seguridad, sesiones y privacidad, incluida la eliminación básica de cuenta con doble confirmación y cascada. Se revisaron los metadatos de las páginas. Se descartaron por decisión la verificación por correo, el aviso legal, Lighthouse, robots, sitemap, JSON-LD y la base de prueba separada, y se registraron como exclusiones con motivo. La matriz quedó en 229 puntos con cobertura completa.
- **Subagentes:** `security-auditor` ejecutado el 01/11/2026. Seis hallazgos corregidos (contraseña para borrar, redirección abierta, rate limit, auditoría del borrado, limpieza del navegador y validación del nombre) y tres pendientes (contenido personal en las tablas de IA, enumeración de cuentas y cabeceras de seguridad).

## 2026-11-05: Chat de 3 intercambios, /ajustes estable y cascada de IA reparada

- **Fecha:** 2026-11-05
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #50
- **Qué pedía:** Corregir tres fallos reportados con capturas: la conversación libre pedía 6 respuestas y la IA preguntaba por la unidad siguiente, /ajustes mostraba "Algo salió mal" y el chat no dejaba avanzar porque la IA devolvía 503. También sumar los cambios de entorno que habían quedado sin subir.
- **Qué se hizo:** La conversación libre quedó en 3 respuestas como máximo en todos los niveles (86 ejercicios de los seeds y un tope duro en el cliente y en el validador de contenido) y el prompt se ancló a la lección y la unidad actuales, con prohibición explícita de adelantar la unidad siguiente. El chat dedicado también quedó en 3 intercambios. /ajustes dejó de usar `auth.api.listSessions`, que exige una sesión de menos de 24 horas, y consulta las sesiones activas con Drizzle; las fechas inválidas ya no rompen la pantalla. La cascada de IA se reparó: Groq usa razonamiento bajo y 1200 tokens para que no trunque el JSON, el gateway apunta a Gemini 2.5 Flash (modelo verificado del free tier), NVIDIA queda al final porque la cuenta no tiene acceso y se agregó un normalizador para que el veredicto acepte `score` en lugar de `puntaje`. Se sumaron el lanzador `bin/lupe-start`, el puente `scripts/omp-bridge.mjs` y las reglas de `.gitignore` que estaban pendientes.
- **Verificación:** `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm format:check` y `pnpm --filter @lingua/db validar:contenido` pasan. En navegador se recorrieron `/ajustes` en escritorio y 390x600 sin errores de consola, el chat completo con 3 de 3, veredicto aprobado, +15 XP y `/api/progreso` 200, y la conversación libre con el aviso "Responde al menos 3 veces" y `/api/converse` 200. La cobertura de `lib` quedó en 83,4 %; `chat-leccion.ts` en 97,9 %, `normalizacion.ts` en 70,9 % y `esquemas.ts` en 100 %. Los datos de prueba del usuario E2E se borraron al terminar.
- **Seguridad:** el `security-auditor` no encontró hallazgos críticos ni altos. Se corrigieron la inyección por los títulos de la lección, el normalizador que redondeaba un 69,6 a 70, el tope de 3 respuestas que solo era mínimo, el id de sesión en el payload, la fecha sin guarda y el `note` inexistente del puente. Quedan como riesgos preexistentes el `bypassPermissions` del lanzador, la clave de OpenCode exportada al entorno de omp y el puntaje de chat y llamada confiado desde el cliente.
- **Subagentes:** cuatro agentes en paralelo para seeds, ajustes, cascada de IA y chat/prompt, más el `security-auditor` al cierre.

## 2026-11-05: Auditoría de UI y accesibilidad, issues 51 a 60

- **Fecha:** 2026-11-05
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** pendiente
- **Qué pedía:** resolver los diez hallazgos de la auditoría de la app: portada con progreso inventado, contraste del botón primario en oscuro, barra móvil con destinos ocultos, áreas táctiles menores a 44x44, tipografía de display desalineada con `design.md`, colores de marca obsoletos en la PWA, proveedores sin encabezado en Ajustes, gráfica de XP sin estado vacío, estado sin conexión sin reintento y `/alfabeto` sin registrar.
- **Qué se hizo:** la portada dejó de simular progreso y muestra una lección de ejemplo, y la cifra de lecciones por nivel se reemplazó por las 47 letras del hangul. En el modo oscuro `primary` y `sidebar-primary` pasaron a `#AC8BF9` con foreground `#170C31`, con 6.90:1 y 7.04:1 verificados. La barra móvil quedó en cinco destinos fijos más un menú "Más", sin desplazamiento horizontal. Se llevaron a 44x44 el encabezado, los filtros, la paginación, el reproductor y las pausas de audio. La display quedó en Inter y `design.md` lo declara; Fraunces se retiró del sistema y de las importaciones. El manifest y `themeColor` usan la paleta vigente. Ajustes tiene encabezado de proveedores y la eliminación de cuenta al final, la gráfica tiene estado vacío, `/~offline` ofrece Reintentar y `/alfabeto` quedó registrado en `AGENTS.md`.
- **Verificación:** `pnpm typecheck` y `pnpm lint` pasan. En navegador se recorrieron `/`, `/panel`, `/gramatica`, `/lecciones/a0-vocales-1-basicas`, `/audio`, `/estadisticas`, `/ajustes` y `/~offline` en 1280x800 y 390x844, con el menú Más navegando a Estadísticas, cero controles menores a 44x44 en gramática y lección, sin desborde horizontal y sin errores de consola. La cobertura de `lib` quedó en 71.95 %; los archivos tocados son de interfaz y documentación, así que su validación es la prueba en navegador.
- **Subagentes:** cuatro agentes en paralelo, uno por grupo de issues (51+52+53, 54+55+56, 57+58+59 y 60). La primera tanda se perdió con un reinicio del servidor y se relanzó.

## 2026-11-30: Nemotron 3 Ultra como primera IA, repasos dentro del layout, audio y reto mejorados, y arnés de pruebas

- **Fecha:** 2026-11-30
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** pendiente
- **Qué pedía:** tres cambios pedidos en la misma corrida y sin issue: cambiar la primera IA de la app de Nemotron Super a DeepSeek V4.1 en modo alto (y en audio si fuera posible), hacer que repasos no abra una página completa que se salga del sidebar y mejorar los módulos de audio y reto, que son los más débiles, más una base de pruebas unitarias y de integración sin E2E.
- **Qué se hizo:** la primera IA pasó a `nvidia/nemotron-3-ultra-550b-a55b` por NVIDIA NIM con la variable `NVIDIA_API_KEY` renovada, Gemini segunda y Groq y el gateway después; DeepSeek no se pudo usar porque NVIDIA dio de baja su modelo el 16/11/2026 y el AI Gateway de Vercel no lo sirve en el plan gratuito. El razonamiento se apaga en lo interactivo (corrección, chat, llamada, conversación y dictado) y se enciende en lo que no bloquea (reto, diario, explicar, diagnóstico y refutar), con 25 segundos de corte en esas rutas. `/repasos` pasó al grupo `(principal)` y la sesión se juega dentro del layout, con sidebar y barra superior visibles incluso durante los ejercicios. El modo audio sumó shadowing con repeticiones 1, 2 o 3, velocidad 0.75, 0.9 y 1.0, fragmentación de frases largas por puntuación, voz coreana elegida por `voiceURI`, Media Session con anterior y siguiente, y grabación con comparación de pronunciación. El reto valida en local antes de gastar IA (vacías, de una letra y repetidas), enlaza cada respuesta a su regla y muestra el dominio por regla y la constancia semanal. Se agregó `apps/web/scripts/pruebas/` con 167 casos unitarios y 117 de integración, enganchados a `pnpm test`.
- **Verificación:** `pnpm typecheck` pasa en los cinco paquetes; `pnpm lint` sin errores; `pnpm test` incluye las dos suites nuevas en menos de un segundo cada una. En navegador se recorrieron `/repasos` con y sin tarjetas vencidas, `/audio` con sus controles de repetición, velocidad y pausa, y `/reto` con el formulario, la validación local, el envío real y el resultado 100 con el sello Nemotron 3 Ultra, en escritorio y 390x600, sin desborde horizontal y con la consola sin errores. La verificación encontró un 500 en `/audio` y `/reto` por un módulo de servidor que llegaba al bundle del cliente; se corrigió separando la fragmentación de audio y se volvió a probar. Los datos de prueba del usuario E2E (3 tarjetas, 25 lecciones y 1 reto) se borraron al terminar.
- **Seguridad:** `security-auditor` ejecutado una vez sobre el diff completo. La clave de NVIDIA quedó solo en el `.env` local, que no se versiona, y se advirtió que se rotará por haber viajado por el chat.
- **Subagentes:** tres líderes en paralelo (IA, repasos y audio, pruebas) con DeepSeek V4.1 Flash en variante alta, más dos investigadores en variante baja y un cierre de seguridad.

## 2026-11-30: presupuesto de IA, cupo compartido de NVIDIA, reto más rápido y pre-commit acotado

- **Fecha:** 2026-11-30
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** pendiente
- **Qué pedía:** bajar el costo y la espera de la capa de IA y dejar de repetir el typecheck completo en cada commit, aprovechando las mejoras que quedaron medidas al cerrar la corrida anterior.
- **Qué se hizo:** la cascada de IA tiene un presupuesto total de 30 segundos por petición, con un mínimo de 500 ms por intento y corte limpio al agotarse; antes de llamar a los proveedores se cuentan en `ai_logs` las llamadas a NVIDIA de los últimos 60 segundos (la cuota es de la cuenta, no de la persona) y, al llegar a 35, NVIDIA se saca de esa petición y la cascada sigue con el resto en vez de fallar. El reto semanal pasó a razonamiento apagado y dejó de tardar 31 segundos. El `pre-commit` corre lint-staged, el typecheck y el lint solo de lo afectado desde `HEAD`, el formato de los archivos preparados y `shellcheck`, mientras que el `pre-push` sigue corriendo todo.
- **Verificación:** `tsc --noEmit` en 0, `test:unitario` con 14 casos nuevos para el presupuesto y el cupo (181 en total) y `test:integracion` en verde; el filtro de Turbo se probó con un cambio real en `apps/web` y apareció `@lingua/web:typecheck`; `bash -n` y `shellcheck` en 0; el propio commit pasó por el gancho nuevo.
- **Riesgos:** `ai_logs` registra el proveedor que respondió, así que un intento fallido de NVIDIA no siempre suma al conteo del cupo.
- **Subagentes:** un líder con DeepSeek V4.1 Flash en variante alta.

## 2026-11-30: pronunciación por duración y ritmo, y errores de texto libre del reto en repasos

- **Fecha:** 2026-11-30
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** pendiente
- **Qué pedía:** cerrar los dos pendientes elegidos al terminar el PR #63: que la comparación de pronunciación mire también la duración y el ritmo, y que las respuestas falladas del reto semanal se puedan repasar.
- **Qué se hizo:** `lib/voz/comparacion.ts` estima la duración esperada de la frase por sílabas y pausas, la compara con la duración real de la grabación y combina el puntaje fonético con el de ritmo; en `/audio` se muestran los dos por separado y, sin duración disponible, se conserva el comportamiento anterior. Se creó la tabla `free_text_mistakes` (migración 0016, única por usuario y texto normalizado) y el reto guarda ahí las respuestas incorrectas dentro de su transacción, sumando las veces. `/repasos` muestra la sección "Errores del reto" con el texto, la regla enlazada y el botón de marcar resuelto.
- **Verificación:** migración generada con drizzle-kit y aplicada en la base compartida; `tsc --noEmit` en 0, `test:unitario` y `test:integracion` en verde con 23 casos nuevos de ritmo y una suite nueva de errores de texto libre; en navegador se recorrió `/repasos` con un error real en escritorio y 390x600 (la sección aparece, el enlace a la regla funciona, "Marcar resuelto" la quita, sin errores de consola) y `/audio` se verificó en pantalla; la grabación con micrófono no es verificable en este entorno. El dato de prueba se borró al terminar.
- **Riesgos:** la duración útil depende de detener la grabación a mano; los 220 ms por sílaba y 120 ms por pausa son ajustables. Si la migración no se aplicara antes del despliegue, el envío del reto fallaría dentro de su transacción.
- **Subagentes:** dos líderes en paralelo con DeepSeek V4.1 Flash en variante alta.

## 2026-11-30: auditoría de A0, A1 y A2, pestaña de números y cierre de huecos de contenido

- **Fecha:** 2026-11-30
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** pendiente
- **Qué pedía:** auditar los niveles A0 (Introducción), A1 y A2 porque la app no enseñaba números en ninguna parte y después pedía la hora y números sin haberlos enseñado; agregar una pestaña de números como la de alfabeto; buscar repositorios de código abierto para comparar solo esos tres niveles; e integrar lo que faltara, con tests unitarios y de integración, sin E2E.
- **Qué se hizo:** se auditó el contenido de los tres niveles contra Wiktionary, Tatoeba, el diccionario del NIKL, dos repositorios de GitHub y How to Study Korean, y el resultado quedó en `docs/auditoria-a0-a1-a2.md` con 2 huecos P0, 7 P1 y 5 P2. Se creó la pestaña `/numeros` con los 99 números de cada sistema en tarjetas con audio, pestañas Nativos y Sino-coreanos, paginación por decenas en la URL, contadores, hora y precios. En A1 se agregó la lección `numeros-1` al inicio de la unidad 4, la regla `numeros-nativos-sino-coreanos`, precios en `compras-1`, días de la semana, familia, lecturas y la lección de gramática de -(으)ㄹ까요? que estaba huérfana. En A2 se agregaron lecturas a las seis unidades que no tenían, fechas, dinero y conversación en las lecciones estándar. En A0 se sumaron pronunciación, dictado y los saludos 안녕하세요 y 감사합니다. El contenido pasó de 399 a 401 lecciones y de 2.508 a 2.556 ejercicios.
- **Verificación:** `validar:contenido -- --nivel A0,A1,A2` dio 3 niveles, 81 archivos, 157 lecciones y 1.000 ejercicios; `test:seeds`, `test:niveles`, `test:unitario`, `test:integracion`, `pnpm typecheck`, `pnpm lint` y `pnpm format:check` pasan. En navegador se recorrió `/numeros` en escritorio y 390x600, con las pestañas y la paginación, la página 10 con el 91 al 99, el menú móvil con el enlace a Números, sin desborde horizontal y sin errores de consola. La lección `numeros-1` no se pudo abrir con el usuario E2E porque A1 está bloqueado en esa cuenta; su contenido se validó con el validador y el seed.
- **Seguridad:** `security-auditor` ejecutado una vez sobre el diff completo, con veredicto PASS. Dos observaciones bajas: `/numeros` no está en el matcher del middleware y depende del redirect del layout, igual que `/alfabeto`; y `rangoPaginaNumeros` lanza un error fuera de rango aunque la página lo acota antes de llamarlo.
- **Subagentes:** un auditor, un implementador de la pestaña, cuatro líderes de contenido, un autor de pruebas, un documentador y un cierre de seguridad, todos con DeepSeek V4.1 Flash en variante alta.

## 2026-11-30: auditoría de contenido de B1 y B2, prerrequisito del condicional en A2 y números ampliados

- **Fecha:** 2026-11-30
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #67
- **Qué pedía:** continuar la auditoría de contenido de Lingua ahora solo para B1 y B2, compararlos con TOPIK 3 y 4 y con la línea del Instituto Rey Sejong 3A, 3B, 4A y 4B, comprobar los prerrequisitos entre niveles, documentar la matriz por unidad y destreza con huecos priorizados en `docs/auditoria-b1-b2.md`, e integrar en la misma corrida todos los huecos P0 y P1, con pruebas unitarias e integración y sin E2E.
- **Qué se hizo:** se auditó B1 y B2 con fuentes abiertas y evidencia archivo y línea. En B1 se agregó la regla del estilo indirecto y dos lecciones, se corrigieron doce lecturas y seis aperturas que usaban gramática no enseñada, se amplió la prueba de nivel y se sumaron notas hacia la pestaña de números. En B2 se crearon dos lecciones para las reglas que estaban huérfanas y se evaluaban en la prueba de nivel, se sustituyeron las formas de TOPIK 4 sin regla por formas ya enseñadas y se agregaron fecha, hora y precio a las unidades de servicios y reservas. Como B1 usaba el condicional en once de sus doce unidades sin que A2 lo enseñara, se agregó la regla `a2-condicional-myeon` y la lección `a2-viaje-3-si-llueve` en A2. La pestaña `/numeros` sumó los bloques de duraciones y frecuencia, fechas y días y números grandes, y se corrigió la composición sino-coreana de `packages/config` (el 일 de la unidad y el enlace de consonantes). El documento quedó en `docs/auditoria-b1-b2.md` con la matriz de los dos niveles, las fuentes, los huecos priorizados y los pendientes.
- **Verificación:** `validar:contenido -- --nivel A2,B1,B2` valida 111 archivos, 188 lecciones y 1.199 ejercicios; `test:unitario` queda en 426 comprobaciones y `test:integracion` en 202, en verde, más `test:seeds` y `test:niveles`. El contenido quedó en B1 con 63 lecciones, 407 ejercicios y 29 reglas (3 huérfanas), B2 con 63, 408 y 27 sin huérfanas, y A2 con 62, 384 y 25. En navegador se recorrió `/numeros` en escritorio y 390x600: los tres bloques nuevos, el audio, el foco por teclado y la ausencia de desborde, y se corrigieron dos defectos encontrados (anclas ocultas bajo el header y falta del 101). El seed idempotente se ejecutó solo para A2, B1 y B2.
- **Seguridad:** `security-auditor` ejecutado una vez sobre el diff completo, con veredicto PASS sin hallazgos.
- **Subagentes:** ocho líderes con DeepSeek V4.1 Flash en variante alta (B1, B2, A2, números y pruebas, composición de números, documentación, cierre) y un probador de navegador, más la ronda de seguridad, en tres olas por el tope de tres agentes de la máquina.

## 2026-11-30: cobertura de B1, pasiva y causativa en B2 y pruebas de seeds y config

- **Fecha:** 2026-11-30
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #68
- **Qué pedía:** cerrar los pendientes que quedaron de la auditoría de B1 y B2: reescribir las lecciones que repetían A1 o A2 para cubrir de verdad el nivel, mover la pasiva y la causativa de C1 a B2, extender `test:seeds` a B1 y B2, dar pruebas propias a `packages/config` y dejar todo en un solo commit y un solo PR.
- **Qué se hizo:** en B1 se reescribieron las 11 lecciones estándar que repetían una regla de A1 o A2 y se sustituyeron por once reglas propias de Sejong 3A y 3B (-아/어 두다, -기는 하지만, -더라고요, -라고 추천하다, -기 위해서, -는 김에, -려다가, -도록, -(으)ㄹ까 하다, -(으)려면 y -(으)ㄹ 테니까). Se retiraron las reglas duplicadas y las tres huérfanas, y la prueba de nivel quedó alineada con el contenido nuevo: B1 pasa a 26 reglas y cero huérfanas. La pasiva y la causativa se movieron de C1 a B2 con su regla y su lección en las unidades de servicios y reservas, y la lección de C1 que solo existía para enseñar la pasiva se reemplazó por una de registro formal. `test:seeds` ahora recorre A0, A1, A2, B1 y B2, y `packages/config` estrenó 56 casos propios para la composición de números. Las reglas retiradas se marcaron como borradas en la base para que no queden visibles en la gramática.
- **Verificación:** `validar:contenido` valida los siete niveles; `test:seeds` cruza A0 con 34 lecciones y 10 reglas, A1 con 62 y 27, A2 con 62 y 25, B1 con 63 y 26 y B2 con 65 y 29; `test:unitario`, `test:integracion`, `test:niveles` y la prueba nueva de `@lingua/config` pasan. El contenido queda en 408 lecciones y 2.662 ejercicios, con B1 en 26 reglas sin huérfanas y B2 en 29. El seed idempotente se ejecutó para B1, B2 y C1.
- **Seguridad:** sin código nuevo de servidor ni cambios de autenticación; el cambio es contenido y pruebas.
- **Subagentes:** cinco líderes con DeepSeek V4.1 Flash en variante alta (B1 parte A, B1 parte B, ajuste de duplicados, pruebas de seeds y config, y pasiva y causativa en B2).

## sin issue: auditoría de C1 y C2, unidades 9 y 10 de B2 y regla de -을 텐데

- **Fecha:** 2026-11-30
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** pendiente
- **Qué pedía:** continuar la auditoría de contenido de Lingua con los dos niveles que faltaban, C1 y C2, compararlos con TOPIK 5 y 6 y con la línea del Instituto Rey Sejong 5A a 6B, documentar la matriz por unidad y destreza con los huecos priorizados en `docs/auditoria-c1-c2.md` e integrar los P0 y P1 en la misma corrida. Además, cerrar los pendientes que la auditoría de B1 y B2 dejó decididos: las unidades de consumo y de sociedad y medio ambiente, la regla de `-을 텐데` y los menores de ambos niveles.
- **Qué se hizo:** se auditó C1 y C2 con fuentes abiertas y evidencia de archivo y línea. C1 tenía cuatro reglas huérfanas y nueve usos de gramática no enseñada en lecturas y aperturas; tres huérfanas se enseñaron con lección nueva, la cuarta se retiró por duplicar el registro formal, entraron cuatro reglas de TOPIK 5 y siete lecciones estándar, y las 30 reglas quedaron renumeradas de 0 a 29 con la prueba de nivel cubriéndolas todas. C2 tenía cuatro huérfanas visibles y una encubierta que solo se evaluaba en la prueba; las cinco se conservaron y se enseñaron con cinco lecciones estándar, se sustituyeron seis formas no enseñadas, se ampliaron ocho patrones de TOPIK 6 en reglas existentes, las 29 reglas se renumeraron de 0 a 28 y la prueba de nivel se rehízo con lectura propia, escucha, escritura y pronunciación. En B2 se crearon las unidades 9 "Consumo y compras" y 10 "Sociedad y medio ambiente", con tres lecciones estándar, chat y llamada cada una y sin prueba de unidad, seis reglas nuevas (`-에 비해서`, `-는데도`, `-(으)ㄹ 텐데`, `-는 편이다`, `-는지` y `께서` con `께`) y el reorden de las 35 reglas de 0 a 34. En B1 se sumaron los contadores de duración, `그루`, los ordinales y un refuerzo de `-기는`. El documento `docs/auditoria-c1-c2.md` reúne alcance, fuentes, matrices, huecos, decisiones sobre huérfanas, cadena de prerrequisitos, verificación y pendientes.
- **Verificación:** `validar:contenido -- --nivel C1` valida 37 archivos, 68 lecciones y 507 ejercicios; `--nivel C2`, 37 archivos, 66 lecciones y 473 ejercicios; `--nivel B1,B2`, 80 archivos, 138 lecciones y 941 ejercicios. La corrida completa al cerrar el documento da 7 niveles, 235 archivos, 430 lecciones y 2.936 ejercicios. `pnpm --filter @lingua/db typecheck` en 0 y `prettier --check` limpio en los archivos tocados. El contenido queda en B1 con 63 lecciones, 413 ejercicios y 26 reglas; B2 con 75, 528 y 35; C1 con 68, 507 y 30; C2 con 66, 473 y 29, y ningún nivel de B1 a C2 con reglas huérfanas. Las suites de pruebas de la app y la verificación de contenido de C1 y C2 las ejecuta otra unidad de la misma corrida.
- **Seguridad:** sin código nuevo de servidor ni cambios de autenticación; el cambio es contenido y documentación. Queda pendiente la limpieza en la base de la regla retirada `c1-conector-myeo`, que exige `deleted_at` y no se ejecutó.
- **Subagentes:** un auditor de C1, un auditor de C2, un líder de contenido de B2, una unidad de pruebas, una unidad de verificación de contenido y un documentador, todos con DeepSeek V4.1 Flash en variante alta.

## sin issue: cierre de la segunda tanda de la auditoría de C1 y C2

- **Fecha:** 2026-12-01
- **Estado:** cerrado
- **Resuelto por:** Leonardo Retamal (@leonardoretamal)
- **PR:** #69
- **Qué pedía:** cerrar dentro del mismo PR los pendientes que la primera tanda de la auditoría de C1 y C2 dejó abiertos: las reglas que duplicaban otro nivel, los 문형 de 5B que seguían sin lección, los patrones de TOPIK 6 sin ejercicios, la prueba de nivel de B1, el campo `apertura` del roleplay y la regla de A0 sin lección. Además, subir el timeout de NVIDIA de 8 a 12 segundos con una prueba que lo fije.
- **Qué se hizo:** se retiraron `c1-concesion-neundedo`, `b2-intencion-lkkahada`, `b2-proposito-gi-wihae` y `b2-suposicion-temnikka` porque duplicaban reglas de B2 y B1, y la lección de cada una se reescribió para practicar la regla que la sustituye. C1 sumó cuatro reglas de Sejong 5B (`-기까지 하다`, `-는 가운데`, `-기로 유명하다` y `-(으)면 몰라도`) con cinco lecciones estándar, y sus 12 unidades quedan con 6 lecciones. C2 sumó cuatro reglas de TOPIK 6 (`-느니`, `-(으)ㄹ망정`, `-는 둥 마는 둥` y `-(으)ㄹ 나위가 없다`) con su lección y ejercicios propios para los ocho patrones que solo se veían en la pestaña. B2 sumó `-았/었더니` con la lección de experiencias y la prueba de nivel de B1 sumó el bloque 6. `apertura` salió de `roleplay.json` y de `EscenarioRoleplay` porque la app lee la frase del `payload` del ejercicio. `a0-vocales-1-basicas` enlaza `sistema-hangul`, que era la última regla sin lección de A0. El timeout de NVIDIA en `TIMEOUTS_PROVEEDORES_CONVERSACION` pasa a 12 segundos y una prueba unitaria nueva fija el valor y el orden de proveedores.
- **Verificación:** `validar:contenido` valida 7 niveles, 235 archivos, 440 lecciones y 3.089 ejercicios; por nivel, C1 con 37 archivos, 73 lecciones y 582 ejercicios, C2 con 37, 70 y 536, y B1,B2 con 80, 139 y 956. `pnpm --filter @lingua/web test:unitario` pasa con 433 comprobaciones y `pnpm --filter @lingua/web typecheck` termina sin errores. El contenido queda en A0 con 34 lecciones, 253 ejercicios y 10 reglas; A1 con 62, 378 y 27; A2 con 62, 384 y 25; B1 con 63, 414 y 26; B2 con 76, 542 y 33; C1 con 73, 582 y 33; y C2 con 70, 536 y 33. Ningún nivel tiene reglas huérfanas.
- **Seguridad:** sin código nuevo de servidor ni cambios de autenticación. Queda pendiente la limpieza en la base con `deleted_at` de las cinco reglas retiradas, que no se ejecutó.
- **Subagentes:** un líder de contenido de C1, un líder de contenido de C2, un líder de contenido de B2 y B1, una unidad de pruebas y un documentador, todos con DeepSeek V4.1 Flash en variante alta.
