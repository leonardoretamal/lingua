# Variables nuevas y `.env.example` (aplica en todo repo, sin importar la fuente)

Sea que el repo entregue sus variables por Infisical, `.env`/`.env.local`, compose o CI, toda variable que un ticket agregue o empiece a exigir se registra TAMBIÉN en el `.env.example` que le corresponde, con una descripción breve. El `.env.example` es la documentación versionada de qué necesita la app; Infisical o el `.env` real solo guardan los valores. Los agentes PUEDEN crear y editar los `.env.example` (solo nombres y descripciones, nunca valores); si una regla del repo se los bloquea, rige el estrechamiento mínimo de la sección 3. Quién deja puesto el valor real: `references/variables-automaticas.md`.

## 1. Cuál es el archivo correspondiente

- El de la misma carpeta que el `.env` que ese servicio lee. Monorepo o repos separados: uno por servicio (p. ej. `api/.env.example`, `agents/.env.example`, el del frontend).
- Si hay dos copias (`.env.example` y `env.example`), la canónica es la más completa o la que citen los docs; no edites la vieja.
- Una variable que leen dos servicios (p. ej. un `env_file` compartido en el compose) va en el `.env.example` de cada servicio que la lee.
- Si el servicio no tiene ninguno, SE PUEDE crear: el orquestador pregunta con selector en la Fase 2 el alcance (todas las variables que el código lee, o solo las que agrega el ticket) y se lo pasa al líder en `{{reglas_descubiertas}}`. Nunca con valores reales.
- Si el repo reparte las variables en varios archivos (p. ej. uno para el compose de dev y otro para la raíz del frontend), averigua con evidencia cuál lee el servicio (`config.py`, `nuxt.config`, el `env_file` del compose); si no queda claro, `ESCALACION`.

## 2. Formato de cada entrada

Comentario de una o dos líneas encima, y la variable debajo, en el estilo del archivo (agrupada con las de su función):

```
# Para qué sirve, en una frase. Obligatoria|Opcional (qué pasa si falta).
NOMBRE_DE_LA_VARIABLE=
```

- **Valor:** vacío, un placeholder obvio (`changeme`, `https://tu-dominio.example`) o el default público y no sensible (bandera `0`/`1`, puerto, nombre de plantilla). Nunca un valor real de credencial, token, llave, contraseña ni URL de producción, aunque el `.env` local lo tenga.
- **Si un valor vacío rompe el arranque** (p. ej. un entero validado): deja la línea COMENTADA (`# NOMBRE=`) y dilo en la descripción.
- **Comentario:** propósito, obligatoria u opcional y, si ayuda, el formato esperado (p. ej. "hex de 64 caracteres"). Nada de umbrales exactos de límites de seguridad (ni el default numérico), ni comandos para generar secretos, ni pasos de explotación.
- **Nunca** el comentario en la misma línea del valor: va arriba (al final rompe el valor en varios cargadores).
- No reordenes ni reformatees el resto del archivo. Si el ticket cambia el significado o nombre de una variable existente, actualiza su entrada; si la elimina del código, quítala.
- Antes de afirmar algo en el comentario (p. ej. "el compose no la reenvía", "vacío impide arrancar") compruébalo (`grep -c NOMBRE <compose>`, importar la configuración con la variable vacía): una descripción falsa es peor que ninguna.

## 3. Cómo se edita (y cómo se estrecha una regla que lo bloquea)

- Los subagentes NUNCA leen un `.env` real. El `.env.example` no es secreto: se lee, crea y edita normal. Jamás abras el `.env` real para "copiar la forma".
- **Descúbrelo en la Fase 1:** haz un Read del `.env.example` y mira el `deny` de `.claude/settings.json` (y de `~/.claude/settings.json`). Un comodín como `Read(./.env.*)` bloquea también los `*.example` (ver `profiles/bridgelatam.md`). Un `deny` siempre gana sobre un `allow`: agregar un `allow` no sirve.
- **Estrechamiento mínimo:** reemplaza el comodín por una lista explícita de las variantes reales y deja fuera los `*.example`:
  1. Lista los NOMBRES de los archivos `.env*` reales (nunca su contenido).
  2. En `.claude/settings.json`, una entrada por variante real más `Read(./.env.*.local)`; nunca un `allow` ni quitar una variante real.
  3. Si el repo usa Prettier, pásalo sobre `.claude/settings.json`; el gancho de commit lo revisa. Commit propio (`chore(claude): ...`), sin atribución de IA, para que el equipo pueda revertirlo solo.
  4. Verifica (la regla se recarga sin reiniciar): un Read de un `.env.example` funciona y un Read de una variante real INEXISTENTE da "denegado"; nunca pruebes contra un `.env` que exista.
  5. El body del PR explica regla, motivo, lista nueva, costo (una variante fuera de la lista quedaría legible hasta agregarla) y cómo revertir.
  6. Solo en el ticket que agrega la variable, declarado en la Fase 2 en una línea; no se estrecha ninguna otra regla del equipo.
- **Mientras ese cambio no esté mergeado a la base,** los worktrees nuevos traen la regla vieja: el líder no puede editar el `.env.example` y escala con la ruta y el texto exacto (nunca con `grep`/`sed`/`cat` para rodearlo). El orquestador lo agrega desde un checkout donde la regla ya esté estrechada, o entrega el texto en el informe final.
- El cambio del `.env.example` va en el commit del issue que usa la variable o en un commit `docs(env)` propio (excepción declarada a un commit por issue, `references/commits-y-typecheck.md`), y entra al PR con su fila en `EVIDENCIA_CIERRE`. El commit `chore(claude)` de arriba es la otra excepción declarada.

## 4. Relación con las demás reglas

- **PR:** si agrega una variable al `.env.example`, su body la AVISA en la nota del reviewer: nombre, archivo del `.env.example`, que va vacía o comentada, si es opcional u obligatoria y que se rellena en los entornos donde aplique, más la línea neutra «los valores de los entornos desplegados se entregan aparte». El nombre ya es público en el diff, así que no filtra nada. Marca la casilla del checklist ("new env vars added to `.env.example`") solo cuando de verdad quedó. Nunca en el body: valores, default numérico, umbrales de seguridad ni instrucciones de producción. En issues y comentarios, solo una referencia al PR, sin nombres con instrucciones ni valores.
- **Informe final:** la sección «Variables de entorno» (Fase 7, `references/cierre-e-informe.md`) va siempre; sin variables nuevas basta "Sin variables de entorno nuevas.". El `.env.example` documenta pero no provee el valor. Antes de cerrar, el orquestador cruza las variables nuevas del diff (`process.env.X`, `import.meta.env.X`, campos de `config.py`) contra los `.env.example` tocados; una variable nueva sin entrada devuelve el ticket al líder.
- **Variables de build del frontend** (`VITE_*` y equivalentes): también van al `.env.example` del frontend; se avisa en el informe que se leen al compilar.

## 5. Mini guía para poner bien una variable nueva (va en el informe final)

Si la corrida agrega o cambia una variable, el informe incluye junto a su entrada una mini guía numerada. Solo los pasos que aplican a ese repo y variable (sin Infisical, sin el paso 4; si CI no la lee, sin el 5). La skill nunca exporta ni imprime valores; lo que ya dejó puesto la cadena (`references/variables-automaticas.md`) figura como hecho y la guía cubre solo lo pendiente.

```
Mini guía: poner NOMBRE (obligatoria|opcional, entornos: dev, staging, prod)
1. Declarada: ya está en <ruta>/.env.example, solo con nombre y descripción.
2. Local: si aún no tienes tu .env, `cp <ruta>/.env.example <ruta>/.env` (el .env nunca
   se versiona) y escribe `NOMBRE=<valor>`. Si la línea está comentada, descoméntala.
3. Compose: comprueba que el servicio la recibe con `grep -c NOMBRE <archivo-compose>`.
   Si da 0, agrégala bajo `environment:` del servicio (o usa su `env_file`); si no, el
   contenedor no la ve aunque exista en tu .env.
4. Infisical (solo si el repo lo usa): dev ya lo agregó el orquestador por CLI cuando el
   valor se podía conocer (dirá "hecho" y su comprobación en el informe); si no, o para
   staging y producción, lo haces tú: en la UI, Proyecto, entorno (staging, prod),
   Add Secret, NOMBRE y su valor; o con la CLI, `infisical secrets set NOMBRE=<valor>
   --env=<entorno>`. `infisical run --env=dev --` solo inyecta lo que ya existe allí.
5. CI (solo si un workflow la necesita): GitHub, Settings, Secrets and variables,
   Actions, New repository secret (o de un entorno), y se referencia en el workflow.
6. Staging y producción: quién la administra y cómo se le entrega (el mensaje del informe,
   por el canal que fije el perfil del repo). Si es obligatoria va ANTES del deploy; si es opcional no bloquea.
7. Comprobar sin imprimir el valor:
   - Infisical: `infisical run --env=dev -- sh -c 'test -n "$NOMBRE" && echo set || echo falta'`
   - Contenedor: `docker exec <contenedor> sh -c 'test -n "$NOMBRE" && echo set || echo falta'`
   - App: reiníciala y mira el arranque; una variable obligatoria o inválida debe impedirlo.
8. Rotar o quitar: cambia el valor en Infisical o en el .env y reinicia los consumidores;
   si el código deja de usarla, quita su entrada del .env.example y de Infisical.
```

## 6. Sincronizar `.env.example` hacia el `.env` sin pisar valores reales

Es el último eslabón de la cadena de `references/variables-automaticas.md`, sección 3 (punto 3: solo si no hay gestor utilizable; ahí están el método de escritura, la copia previa y el valor generado o público en vez del placeholder). Lo que sigue vale además:

- **Nunca** `cp .env.example .env` ni escribir el `.env` completo: solo se AGREGAN las claves activas que faltan (una clave comentada cuenta como presente). Los placeholders no son credenciales; lo prohibido es SOBREESCRIBIR el `.env`, donde viven los valores reales.
- Si el repo trae un script de sync (p. ej. `env:sync` en `package.json`), úsalo tras editar el `.env.example`.
- Lo hace el orquestador (o el script); los subagentes nunca leen el `.env` real y solo editan `.env.example`.
- El informe dice cuántas variables se agregaron (solo los nombres).
