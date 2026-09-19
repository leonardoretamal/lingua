# Sistema de diseño de Lingua

## Propósito

Este documento es la fuente única de verdad del sistema de diseño visual de Lingua. Es de lectura obligatoria siempre antes de escribir, modificar o revisar cualquier UI.

La app usa Tailwind CSS v4 y shadcn/ui. El modo se controla con la clase `dark` en el elemento `<html>` (next-themes, atributo class).

## Modos oficiales

- Modo White (claro): fondo claro con verde.
- Modo Black (oscuro): fondo negro con morado lavanda.

## Formato del proyecto

Lingua usa Tailwind CSS v4, que no tiene `tailwind.config.ts`. La configuración vive dentro de `packages/ui/src/styles/globals.css`:

- Los colores se definen como variables CSS en formato HSL (solo los valores, sin `hsl()`).
- El mapeo a utilidades de Tailwind se hace con `@theme inline` (`--color-<token>: var(--<token>)`).
- El modo oscuro se declara con `@custom-variant dark (&:is(.dark *))`.

Prohibido crear `tailwind.config.ts` o migrar a Tailwind v3. Prohibido escribir HEX en las variables nuevas.

## Tokens de shadcn/ui

| Token                    | Uso                               |
| ------------------------ | --------------------------------- |
| `background`             | Fondo general                     |
| `foreground`             | Texto principal                   |
| `card`                   | Superficies de tarjetas           |
| `card-foreground`        | Texto sobre tarjetas              |
| `popover`                | Fondos de popovers y desplegables |
| `popover-foreground`     | Texto en popovers                 |
| `primary`                | Acciones principales              |
| `primary-foreground`     | Texto sobre primary               |
| `secondary`              | Acciones secundarias              |
| `secondary-foreground`   | Texto sobre secondary             |
| `muted`                  | Fondos suaves                     |
| `muted-foreground`       | Texto secundario                  |
| `accent`                 | Hover y acentos                   |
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

### Tokens de gráficas

`chart-1` a `chart-5` se mantienen para la gráfica de actividad. Se conservan alineados con la paleta de cada modo.

## Paleta oficial

### Modo White (claro)

| Token                  | HEX     | HSL         | Uso                  |
| ---------------------- | ------- | ----------- | -------------------- |
| background             | #F7FBF8 | 138 33% 98% | Fondo general        |
| foreground             | #0F172A | 222 47% 11% | Texto principal      |
| card                   | #FFFFFF | 0 0% 100%   | Tarjetas             |
| card-foreground        | #0F172A | 222 47% 11% | Texto en tarjetas    |
| popover                | #FFFFFF | 0 0% 100%   | Popovers             |
| popover-foreground     | #0F172A | 222 47% 11% | Texto en popovers    |
| primary                | #15803D | 142 72% 29% | Botones principales  |
| primary-foreground     | #FFFFFF | 0 0% 100%   | Texto en primary     |
| secondary              | #EAF7EF | 138 33% 94% | Botones secundarios  |
| secondary-foreground   | #0F172A | 222 47% 11% | Texto en secondary   |
| muted                  | #EAF7EF | 138 33% 94% | Fondos suaves        |
| muted-foreground       | #475569 | 215 16% 47% | Texto secundario     |
| accent                 | #86EFAC | 138 76% 73% | Hover y acentos      |
| accent-foreground      | #166534 | 142 72% 20% | Texto en accent      |
| destructive            | #DC2626 | 0 72% 51%   | Errores              |
| destructive-foreground | #FFFFFF | 0 0% 100%   | Texto en destructive |
| border                 | #D1E7DD | 138 33% 86% | Bordes               |
| input                  | #D1E7DD | 138 33% 86% | Bordes de campos     |
| ring                   | #15803D | 142 72% 29% | Anillo de foco       |
| success                | #16A34A | 142 72% 29% | Confirmaciones       |
| success-foreground     | #FFFFFF | 0 0% 100%   | Texto sobre success  |
| warning                | #D97706 | 32 95% 44%  | Avisos               |
| warning-foreground     | #FFFFFF | 0 0% 100%   | Texto sobre warning  |
| info                   | #2563EB | 217 91% 60% | Información          |
| info-foreground        | #FFFFFF | 0 0% 100%   | Texto sobre info     |
| radius                 | -       | 0.5rem      | Radio de bordes      |

### Modo Black (oscuro)

| Token                  | HEX     | HSL          | Uso                  |
| ---------------------- | ------- | ------------ | -------------------- |
| background             | #0B0B0F | 240 27% 4%   | Fondo general        |
| foreground             | #F5F3FF | 255 100% 98% | Texto principal      |
| card                   | #17131F | 258 24% 10%  | Tarjetas             |
| card-foreground        | #F5F3FF | 255 100% 98% | Texto en tarjetas    |
| popover                | #17131F | 258 24% 10%  | Popovers             |
| popover-foreground     | #F5F3FF | 255 100% 98% | Texto en popovers    |
| primary                | #7C3AED | 262 83% 58%  | Botones principales  |
| primary-foreground     | #FFFFFF | 0 0% 100%    | Texto en primary     |
| secondary              | #211A2C | 267 24% 14%  | Botones secundarios  |
| secondary-foreground   | #F5F3FF | 255 100% 98% | Texto en secondary   |
| muted                  | #211A2C | 267 24% 14%  | Fondos suaves        |
| muted-foreground       | #C4B5FD | 255 92% 84%  | Texto secundario     |
| accent                 | #A78BFA | 255 92% 76%  | Hover y acentos      |
| accent-foreground      | #211A2C | 267 24% 14%  | Texto en accent      |
| destructive            | #F87171 | 0 91% 71%    | Errores              |
| destructive-foreground | #FFFFFF | 0 0% 100%    | Texto en destructive |
| border                 | #3B2F4A | 267 24% 24%  | Bordes               |
| input                  | #3B2F4A | 267 24% 24%  | Bordes de campos     |
| ring                   | #7C3AED | 262 83% 58%  | Anillo de foco       |
| success                | #34D399 | 160 64% 52%  | Confirmaciones       |
| success-foreground     | #FFFFFF | 0 0% 100%    | Texto sobre success  |
| warning                | #FBBF24 | 43 96% 56%   | Avisos               |
| warning-foreground     | #FFFFFF | 0 0% 100%    | Texto sobre warning  |
| info                   | #60A5FA | 213 94% 68%  | Información          |
| info-foreground        | #FFFFFF | 0 0% 100%    | Texto sobre info     |
| radius                 | -       | 0.5rem       | Radio de bordes      |

## Reglas de uso

1. Contraste mínimo de 4.5:1 para texto normal y 3:1 para textos grandes e iconos.
2. Proporción 60-30-10:
   - White: 60 por ciento blanco y verde claro, 30 por ciento verde medio, 10 por ciento verde oscuro.
   - Black: 60 por ciento negro y carbón, 30 por ciento morado oscuro, 10 por ciento lavanda.
3. Los colores semánticos son fijos por significado: éxito verde, error rojo, advertencia ámbar, información azul. No se usan para decorar.
4. No usar negro puro ni blanco puro en la interfaz, salvo en `card` y `popover` del modo claro, que por definición son blancos.
5. No hardcodear HEX ni colores arbitrarios en los componentes. Siempre tokens de shadcn o utilidades de Tailwind.
6. Si falta un color, se propone con justificación, se actualiza `design.md` y `globals.css`, y solo entonces se usa.

## Color de marca por modo

Lingua cambia el color de marca según el tema:

- Modo claro: verde (#15803D), que conecta con el esmeralda del coreano.
- Modo oscuro: morado (#7C3AED), con acentos lavanda.

El verde del coreano (#10B981) del archivo `packages/config/src/languages.ts` se mantiene como color propio del idioma, independiente de la marca del tema.

## Variables CSS

Las variables viven en `packages/ui/src/styles/globals.css`, definidas en `:root` y `.dark`, en formato HSL sin `hsl()`.

## Mapeo de Tailwind v4

En `@theme inline` de `globals.css` cada token se expone como utilidad:

```css
@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-info: var(--info);
  /* y el resto de los tokens */
}
```

Con eso se usan utilidades como `bg-background`, `text-foreground`, `bg-primary`, `text-primary-foreground`, `border-border`, `bg-success`, `text-warning`.

## Reglas para el agente

1. Leer `design.md` siempre antes de tocar UI.
2. Usar solo tokens de shadcn y Tailwind: `bg-background`, `text-foreground`, `bg-primary`, `text-primary-foreground`, etc.
3. Respetar el modo activo (`darkMode` por clase `dark`).
4. Los colores semánticos son fijos por significado.
5. Si se necesita un color nuevo: proponerlo con justificación, actualizar `design.md` y `globals.css` primero, y solo después usarlo.
6. Nunca introducir negro puro ni blanco puro en la UI, salvo las excepciones del punto 4 de las reglas de uso.
