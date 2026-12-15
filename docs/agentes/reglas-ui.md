# Reglas de interfaz y sistema de diseño

`DESIGN.md`, en la raíz del repositorio, es la fuente única de verdad del sistema visual: paleta de los tres modos, tokens, tipografía, radios, sombras, animaciones y reglas de contraste. Es de lectura obligatoria antes de escribir, modificar o revisar cualquier UI.

Este documento resume lo que un componente necesita saber y agrega las reglas de uso que no son de paleta.

## Branding

- Nombre: Lingua.
- Logo: wordmark simple con un icono abstracto de burbuja. Componente `Logo` en `packages/ui/src/components/logo.tsx`.
- Tono de voz: cercano, motivador, sin ser infantil.

## Tema

- Modos claro, oscuro y verde con next-themes (atributo class, por defecto system).
- Variables CSS en `packages/ui/src/styles/globals.css` en formato HSL.
- Modo White (claro): fondo #FCFCFD y marca violeta #743DF5.
- Modo Black (oscuro): fondo #101019 y marca violeta #895AF6.
- Modo Verde (bosque): casi negro con un velo verde de baja saturación, fondo #090B0A, superficies #101412, marca verde #4EA66A y `color-scheme: dark`. El verde queda como acento de marca, foco y estados, no como superficie. Periwinkle y gold se remapean a la familia verde; el error es verde oliva y siempre lleva icono y texto, nunca solo color.
- Tailwind es v4: no hay `tailwind.config.ts`. El mapeo de tokens a utilidades vive en `@theme inline` de `globals.css` y cada color se expone como `hsl(var(--token))`. Si falta el `hsl()`, el color es inválido y la superficie queda transparente.
- Motion solo en transiciones, celebraciones y feedback. Nunca constante. Respetar `prefers-reduced-motion`.

## Colores por idioma

Definidos en `packages/config/src/languages.ts` como objeto tipado y extensible sin refactor.

| Idioma    | Principal | Claro   | Nota                     |
| --------- | --------- | ------- | ------------------------ |
| Español   | #3B82F6   | #60A5FA | azul, interfaz           |
| Coreano   | #10B981   | #34D399 | verde esmeralda, destino |
| Inglés    | #8B5CF6   | #A78BFA | violeta, futuro          |
| Portugués | #F97316   | #FB923C | naranja, futuro          |

- No se usa rosa en la paleta.
- El verde de acierto en ejercicios es green-500 (#22C55E), distinto del esmeralda del coreano. Token CSS `--success`, utilidades `text-success` y `bg-success`.

## Tipografía

- UI general y display: Inter (@fontsource/inter). La jerarquía se marca con tamaño, peso y espaciado.
- Hangul: Noto Sans KR (@fontsource/noto-sans-kr).
- La serif Fraunces quedó fuera del sistema en `DESIGN.md` y no se reintroduce sin actualizar ese documento.
- Pila sans: Inter, Noto Sans KR, system-ui. Variable CSS `--font-sans`.
- En modo oscuro y verde, el hangul se muestra con `font-medium` o `font-semibold`.

## Hangul

- Siempre mostrar hangul, romanización y traducción al español.
- **Excepción aprobada:** el ejercicio de emparejar en modo audio de A0 no muestra romanización, porque toda la letra se reconoce por su audio. El único emparejar de A0 que se queda en modo traducción es el de la lección "Las vocales ㅐ y ㅔ", porque ㅐ y ㅔ, igual que ㅒ y ㅖ, no se distinguen de oído. No se reintroduce la romanización en el resto del alfabeto.
- En el payload de emparejar, el campo `audio` es texto para leer en voz alta (por ejemplo 아 para la letra ㅏ), no una URL; el esquema rechaza los valores con esquema http. El resto de los payloads usa `audioUrl`.
- Audio con botón de repetir.
- Tag de formalidad con tooltip: [formal], [informal], [a un mayor], [a un amigo].

## Cursores

- Normal: elementos no interactivos.
- Pointer: todos los botones, enlaces y tarjetas clickeables. Regla base en `globals.css` para `button` y `role="button"` habilitados.
- Wait: operaciones asíncronas que bloquean la interfaz.
- Not-allowed: elementos deshabilitados. Regla base para `button:disabled` y `aria-disabled`.
- Text: inputs de texto.
- Grab y Grabbing: elementos arrastrables.

## Tokens

Los tokens semánticos (background, foreground, card, primary, secondary, muted, accent, destructive, border, input, ring, success, warning, info, chart 1 a 5, sidebar, periwinkle, gold, glass) están definidos en `globals.css` para los tres modos. Los componentes nuevos usan esos tokens, nunca colores literales.

Si falta un color: se propone con justificación, se actualiza `DESIGN.md` y `globals.css`, y solo entonces se usa.

## Antislop obligatorio

Todo cambio que toque interfaz (componentes, estilos, rutas con pantalla, textos visibles) carga y aplica las skills de antislop antes de escribir:

1. `antislop` (core), siempre.
2. `antislop-ui`, `antislop-human` y `antislop-layoutmobile`, cuando hay interfaz.
3. `antislop-copywriting`, cuando se escribe o cambia texto de producto.
4. `antislop-code`, cuando se escriben o editan comentarios de código.

Origen: repositorio `miqdadbadjuber/anti-slop`. Son un filtro contra el aspecto genérico "de IA" en la interfaz, el texto y los comentarios.

Reglas de uso:

- Se leen por su ruta absoluta al inicio del cambio, no se asume que el modelo las conoce.
- Si un área no aplica, se declara en una línea ("antislop-ui: no aplica, sin UI").
- Si una regla de antislop choca con `DESIGN.md` o con una regla explícita del repositorio, no se sigue ni se pisa en silencio: se nombra el elemento y la regla, y se escala. Mientras tanto gana lo explícito del repositorio.
- Antes de dar por cerrado el cambio se revisa el resultado contra las skills, se pasa el Delivery Gate del core y se deja constancia PASS/FAIL en el reporte con las skills leídas y las áreas que aplican. Un FAIL se corrige antes de entregar.
- No es un agente ni una ronda aparte: es trabajo de quien escribe el cambio.

## Estilos inline

Prohibidos los estilos inline salvo que sean valores dinámicos calculados en tiempo de ejecución. Todo valor visual fijo viene de los tokens del sistema central; si falta un valor, se agrega al sistema y se referencia.
