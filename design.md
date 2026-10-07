# Sistema de diseño de Lingua (v2)

## Propósito

Este documento es la fuente única de verdad del sistema de diseño visual de Lingua. Es de lectura obligatoria siempre antes de escribir, modificar o revisar cualquier UI.

La app usa Tailwind CSS v4 y shadcn/ui sobre Base UI. El modo se controla con la clase `dark` en el elemento `<html>` (next-themes, atributo class).

## Concepto

Estudio de coreano premium y cálido. El sistema une dos familias de referencias:

- Un modo claro de base crema cálida, tarjetas blancas gordas con radios grandes, sombras suaves en capas y acentos terracota.
- Un modo oscuro de carbón profundo con matiz lavanda, superficies elevadas y marca lavanda.

Las dos familias se unen con acentos cálidos (terracota y dorado) y fríos (periwinkle y lavanda). El esmeralda queda reservado al idioma coreano y al éxito, nunca como color de marca. El resultado busca la sensación de un cuaderno de estudio cuidado: cálido, cercano y con jerarquía tipográfica marcada por una serif de display.

## Modos oficiales

- Modo Claro (crema): fondo crema cálida, tarjetas blancas, marca terracota.
- Modo Oscuro (carbón): fondo carbón con matiz lavanda, superficies elevadas, marca lavanda.

Los dos modos se diseñan en paralelo. Ningún token puede quedar sin valor en alguno de los dos.

## Formato del proyecto

Lingua usa Tailwind CSS v4, que no tiene `tailwind.config.ts`. La configuración vive dentro de `packages/ui/src/styles/globals.css`:

- Los colores se definen como variables CSS en formato HSL crudo (solo los componentes, sin `hsl()`), en `:root` y en `.dark`.
- El mapeo a utilidades de Tailwind se hace con `@theme inline`, y cada token se envuelve en `hsl()`, por ejemplo `--color-primary: hsl(var(--primary));`.
- El modo oscuro se declara con `@custom-variant dark (&:is(.dark *))`.

Regla crítica de Tailwind v4: si en `@theme inline` falta el `hsl()`, el color es inválido y la UI queda transparente. Prohibido crear `tailwind.config.ts` o migrar a Tailwind v3.

## Tokens de shadcn/ui

| Token                    | Uso                               |
| ------------------------ | --------------------------------- |
| `background`             | Fondo general                     |
| `foreground`             | Texto principal                   |
| `card`                   | Superficies de tarjetas           |
| `card-foreground`        | Texto sobre tarjetas              |
| `popover`                | Fondos de popovers y desplegables |
| `popover-foreground`     | Texto en popovers                 |
| `primary`                | Marca y acciones principales      |
| `primary-foreground`     | Texto sobre primary               |
| `secondary`              | Acciones secundarias              |
| `secondary-foreground`   | Texto sobre secondary             |
| `muted`                  | Fondos suaves                     |
| `muted-foreground`       | Texto secundario                  |
| `accent`                 | Hover y superficies de énfasis    |
| `accent-foreground`      | Texto sobre accent                |
| `destructive`            | Errores y acciones peligrosas     |
| `destructive-foreground` | Texto sobre destructive           |
| `border`                 | Bordes                            |
| `input`                  | Bordes de campos                  |
| `ring`                   | Anillo de foco                    |

### Tokens semánticos extra

| Token                | Uso                       |
| -------------------- | ------------------------- |
| `success`            | Confirmaciones y aciertos |
| `success-foreground` | Texto sobre success       |
| `warning`            | Avisos                    |
| `warning-foreground` | Texto sobre warning       |
| `info`               | Información               |
| `info-foreground`    | Texto sobre info          |

Los colores semánticos son fijos por significado y no se usan para decorar. `success` conserva el esmeralda del idioma coreano.

### Tokens de marca de apoyo

Tokens nuevos, sumados en la v2 para las fases de componentes:

| Token                   | Uso                                                          |
| ----------------------- | ------------------------------------------------------------ |
| `periwinkle`            | Acento frío de apoyo (tabs activos, destacados, métricas)    |
| `periwinkle-foreground` | Texto sobre periwinkle                                       |
| `gold`                  | Acento cálido de apoyo (logros, medallas, cifras destacadas) |
| `gold-foreground`       | Texto sobre gold                                             |
| `glass`                 | Superficie de tarjetas glass, se usa con opacidad y blur     |
| `glass-border`          | Borde sutil de las superficies glass                         |

Las tarjetas glass se construyen con `bg-glass/70`, `border-glass-border` y `backdrop-blur-md`, más una de las sombras del sistema.

### Tokens de gráficas

`chart-1` a `chart-5` se mantienen para la gráfica de actividad y las stat cards. Se conservan alineados con la paleta de cada modo: terracota, esmeralda, periwinkle, ámbar y violeta en claro; lavanda, esmeralda, periwinkle, ámbar y coral cálido en oscuro.

## Paleta oficial

### Modo Claro (crema)

| Token                      | HEX     | HSL         | Uso                           |
| -------------------------- | ------- | ----------- | ----------------------------- |
| background                 | #FBF7F0 | 38 58% 96%  | Fondo general crema           |
| foreground                 | #2B211A | 25 25% 14%  | Texto principal espresso      |
| card                       | #FFFFFF | 0 0% 100%   | Tarjetas blancas              |
| card-foreground            | #2B211A | 25 25% 14%  | Texto en tarjetas             |
| popover                    | #FFFFFF | 0 0% 100%   | Popovers                      |
| popover-foreground         | #2B211A | 25 25% 14%  | Texto en popovers             |
| primary                    | #C2410C | 17 88% 40%  | Marca terracota               |
| primary-foreground         | #FFFFFF | 0 0% 100%   | Texto en primary              |
| secondary                  | #F1E7DA | 34 45% 90%  | Superficies arena             |
| secondary-foreground       | #2B211A | 25 25% 14%  | Texto en secondary            |
| muted                      | #F2ECE3 | 36 37% 92%  | Fondos suaves                 |
| muted-foreground           | #756658 | 29 14% 40%  | Texto secundario              |
| accent                     | #E9E6FB | 249 72% 94% | Hover periwinkle suave        |
| accent-foreground          | #3D3585 | 246 43% 36% | Texto sobre accent            |
| destructive                | #DC2626 | 0 72% 51%   | Errores                       |
| destructive-foreground     | #FFFFFF | 0 0% 100%   | Texto en destructive          |
| border                     | #E9DFD1 | 35 35% 87%  | Bordes suaves                 |
| input                      | #E9DFD1 | 35 35% 87%  | Bordes de campos              |
| ring                       | #C2410C | 17 88% 40%  | Anillo de foco                |
| success                    | #047857 | 163 94% 24% | Confirmaciones esmeralda      |
| success-foreground         | #FFFFFF | 0 0% 100%   | Texto sobre success           |
| warning                    | #B45309 | 26 90% 37%  | Avisos ámbar oscuro           |
| warning-foreground         | #FFFFFF | 0 0% 100%   | Texto sobre warning           |
| info                       | #4338CA | 245 58% 51% | Información periwinkle oscuro |
| info-foreground            | #FFFFFF | 0 0% 100%   | Texto sobre info              |
| chart-1                    | #C2410C | 17 88% 40%  | Terracota                     |
| chart-2                    | #047857 | 163 94% 24% | Esmeralda                     |
| chart-3                    | #4F46E5 | 243 75% 59% | Periwinkle                    |
| chart-4                    | #B45309 | 26 90% 37%  | Ámbar                         |
| chart-5                    | #7C3AED | 262 83% 58% | Violeta                       |
| sidebar                    | #FFFDF8 | 43 100% 99% | Fondo de barra lateral        |
| sidebar-foreground         | #2B211A | 25 25% 14%  | Texto en sidebar              |
| sidebar-primary            | #C2410C | 17 88% 40%  | Marca en sidebar              |
| sidebar-primary-foreground | #FFFFFF | 0 0% 100%   | Texto sobre sidebar-primary   |
| sidebar-accent             | #F1E7DA | 34 45% 90%  | Hover en sidebar              |
| sidebar-accent-foreground  | #2B211A | 25 25% 14%  | Texto sobre sidebar-accent    |
| sidebar-border             | #E9DFD1 | 35 35% 87%  | Bordes de sidebar             |
| sidebar-ring               | #C2410C | 17 88% 40%  | Anillo de foco en sidebar     |
| periwinkle                 | #6D5AE6 | 248 74% 63% | Acento frío de apoyo          |
| periwinkle-foreground      | #FFFFFF | 0 0% 100%   | Texto sobre periwinkle        |
| gold                       | #EAB308 | 45 93% 47%  | Acento cálido de apoyo        |
| gold-foreground            | #2B211A | 25 25% 14%  | Texto sobre gold              |
| glass                      | #FFFFFF | 0 0% 100%   | Superficie glass              |
| glass-border               | #EAE0D3 | 34 35% 87%  | Borde de superficie glass     |

### Modo Oscuro (carbón)

| Token                      | HEX     | HSL          | Uso                          |
| -------------------------- | ------- | ------------ | ---------------------------- |
| background                 | #141118 | 266 17% 8%   | Fondo general carbón lavanda |
| foreground                 | #F4F1EA | 42 31% 94%   | Texto principal cálido       |
| card                       | #1E1B27 | 255 18% 13%  | Tarjetas elevadas            |
| card-foreground            | #F4F1EA | 42 31% 94%   | Texto en tarjetas            |
| popover                    | #1E1B27 | 255 18% 13%  | Popovers                     |
| popover-foreground         | #F4F1EA | 42 31% 94%   | Texto en popovers            |
| primary                    | #A78BFA | 255 92% 76%  | Marca lavanda                |
| primary-foreground         | #1E1633 | 257 40% 14%  | Texto sobre primary          |
| secondary                  | #272231 | 260 18% 16%  | Superficies elevadas         |
| secondary-foreground       | #F4F1EA | 42 31% 94%   | Texto en secondary           |
| muted                      | #24202D | 258 17% 15%  | Fondos suaves                |
| muted-foreground           | #B3A9C4 | 262 19% 72%  | Texto secundario lavanda     |
| accent                     | #322A46 | 257 25% 22%  | Hover lavanda profundo       |
| accent-foreground          | #E9E4FF | 251 100% 95% | Texto sobre accent           |
| destructive                | #F26D6D | 0 84% 69%    | Errores                      |
| destructive-foreground     | #2A0F0F | 0 47% 11%    | Texto sobre destructive      |
| border                     | #322C3E | 260 17% 21%  | Bordes                       |
| input                      | #322C3E | 260 17% 21%  | Bordes de campos             |
| ring                       | #A78BFA | 255 92% 76%  | Anillo de foco               |
| success                    | #34D399 | 158 64% 52%  | Confirmaciones esmeralda     |
| success-foreground         | #06291D | 159 74% 9%   | Texto sobre success          |
| warning                    | #FBBF24 | 43 96% 56%   | Avisos ámbar                 |
| warning-foreground         | #2A1D00 | 41 100% 8%   | Texto sobre warning          |
| info                       | #8AB4FF | 218 100% 77% | Información periwinkle claro |
| info-foreground            | #0B1633 | 224 65% 12%  | Texto sobre info             |
| chart-1                    | #A78BFA | 255 92% 76%  | Lavanda                      |
| chart-2                    | #34D399 | 158 64% 52%  | Esmeralda                    |
| chart-3                    | #8AB4FF | 218 100% 77% | Periwinkle                   |
| chart-4                    | #FBBF24 | 43 96% 56%   | Ámbar                        |
| chart-5                    | #F0A56B | 26 82% 68%   | Coral cálido                 |
| sidebar                    | #1A1724 | 254 22% 12%  | Fondo de barra lateral       |
| sidebar-foreground         | #F4F1EA | 42 31% 94%   | Texto en sidebar             |
| sidebar-primary            | #A78BFA | 255 92% 76%  | Marca en sidebar             |
| sidebar-primary-foreground | #1E1633 | 257 40% 14%  | Texto sobre sidebar-primary  |
| sidebar-accent             | #272231 | 260 18% 16%  | Hover en sidebar             |
| sidebar-accent-foreground  | #F4F1EA | 42 31% 94%   | Texto sobre sidebar-accent   |
| sidebar-border             | #322C3E | 260 17% 21%  | Bordes de sidebar            |
| sidebar-ring               | #A78BFA | 255 92% 76%  | Anillo de foco en sidebar    |
| periwinkle                 | #9B8CFF | 248 100% 77% | Acento frío de apoyo         |
| periwinkle-foreground      | #14102B | 249 46% 12%  | Texto sobre periwinkle       |
| gold                       | #F2C14E | 42 86% 63%   | Acento cálido de apoyo       |
| gold-foreground            | #2A1D00 | 41 100% 8%   | Texto sobre gold             |
| glass                      | #1E1B27 | 255 18% 13%  | Superficie glass             |
| glass-border               | #3A3348 | 260 17% 24%  | Borde de superficie glass    |

## Reglas de uso

1. Contraste mínimo de 4.5:1 para texto normal y 3:1 para textos grandes, iconos y componentes de interfaz. Toda la paleta de arriba fue verificada.
2. Proporción 60-30-10:
   - Claro: 60 por ciento crema y blanco, 30 por ciento arena y tan, 10 por ciento terracota, con periwinkle y dorado como apoyo puntual.
   - Oscuro: 60 por ciento carbón, 30 por ciento superficies elevadas con lavanda, 10 por ciento lavanda brillante y ámbar de apoyo.
3. Los colores semánticos son fijos por significado: éxito esmeralda, error rojo, advertencia ámbar, información periwinkle. No se usan para decorar.
4. No usar rosa en ninguna parte de la paleta.
5. Prohibido hardcodear HEX o colores arbitrarios en los componentes. Siempre tokens de shadcn, tokens de apoyo o utilidades de Tailwind.
6. Si falta un color, se propone con justificación, se actualiza `design.md` y `globals.css`, y solo entonces se usa.
7. Los tokens nuevos de la v2 (`periwinkle`, `gold`, `glass`, `glass-border`, `font-display`, las sombras y las animaciones) se consumen por su utilidad de Tailwind, no por la variable CSS cruda.

## Color de marca por modo

Lingua cambia el color de marca según el tema:

- Modo Claro: terracota (`#C2410C`), cálido y de alto contraste sobre crema.
- Modo Oscuro: lavanda (`#A78BFA`), luminosa sobre carbón.

El verde esmeralda (`#10B981` en `packages/config/src/languages.ts`) se mantiene como color propio del idioma coreano y como color de `success`, independiente de la marca del tema.

## Tipografía

Tres familias, cada una con un rol claro:

| Rol               | Familia           | Cuándo usarla                                                               |
| ----------------- | ----------------- | --------------------------------------------------------------------------- |
| Display (títulos) | Fraunces Variable | Títulos de pantalla, héroes, cifras grandes y títulos de tarjeta destacada. |
| Cuerpo (interfaz) | Inter             | Todo el texto de interfaz, párrafos, botones, etiquetas y campos.           |
| Hangul            | Noto Sans KR      | Todo el texto en coreano, incluidas sílabas y jamo.                         |

Reglas tipográficas:

- La display es una serif con itálica variable. La itálica se reserva a palabras de énfasis dentro de un título, no a bloques completos.
- En Tailwind, el título de display se escribe `font-display`. El cuerpo usa `font-sans`. El hangul se muestra con la pila sans, que ya incluye Noto Sans KR como respaldo, y en modo oscuro con `font-medium` o superior.
- La variable `--font-heading` sigue apuntando a la pila sans en la v2. Las fases de componentes que quieran serif en un título usan `font-display` de forma explícita.
- Nunca usar la display para párrafos largos ni para texto de interfaz.

## Radios

El sistema usa radios grandes para el look de tarjetas gordas. El radio base sube a `1rem` (`--radius`), y de ahí se derivan las escalas de Tailwind:

| Utilidad      | Valor  | Uso típico                      |
| ------------- | ------ | ------------------------------- |
| `rounded-sm`  | 0.6rem | Chips y detalles                |
| `rounded-md`  | 0.8rem | Inputs y botones                |
| `rounded-lg`  | 1rem   | Controles y bloques             |
| `rounded-xl`  | 1.4rem | Tarjetas pequeñas               |
| `rounded-2xl` | 1.8rem | Tarjetas estándar               |
| `rounded-3xl` | 2.2rem | Tarjetas gordas y contenedores  |
| `rounded-4xl` | 2.6rem | Héroes y superficies destacadas |

## Sombras

Cuatro sombras en capas suaves, tintadas con el color de marca por modo:

| Token               | Utilidad          | Uso                                                  |
| ------------------- | ----------------- | ---------------------------------------------------- |
| `--shadow-flotante` | `shadow-flotante` | Reposo de tarjetas y superficies interactivas.       |
| `--shadow-elevada`  | `shadow-elevada`  | Hover, tarjetas destacadas y modales.                |
| `--shadow-glass`    | `shadow-glass`    | Superficies glass con borde interno y halo exterior. |
| `--shadow-glow`     | `shadow-glow`     | Anillo y halo de marca: foco, CTA y el logo.         |

Las sombras usan `hsl(var(--foreground) / alfa)` para la profundidad neutra y `hsl(var(--primary) / alfa)` para el tinte de marca.

## Animaciones

Se conservan `flotar`, `latido` y `barrido`, y se agregan tres:

| Utilidad           | Keyframe   | Uso                                                  |
| ------------------ | ---------- | ---------------------------------------------------- |
| `animate-flotar`   | `flotar`   | Flotación lenta de ilustraciones y héroes.           |
| `animate-latido`   | `latido`   | Pulso de foco o de llamada a la acción.              |
| `animate-barrido`  | `barrido`  | Barrido de brillo en botones y píldoras activas.     |
| `animate-entrada`  | `entrada`  | Fade más subida para entradas escalonadas de listas. |
| `animate-shimmer`  | `shimmer`  | Barrido brillante para skeletons y estados de carga. |
| `animate-celebrar` | `celebrar` | Pop de celebraciones y logros desbloqueados.         |

Reglas de animación:

- Motion solo en transiciones, celebraciones y feedback, nunca de forma constante.
- Respetar `prefers-reduced-motion`, que ya se desactiva de forma global.
- Para entradas escalonadas, combinar `animate-entrada` con retardos de utilidades de Tailwind.

## Mapeo de Tailwind v4

En `@theme inline` de `globals.css` cada token se expone como utilidad, con `hsl()` obligatorio en los colores:

```css
@theme inline {
  --color-background: hsl(var(--background));
  --color-primary: hsl(var(--primary));
  --color-primary-foreground: hsl(var(--primary-foreground));
  --color-success: hsl(var(--success));
  --color-periwinkle: hsl(var(--periwinkle));
  --color-gold: hsl(var(--gold));
  --color-glass: hsl(var(--glass));
  --font-display: var(--font-display);
  --shadow-glass: /* valor */;
  --animate-shimmer: shimmer 1.8s linear infinite;
  /* y el resto de los tokens */
}
```

Con eso se usan utilidades como `bg-background`, `text-foreground`, `bg-primary`, `text-primary-foreground`, `bg-glass/70`, `text-periwinkle`, `bg-gold`, `font-display`, `shadow-glass` y `animate-shimmer`.

## Reglas para el agente

1. Leer `design.md` siempre antes de tocar UI. Es la fuente de verdad y se actualiza antes que los componentes.
2. Usar solo tokens de shadcn, tokens de apoyo y utilidades de Tailwind. Nunca HEX ni colores arbitrarios.
3. Respetar el modo activo y verificar los dos modos; ningún token puede quedar sin contraste en alguno.
4. Los colores semánticos son fijos por significado.
5. Los títulos de display usan `font-display`, el cuerpo `font-sans` y el hangul la pila sans con Noto Sans KR.
6. Para superficies destacadas usar los radios grandes, `bg-glass/70`, `backdrop-blur-md` y una sombra del sistema.
7. Si se necesita un color nuevo: proponerlo con justificación, actualizar `design.md` y `globals.css` primero, y solo después usarlo.
8. No introducir rosa ni negro o blanco puros, salvo blanco en tarjetas del modo claro.
