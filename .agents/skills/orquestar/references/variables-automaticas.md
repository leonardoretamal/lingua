# Variables de entorno nuevas: se dejan puestas solas, en cadena (vale en cualquier repo)

Cuando una corrida agrega una variable de entorno nueva, la skill la deja puesta sola donde corresponda, sin leer ningún archivo con secretos y sin esperar a que el usuario la copie. Esta regla reúne y amplía el alta en Infisical dev (`references/infisical.md`, sección 5), la sincronización del `.env.example` al `.env` (`references/env-example.md`, sección 6) y el relleno de variables vacías o ausentes («REGLA GLOBAL: variables de entorno vacías o ausentes» de `references/reglas-globales.md`). Manda sobre lo que digan esas tres y sobre los bloques de perfil que digan «se las pasa a quien administra producción» (quedan como RESPALDO de lo que la cadena no pudo dejar puesto). No cambia: nunca se imprimen, registran ni copian valores a chat, archivos versionados, PR, issues ni informes; el valor de una credencial de un tercero jamás se inventa.

## 1. Quién y cuándo

- Solo el ORQUESTADOR, al final de la corrida (Fase 7, antes del informe), cuando los líderes ya declararon sus `VARIABLES_ENTORNO` y el diff confirma los nombres. Líderes y agentes de cierre nunca escriben en gestores, `.env`, GitHub ni producción.
- Solo variables NUEVAS que la corrida agregó. La regla solo AGREGA: nunca edita ni elimina las existentes (punto 5).
- Sin variables nuevas, la regla no corre y el informe dice «Sin variables de entorno nuevas.».

## 2. Qué se detecta, sin ver valores

- Nombres leídos por el código en las líneas AGREGADAS y QUITADAS del diff (`process.env.X`, `import.meta.env.X`, `os.environ`, `os.getenv`, `Deno.env.get`, campos de `config.py`, `env_file` y `environment:` de compose) y los `secrets.X` y `vars.X` nuevos de `.github/workflows/`. Se cruzan con lo declarado por los líderes; lo que falte en uno u otro se resuelve antes de seguir.
- Cada variable es NUEVA (se deja puesta) o YA EXISTENTE (se respeta). Las que el diff dejó SIN LECTORES (un `grep` de todo el repo, compose y workflows demuestra cero lectores) solo se listan en el informe como sugerencia de limpieza.
- Estado por destino: solo «existe» o «falta», y «definida (longitud N)» o «vacía». Nunca el contenido.

## 3. Cadena de destinos de DESARROLLO (la primera que el repo tenga, con evidencia; siempre además el `.env.example`)

1. **Infisical** (`.infisical.json` o `.infisical.example.json`, o docs con `infisical run`): `infisical secrets set` al entorno `dev`, con el método de `references/infisical.md`, sección 5. Sin sesión: no se improvisa ni se hace el login (es interactivo y del usuario), se pasa al eslabón siguiente y se declara.
2. **Otro gestor, con evidencia y escribible por CLI sin interacción.** Hoy: `sops` (`.sops.yaml`; `sops set <archivo> '["NOMBRE"]' '"valor"'`, solo si la CLI y la llave existen), `dotenvx` (`dotenvx set NOMBRE valor`, que además cifra el `.env`), Doppler (`doppler secrets set NOMBRE=valor --config dev`). Cualquier otro (Vault, AWS o GCP Secrets Manager, 1Password, Bitwarden, sealed-secrets) solo si el perfil documenta el comando exacto; si no, se avisa y se pasa al siguiente. Que el repo mencione un gestor en un ADR no basta: tiene que estar configurado y con sesión (BuyBolivia `docs-agents/reglas-secretos.md`: «no autoriza a escribir secretos por CLI mientras no exista la configuración»).
3. **`.env` local**, si no hay gestor utilizable: la variable se ANEXA al final del `.env` real del checkout principal (y de cada worktree de la corrida aún en uso), con copia previa `.env.bak-orq-<fecha>` en el mismo directorio, conservando dueño y permiso (se anexa con `>>` o se reescribe con `cat >`, nunca `sed -i`), sin leer ni imprimir el archivo y comprobando después solo conteos y longitudes; sin duplicados y sin pisar una línea que ya tenga valor (se avisa de la diferencia). El valor queda en texto plano (archivo local ignorado por git); cifrarlo es decisión del repo.

## 4. Qué valor se pone

- **Secreto propio que lee el servicio** (clave HMAC, secreto de JWT, sal, token interno): se genera en el momento, sin mostrarlo, con el formato que pidan el código o el comentario del `.env.example` (por defecto `openssl rand -hex 32`; `-base64 32` o `uuidgen` si lo piden), en una variable de shell que se descarta (`v=$(openssl rand -hex 32); ...; unset v`). Si dos servicios deben compartirlo, el MISMO valor en ambos, generado una vez.
- **Valor público y no sensible** (bandera, puerto, URL pública, nombre): el default del código o el del `.env.example`.
- **Credencial de un tercero o valor no generable** (llave de proveedor, token, contraseña ajena): NO se inventa. Se crea VACÍA si el destino lo permite y el informe dice cuál falta, con la mini guía de `references/env-example.md`, sección 5.
- **Nunca el mismo valor en dos entornos:** la clave de dev y la de producción son distintas siempre; cada entorno recibe su propio valor generado.

## 5. Solo agrega: nada se edita ni se elimina

- **Renombre:** cuenta como variable NUEVA con el nombre nuevo; la vieja no se toca y el informe la lista como candidata a limpieza.
- **Existente con valor:** no se pisa; si el código ahora espera otra cosa, se reporta la diferencia. **Existente VACÍA:** la cubre «REGLA GLOBAL: variables de entorno vacías o ausentes», no esta cadena.
- **Sin lectores:** sugerencia en el informe con la evidencia del `grep`; borrarlas es decisión del usuario.

## 6. GitHub Actions

- Los `secrets.X` o `vars.X` que los workflows referencian y la corrida agregó: se comprueba cuáles existen (`gh secret list` y `gh variable list`, solo nombres, con `--repo <owner/repo>` y `--env <entorno>` si el workflow declara `environment:`).
- Valor generable o público: `gh secret set NOMBRE --repo <owner/repo> --body-stdin` (valor por canalización, sin imprimirlo) para lo sensible y `gh variable set NOMBRE --body <valor>` para lo que no. Nunca sobrescribe uno existente. Reversible con `gh secret delete` y `gh variable delete`; el informe lo dice.
- Credencial de un tercero: no se inventa; se avisa cuál falta y dónde pegarla. Sin permiso de administración (403): se avisa y se sigue.

## 7. Producción (amplía la excepción de producción de «REGLA GLOBAL: variables de entorno vacías o ausentes»)

- Destinos automáticos, solo con camino verificado: Infisical entorno `prod` (`--env=prod`, con sesión y proyecto confirmados) y los secrets del entorno `production` de GitHub. Otro camino solo si el perfil documenta el comando exacto; nada de SSH ni de contenedores root improvisados. Sin camino verificado: no se escribe y queda como aviso.
- **Modo normal:** ANTES de escribir, un «selector» con la lista exacta (nombre, destino, origen de cada valor: generado, público o vacío, y cómo se revierte) y tres opciones: «Crear y rellenar», «Crear vacías y avisar» y «No hacer nada». Sin respuesta afirmativa no se toca producción.
- **Modo autónomo:** se crean y rellenan de una vez, sin selector, y el informe lleva el bloque «Variables creadas en producción» (nombre, destino, origen del valor, hora UTC y cómo se revierte) arriba, justo después de «PRs de esta corrida».
- Límites fijos: solo variables NUEVAS que no existen (no sobrescribe, edita ni elimina); credenciales de terceros siempre vacías con aviso; sin reiniciar, recrear ni desplegar (el valor se aplica en el próximo despliegue y el informe lo dice); valor propio de producción, distinto del de dev; ningún otro cambio de producción (las migraciones siguen `references/migraciones-y-ci.md`, sección 1.3).
- Staging: no se automatiza; va como aviso con la línea exacta.

## 8. Qué se informa

- Modo normal, apenas termina la cadena: UNA línea suelta en el chat, «DEJÉ PUESTAS: NOMBRE1 (Infisical dev), NOMBRE2 (.env local), NOMBRE3 (GitHub). Faltan por valor: NOMBRE4. No las agregues tú» (si algo no se pudo, dilo en esa línea, p. ej. «NO agregué X: falta ...»). La misma línea se repite en mayúsculas al principio de la PRIMERA parte del informe final, justo después de «PRs de esta corrida»; un bloque largo al final no basta. Modo autónomo: no se escribe en el chat, va arriba del informe.
- El informe final lleva UN bloque «Variables de entorno: lo que hizo la skill» con una fila por variable y destino: acción (creada, ya existía, pendiente de valor, no se pudo y por qué), cómo se comprobó (`set` o `falta` y longitud, sin valor) y la copia previa dejada. Reemplaza a «Variables en Infisical (dev)» y «Agregar a Infisical (manual)», que siguen valiendo como el caso Infisical de esta cadena (`references/infisical.md`, sección 4). El mensaje para quien administra producción cubre SOLO lo que no se pudo dejar puesto.
- La mini guía de `references/env-example.md`, sección 5, se entrega solo para lo pendiente.

## 9. Fallos y límites

- CLI ausente, sesión caída, 403 o destino que rechaza: no se improvisa ni se reintenta en bucle; se pasa al eslabón siguiente y se declara en el informe con el motivo y la línea exacta que debe correr el usuario.
- Sin «selector» en modo autónomo para dev, GitHub ni producción. Con una duda real de valor de un tercero: vacía y aviso, nunca una pregunta.
- Nunca `infisical export`, `infisical secrets` ni `gh secret list` con valores hacia el chat; nunca el valor en un argumento visible en una línea de comandos larga que se registre (se usa entrada estándar); nunca el valor en el `EVIDENCIA_CIERRE`, el PR ni el informe.
