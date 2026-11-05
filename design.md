# Sistema de diseño de Lingua (v2)

## Propósito

Este documento es la fuente única de verdad del sistema de diseño visual de Lingua. Es de lectura obligatoria siempre antes de escribir, modificar o revisar cualquier UI.

La app usa Tailwind CSS v4 y shadcn/ui sobre Base UI. El modo se controla con la clase `dark` o `verde` en el elemento `<html>` (next-themes, atributo class).

## Concepto

Estudio de coreano premium y cálido. El sistema une dos familias de referencias:

- Un modo claro de base neutra y fría, tarjetas blancas gordas con radios grandes, sombras suaves en capas y acentos violeta.
- Un modo oscuro de grafito profundo con matiz violeta, superficies elevadas y marca violeta.
- Un modo casi negro con un velo verde muy bajo y acentos verdes, pensado para descansar la vista y para quien quiere la app en la familia del idioma que estudia.

Las tres familias se unen con acentos fríos (violeta y azul) y cálidos (ámbar y dorado). El esmeralda queda reservado al idioma coreano, nunca como color de marca. El resultado busca la sensación de un cuaderno de estudio cuidado: limpio, cercano y con jerarquía tipográfica marcada por una serif de display.

## Modos oficiales

- Modo Claro (neutro): fondo casi blanco con matiz frío, tarjetas blancas, marca violeta.
- Modo Oscuro (grafito): fondo grafito con matiz violeta, superficies elevadas, marca violeta.
- Modo Verde (bosque): fondo casi negro con matiz verde mínimo, superficies casi negras y acentos verdes, con `color-scheme: dark`.

Los tres modos se diseñan en paralelo. Ningún token puede quedar sin valor en alguno de los tres.

## Formato del proyecto

Lingua usa Tailwind CSS v4, que no tiene `tailwind.config.ts`. La configuración vive dentro de `packages/ui/src/styles/globals.css`:

- Los colores se definen como variables CSS en formato HSL crudo (solo los componentes, sin `hsl()`), en `:root`, en `.dark` y en `.verde`.
- El mapeo a utilidades de Tailwind se hace con `@theme inline`, y cada token se envuelve en `hsl()`, por ejemplo `--color-primary: hsl(var(--primary));`.
- El modo oscuro se declara con `@custom-variant dark (&:is(.dark *, .verde *))`, porque el modo verde también es oscuro; el modo verde se declara aparte con `@custom-variant verde (&:is(.verde *))`.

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

`chart-1` a `chart-5` se mantienen para la gráfica de actividad y las stat cards. En los modos claro y oscuro siguen la paleta de cada uno (violeta, verde, azul, ámbar y violeta claro). En el modo verde son verde menta, verde marca, verde pálido, verde lima y verde musgo.

## Paleta oficial

### Modo Claro (neutro)

| Token                      | HEX     | HSL         | Uso                         |
| -------------------------- | ------- | ----------- | --------------------------- |
| background                 | #FCFCFD | 240 24% 99% | Fondo general               |
| foreground                 | #1C1C2C | 240 22% 14% | Texto principal             |
| card                       | #FFFFFF | 0 0% 100%   | Tarjetas                    |
| card-foreground            | #1C1C2C | 240 22% 14% | Texto en tarjetas           |
| popover                    | #FFFFFF | 0 0% 100%   | Popovers                    |
| popover-foreground         | #1C1C2C | 240 22% 14% | Texto en popovers           |
| primary                    | #743DF5 | 258 90% 60% | Marca violeta               |
| primary-foreground         | #FFFFFF | 0 0% 100%   | Texto en primary            |
| secondary                  | #F3F2F8 | 255 30% 96% | Superficies suaves          |
| secondary-foreground       | #242438 | 240 22% 18% | Texto en secondary          |
| muted                      | #F4F2F7 | 255 25% 96% | Fondos suaves               |
| muted-foreground           | #67677E | 240 10% 45% | Texto secundario            |
| accent                     | #EFEBFA | 258 60% 95% | Hover violeta suave         |
| accent-foreground          | #452B82 | 258 50% 34% | Texto sobre accent          |
| destructive                | #DC2828 | 0 72% 51%   | Errores                     |
| destructive-foreground     | #FFFFFF | 0 0% 100%   | Texto en destructive        |
| border                     | #E1E1EA | 240 16% 90% | Bordes                      |
| input                      | #E1E1EA | 240 16% 90% | Bordes de campos            |
| ring                       | #743DF5 | 258 90% 60% | Anillo de foco              |
| success                    | #279B65 | 152 60% 38% | Confirmaciones              |
| success-foreground         | #FFFFFF | 0 0% 100%   | Texto sobre success         |
| warning                    | #D5770B | 32 90% 44%  | Avisos                      |
| warning-foreground         | #FFFFFF | 0 0% 100%   | Texto sobre warning         |
| info                       | #327DF5 | 217 91% 58% | Información                 |
| info-foreground            | #FFFFFF | 0 0% 100%   | Texto sobre info            |
| chart-1                    | #743DF5 | 258 90% 60% | Serie 1                     |
| chart-2                    | #279B65 | 152 60% 38% | Serie 2                     |
| chart-3                    | #327DF5 | 217 91% 58% | Serie 3                     |
| chart-4                    | #D5770B | 32 90% 44%  | Serie 4                     |
| chart-5                    | #9D7DE8 | 258 70% 70% | Serie 5                     |
| sidebar                    | #FFFFFF | 0 0% 100%   | Fondo de barra lateral      |
| sidebar-foreground         | #1C1C2C | 240 22% 14% | Texto en sidebar            |
| sidebar-primary            | #743DF5 | 258 90% 60% | Marca en sidebar            |
| sidebar-primary-foreground | #FFFFFF | 0 0% 100%   | Texto sobre sidebar-primary |
| sidebar-accent             | #F3F2F8 | 255 30% 96% | Hover en sidebar            |
| sidebar-accent-foreground  | #242438 | 240 22% 18% | Texto sobre sidebar-accent  |
| sidebar-border             | #E1E1EA | 240 16% 90% | Bordes de sidebar           |
| sidebar-ring               | #743DF5 | 258 90% 60% | Anillo de foco en sidebar   |
| periwinkle                 | #743DF5 | 258 90% 60% | Acento frío de apoyo        |
| periwinkle-foreground      | #FFFFFF | 0 0% 100%   | Texto sobre periwinkle      |
| gold                       | #E99F0C | 40 90% 48%  | Acento cálido de apoyo      |
| gold-foreground            | #1C1C2C | 240 22% 14% | Texto sobre gold            |
| glass                      | #FFFFFF | 0 0% 100%   | Superficie glass            |
| glass-border               | #E1E1EA | 240 16% 90% | Borde de superficie glass   |

### Modo Oscuro (grafito)

| Token                      | HEX     | HSL         | Uso                         |
| -------------------------- | ------- | ----------- | --------------------------- |
| background                 | #101019 | 240 24% 8%  | Fondo general               |
| foreground                 | #F5F5FA | 240 30% 97% | Texto principal             |
| card                       | #181825 | 240 20% 12% | Tarjetas elevadas           |
| card-foreground            | #F5F5FA | 240 30% 97% | Texto en tarjetas           |
| popover                    | #181825 | 240 20% 12% | Popovers                    |
| popover-foreground         | #F5F5FA | 240 30% 97% | Texto en popovers           |
| primary                    | #AC8BF9 | 258 90% 76% | Marca violeta               |
| primary-foreground         | #170C31 | 258 60% 12% | Texto sobre primary         |
| secondary                  | #242432 | 240 16% 17% | Superficies elevadas        |
| secondary-foreground       | #F5F5FA | 240 30% 97% | Texto en secondary          |
| muted                      | #22222F | 240 16% 16% | Fondos suaves               |
| muted-foreground           | #A9A9BC | 240 12% 70% | Texto secundario            |
| accent                     | #312749 | 258 30% 22% | Hover violeta profundo      |
| accent-foreground          | #E4DAFB | 258 80% 92% | Texto sobre accent          |
| destructive                | #F05656 | 0 84% 64%   | Errores                     |
| destructive-foreground     | #FFFFFF | 0 0% 100%   | Texto sobre destructive     |
| border                     | #303040 | 240 14% 22% | Bordes                      |
| input                      | #303040 | 240 14% 22% | Bordes de campos            |
| ring                       | #895AF6 | 258 90% 66% | Anillo de foco              |
| success                    | #39C684 | 152 55% 50% | Confirmaciones              |
| success-foreground         | #042515 | 152 80% 8%  | Texto sobre success         |
| warning                    | #FBC02D | 43 96% 58%  | Avisos                      |
| warning-foreground         | #302303 | 43 90% 10%  | Texto sobre warning         |
| info                       | #6EA2F7 | 217 90% 70% | Información                 |
| info-foreground            | #061937 | 217 80% 12% | Texto sobre info            |
| chart-1                    | #895AF6 | 258 90% 66% | Serie 1                     |
| chart-2                    | #39C684 | 152 55% 50% | Serie 2                     |
| chart-3                    | #6EA2F7 | 217 90% 70% | Serie 3                     |
| chart-4                    | #FBC02D | 43 96% 58%  | Serie 4                     |
| chart-5                    | #B197ED | 258 70% 76% | Serie 5                     |
| sidebar                    | #14141F | 240 22% 10% | Fondo de barra lateral      |
| sidebar-foreground         | #F5F5FA | 240 30% 97% | Texto en sidebar            |
| sidebar-primary            | #AC8BF9 | 258 90% 76% | Marca en sidebar            |
| sidebar-primary-foreground | #170C31 | 258 60% 12% | Texto sobre sidebar-primary |
| sidebar-accent             | #242432 | 240 16% 17% | Hover en sidebar            |
| sidebar-accent-foreground  | #F5F5FA | 240 30% 97% | Texto sobre sidebar-accent  |
| sidebar-border             | #303040 | 240 14% 22% | Bordes de sidebar           |
| sidebar-ring               | #895AF6 | 258 90% 66% | Anillo de foco en sidebar   |
| periwinkle                 | #9E77F8 | 258 90% 72% | Acento frío de apoyo        |
| periwinkle-foreground      | #170C31 | 258 60% 12% | Texto sobre periwinkle      |
| gold                       | #F7C545 | 43 92% 62%  | Acento cálido de apoyo      |
| gold-foreground            | #302303 | 43 90% 10%  | Texto sobre gold            |
| glass                      | #1B1B28 | 240 20% 13% | Superficie glass            |
| glass-border               | #353546 | 240 14% 24% | Borde de superficie glass   |

### Modo Verde (bosque)

Modo casi negro con un velo verde de baja saturación. El fondo apenas se tiñe de verde, las superficies casi no se separan del fondo y el verde se reserva a la marca, el foco, los estados y los acentos para no fatigar la vista. Declara `color-scheme: dark` para que los controles nativos del navegador (scrollbars, campos, autofill) se pinten en oscuro. Vive en el bloque `.verde` de `globals.css`, con la variante `@custom-variant verde (&:is(.verde *))`.

| Token                      | HEX     | HSL          | Uso                          |
| -------------------------- | ------- | ------------ | ---------------------------- |
| background                 | #090B0A | 150 12% 4%   | Fondo general                |
| foreground                 | #E4F1E9 | 140 30% 92%  | Texto principal              |
| card                       | #101412 | 150 10% 7%   | Superficies                  |
| card-foreground            | #E4F1E9 | 140 30% 92%  | Texto en tarjetas            |
| popover                    | #101412 | 150 10% 7%   | Superficies                  |
| popover-foreground         | #E4F1E9 | 140 30% 92%  | Texto en popovers            |
| primary                    | #4EA66A | 139 36% 48%  | Marca y botones              |
| primary-foreground         | #090B0A | 150 12% 4%   | Texto sobre primary          |
| secondary                  | #1A1F1C | 150 9% 11%   | Superficies suaves           |
| secondary-foreground       | #E4F1E9 | 140 30% 92%  | Texto en secondary           |
| muted                      | #1A1F1C | 150 9% 11%   | Superficies suaves           |
| muted-foreground           | #899F90 | 140 10% 58%  | Texto secundario             |
| accent                     | #222B26 | 150 12% 15%  | Hover y bordes               |
| accent-foreground          | #ACF6C4 | 139 80% 82%  | Logros y destacados          |
| destructive                | #8EBF69 | 94 40% 58%   | Error y borrado              |
| destructive-foreground     | #090B0A | 150 12% 4%   | Texto sobre destructive      |
| border                     | #252D29 | 150 10% 16%  | Hover y bordes               |
| input                      | #517061 | 150 16% 38%  | Borde de campos              |
| ring                       | #6EE299 | 142 67% 66%  | Foco y acentos               |
| success                    | #60E68B | 139 73% 64%  | Éxito                        |
| success-foreground         | #08120D | 150 40% 5%   | Texto sobre success          |
| warning                    | #C8E869 | 75 73% 66%   | Avisos                       |
| warning-foreground         | #090B0A | 150 12% 4%   | Texto sobre warning          |
| info                       | #6EE299 | 142 67% 66%  | Foco y acentos               |
| info-foreground            | #090B0A | 150 12% 4%   | Texto sobre info             |
| chart-1                    | #6EE299 | 142 67% 66%  | Serie 1                      |
| chart-2                    | #4EA66A | 139 36% 48%  | Serie 2                      |
| chart-3                    | #A8FFC4 | 139 100% 83% | Serie 3                      |
| chart-4                    | #C8E869 | 75 73% 66%   | Avisos                       |
| chart-5                    | #41714E | 136 27% 35%  | Verde musgo                  |
| sidebar                    | #0B0E0D | 150 11% 5%   | Barra lateral                |
| sidebar-foreground         | #E4F1E9 | 140 30% 92%  | Texto en sidebar             |
| sidebar-primary            | #4EA66A | 139 36% 48%  | Marca en sidebar             |
| sidebar-primary-foreground | #090B0A | 150 12% 4%   | Texto sobre sidebar-primary  |
| sidebar-accent             | #1A1F1C | 150 9% 11%   | Hover en sidebar             |
| sidebar-accent-foreground  | #E4F1E9 | 140 30% 92%  | Texto sobre sidebar-accent   |
| sidebar-border             | #252D29 | 150 10% 16%  | Bordes de sidebar            |
| sidebar-ring               | #6EE299 | 142 67% 66%  | Anillo de foco en sidebar    |
| periwinkle                 | #85E0C2 | 160 60% 70%  | Acento frío en verde azulado |
| periwinkle-foreground      | #090B0A | 150 12% 4%   | Texto sobre periwinkle       |
| gold                       | #A8FFC4 | 139 100% 83% | Acento cálido remapeado      |
| gold-foreground            | #090B0A | 150 12% 4%   | Texto sobre gold             |
| glass                      | #101412 | 150 10% 7%   | Superficie glass             |
| glass-border               | #252D29 | 150 10% 16%  | Hover y bordes               |

`globals.css` es la fuente de verdad. Los valores HSL de `globals.css` son los que aplica la app y el HEX de esta tabla es su conversión redondeada, así que puede diferir en un punto.

Reglas del modo Verde:

1. `periwinkle` y `gold` se remapean a la familia verde: el modo no introduce morados ni dorados, y los componentes que los usan como acento de apoyo siguen funcionando sin cambios. `periwinkle` toma un verde azulado (`#85E0C2`) para no confundirse con `info`, que es verde menta, y `gold` queda en el verde pálido de los destacados.
2. `destructive` es verde oliva (`#8EBF69`), no rojo. El error y el éxito comparten familia cromática, así que todo estado de error lleva icono y texto además del color, nunca solo color (WCAG 1.4.1, uso del color).
3. `muted-foreground` (`#899F90`, 6.56:1 sobre `card`) es el único texto secundario admitido; no se baja más el contraste para atenuar.
4. `input` (`#517061`) es más claro que `border` (`#252D29`) para que el borde del campo se distinga de la superficie de la tarjeta.
5. En el modo verde el 80 por ciento de la superficie es casi negro y el verde queda como acento, para no fatigar la vista.
6. `border` es un token decorativo, de contraste bajo a propósito: delimita superficies suaves, no componentes. Todo límite que deba identificarse (campos, controles) usa `input` (3.42:1 sobre `card`) o `ring` (12.24:1 sobre `background`).

## Reglas de uso

1. Contraste mínimo de 4.5:1 para texto normal y 3:1 para textos grandes, iconos y componentes de interfaz. Los pares de texto de marca (`primary-foreground` sobre `primary`, `primary` como texto sobre `background` y `sidebar-primary-foreground` sobre `sidebar-primary`) se verificaron con el medidor de contraste en los tres modos.
2. Proporción 60-30-10:
   - Claro: 60 por ciento blanco y gris frío, 30 por ciento superficies suaves, 10 por ciento violeta, con azul y ámbar como apoyo puntual.
   - Oscuro: 60 por ciento grafito, 30 por ciento superficies elevadas con violeta, 10 por ciento violeta brillante y ámbar de apoyo.
   - Verde: 80 por ciento casi negro, 15 por ciento superficies casi negras con matiz verde, 5 por ciento verde marca y verde menta de foco.
3. Los colores semánticos son fijos por significado: éxito verde, error rojo, advertencia ámbar, información azul. No se usan para decorar. En el modo verde el error pasa a verde oliva y por eso siempre lleva icono y texto.
4. No usar rosa en ninguna parte de la paleta.
5. Prohibido hardcodear HEX o colores arbitrarios en los componentes. Siempre tokens de shadcn, tokens de apoyo o utilidades de Tailwind.
6. Si falta un color, se propone con justificación, se actualiza `design.md` y `globals.css`, y solo entonces se usa.
7. Los tokens nuevos de la v2 (`periwinkle`, `gold`, `glass`, `glass-border`, `font-display`, las sombras y las animaciones) se consumen por su utilidad de Tailwind, no por la variable CSS cruda.

## Color de marca por modo

Lingua cambia el color de marca según el tema:

- Modo Claro: violeta (`#743DF5`), de alto contraste sobre el fondo casi blanco.
- Modo Oscuro: violeta (`#AC8BF9`), aclarado para brillar sobre el grafito.
- Modo Verde: verde (`#4EA66A`), sobre el fondo casi negro.

El verde esmeralda (`#10B981` en `packages/config/src/languages.ts`) se mantiene como color propio del idioma coreano, independiente de la marca del tema. `success` usa el verde de la paleta de cada modo: `152 60% 38%` en claro, `152 55% 50%` en oscuro y `139 73% 64%` en verde.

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
3. Respetar el modo activo y verificar los tres modos; ningún token puede quedar sin contraste en alguno.
4. Los colores semánticos son fijos por significado.
5. Los títulos de display usan `font-display`, el cuerpo `font-sans` y el hangul la pila sans con Noto Sans KR.
6. Para superficies destacadas usar los radios grandes, `bg-glass/70`, `backdrop-blur-md` y una sombra del sistema.
7. Si se necesita un color nuevo: proponerlo con justificación, actualizar `design.md` y `globals.css` primero, y solo después usarlo.
8. No introducir rosa ni negro o blanco puros, salvo blanco en tarjetas del modo claro.
