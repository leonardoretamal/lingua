# Un commit por issue y typecheck una sola vez (vale en cualquier repo y perfil)

Motivo: cada commit dispara el pre-commit, cuyo typecheck cuesta de 1 a 3 minutos; menos commits y menos corridas duplicadas ahorran ese
tiempo sin saltarse ningún gancho.

## 1. Un commit por issue

- Cada ticket, issue o error deja EXACTAMENTE un commit. Un grupo de N issues en un PR deja N commits, uno por issue, en el orden de
  trabajo; el subject lleva `(#<su issue>)`. Nunca varios commits por issue ni un commit que mezcle issues.
- Antes de abrir el PR todo se junta en ese commit: pasada de skills, integración final y arreglos de hallazgos entran con
  `git commit --amend` o un fixup local (sin push aún, no hace falta `--force`). Nada de commits `chore: ajustes de texto`.
- **Excepciones, y solo estas:**
  1. **Arreglo tras abrir el PR** (CI en rojo por causa tuya, review): UN commit nuevo por ronda de arreglo con todos sus cambios y push
     normal. Nunca `--amend` ni `--force` sobre historia publicada.
  2. **`.env.example`:** en el commit del issue que usa la variable o en un commit `docs(env)` propio (`references/env-example.md`).
  3. **`chore(claude)`:** commit propio, revertible solo, que estrecha la regla de `.claude/settings.json` para poder editar el
     `.env.example`, solo en el ticket que agrega la variable (`references/env-example.md`).
- Un `git merge` de integración (de la base o de otra rama) no cuenta como commit de issue.

## 2. Typecheck una sola vez

- UNA pasada de typecheck por unidad, sobre el estado FINAL (tras la integración previa, los hallazgos de la ronda de cierre y la prueba
  en pantalla): la del gancho de pre-commit al hacer el commit.
- El líder NO corre otro typecheck aparte si el gancho ya lo corre: ni al terminar, ni tras la integración previa, ni tras aplicar
  hallazgos, ni "para confirmar". `LISTO_PARA_PR` no exige typecheck manual: la evidencia es la del gancho y se
  reporta en el informe final.
- Si el repo NO corre typecheck en pre-commit (`discover-git-hooks.sh`, Fase 1), el líder lo corre UNA vez a mano sobre el estado final,
  justo antes del commit.
- Solo se corre antes por necesidad concreta de diagnóstico (un error de tipos que ya sabes que existe), no como rutina.
- Un grupo de N issues corre la pasada del gancho una vez por commit, N como máximo.
- Si tras una integración posterior al commit el merge tocó código, se corre UNA vez a mano, porque el gancho ya no va a correr.
- Si el gancho falla, se corrige y se reintenta el commit (repetición inevitable); los ganchos nunca se saltan (ni `--no-verify`, ni
  `LEFTHOOK=0`, ni `SKIP`, ni excluir pasos).

## 3. Registro

El informe final del líder y `PR_ABIERTO` dicen qué pasada de typecheck corrió (la del gancho, con su resultado, o la manual única) y cuántos
commits tiene el PR (uno por issue, más las excepciones que apliquen).
