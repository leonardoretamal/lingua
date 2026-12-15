# Perfil: lingua

Repo personal de Leonardo: app web para aprender coreano, monolingüe en español. Monorepo pnpm + Turborepo con `apps/web` (Next.js 15 App Router, React 19, Tailwind v4, shadcn/ui) y `packages/{config,db,types,ui}`.

## Rama base

`main` única. Prohibidas las ramas de entorno (`dev`, `staging`, `release/*`). El merge a `main` es humano salvo autorización expresa y puntual en la corrida.

## Idioma

Todo en español: identificadores, archivos, rutas, tablas, columnas, comentarios, commits y documentación. Excepción documentada en `docs/agentes/reglas-idioma.md`. Español neutro con "tú", sin voseo, sin emojis, sin guion largo ni medio.

## Documento índice y lecturas obligatorias

`AGENTS.md` es el índice y se lee completo. Obligatorios por área: `design.md` antes de cualquier UI; `docs/agentes/reglas-conducta.md` siempre; `reglas-idioma.md`, `reglas-frontend.md`, `reglas-ui.md`, `reglas-backend.md`, `reglas-seguridad.md`, `reglas-logs.md`, `reglas-git.md`, `reglas-validacion.md`, `reglas-verificacion.md`, `reglas-esperas.md`, `reglas-reporte.md` según lo que toque el diff. `docs/producto/plataforma.md` al tocar IA y `docs/producto/estado.md` al registrar avance.

Antislop obligatorio en todo cambio que toque interfaz, texto de producto o comentarios: `antislop`, `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `antislop-copywriting`, `antislop-code`.

## Ganchos de git

`pre-commit`: `pnpm lint-staged`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `shellcheck --severity=warning bin/*`. `pre-push`: `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm test`, y al final borra `apps/web/.next` y `.turbo`.

Consecuencias: el build de producción y la suite completa los corre el `pre-push`, nunca a mano. Un commit tarda porque corre typecheck de los cinco paquetes. Nunca se saltan los ganchos.

## CI

No hay GitHub Actions (proyecto personal privado, decisión del 01/11/2026). La verificación es local con los ganchos. `ci-agotado.sh` no aplica: no hay minutos que gastar.

## Migraciones y seeds

Drizzle con drizzle-kit. El agente no aplica migraciones a mano; si hay SQL, se entrega a la persona y el líder termina `ESPERANDO_MIGRACION`. Seed: `pnpm db:seed` (idempotente, ~10 s, valida antes con `pnpm --filter @lingua/db validar:contenido`). La base de desarrollo es el mismo Supabase de producción, así que se prueba con datos de prueba y se limpian.

## Pruebas

- Sin vitest ni jest. Runner nativo de Node: `node --experimental-strip-types --no-warnings --import ./scripts/registrar-resolucion.mjs scripts/<script>.mjs`, con la función `comprobar` y salida `OK` / `FALLA`.
- `pnpm test` encadena las verificaciones (`test:pronunciacion`, `test:chat`, `test:llamada`, `test:diario`, `test:progreso`, `test:nivel`, `test:niveles`, `test:emparejar`, `test:voz`, `test:ia`, `test:seeds`) más `test:unitario` y `test:integracion` del arnés `apps/web/scripts/pruebas/`.
- El gancho de resolución no resuelve el alias `@/`: las pruebas importan con rutas relativas.
- E2E con Playwright solo si el usuario o el ticket los piden (fuera del flujo normal de la skill). Pruebas unitarias e integración: `pnpm --filter @lingua/web test:unitario` (167 casos) y `test:integracion` (117 casos), en `apps/web/scripts/pruebas/` con `apoyo.mjs`, patrón `node --experimental-strip-types` del repo, sin dependencias. Todo cambio de lógica suma unitarios de lo nuevo y de integración del contrato tocado.
- Cobertura: `pnpm --filter @lingua/web test:cobertura` (c8 sobre `lib/**/*.ts`).

## Navegador

MCP de Playwright registrado a nivel de usuario, ventana visible por WSLg. Viewport móvil 390x600 (no 390x844). Capturas con `scale: "css"` y ruta absoluta en `~/.cache/playwright-mcp`. El hangul con jamo suelto se ve como cajas por fuentes faltantes en WSL: no es un bug de la app. El navegador y `pnpm dev` se apagan antes del push.

## IA

Cascada con SDK de Vercel (`ai`, `@ai-sdk/deepseek` usado como cliente compatible con OpenAI, `@ai-sdk/google`, `@ai-sdk/groq`). Desde el 30/11/2026: NVIDIA NIM con `nvidia/nemotron-3-ultra-550b-a55b` primero (razonamiento apagado en lo interactivo, alto con corte de 25 s en reto, diario, explicar, diagnóstico y refutar), Gemini segunda, Groq y el gateway después. `deepseek` queda como valor histórico del tipo. STT con Cohere; TTS solo la voz del navegador. Detalle en `docs/producto/plataforma.md`.

## Prueba de orden del repo

- Antes de crear algo, verificar si existe.
- Sin scope creep y sin dependencias nuevas sin autorización.
- Prohibido tocar producción sin orden expresa.
- Toda pantalla nueva necesita punto de entrada visible y registro en "Rutas actuales" de `AGENTS.md`.

## Comandos útiles

```
pnpm typecheck
pnpm lint
pnpm test
pnpm format:check
pnpm dev
pnpm --filter @lingua/web test:unitario
pnpm --filter @lingua/web test:integracion
```
