# Reglas de esperas

Aplica a toda espera: comandos, builds, pruebas, servicios que arrancan, red, API, navegador, correo o mensajes de otro agente.

## Principio

Se espera por condición real, nunca por tiempo fijo. Prohibido `sleep N` "por si acaso".

## Cómo se espera

- `curl --retry` o `curl --retry-connrefused` para un servicio que arranca.
- `until curl -sf <url>; do sleep 1; done` para una condición local.
- `until grep -q "<texto>" <log>; do sleep 1; done` para un proceso que escribe en un log.
- `gh pr checks --watch` para el CI remoto.
- Un proceso en segundo plano que avisa al terminar, con su log.
- Un monitor de eventos cuando la herramienta lo ofrece.

El `sleep` solo vale como intervalo dentro de un sondeo con condición y con tope: 1 a 2 segundos en local, 15 a 30 segundos en API remota. Nunca como la espera en sí.

Mientras algo corre, se hace otra cosa útil o se lee el log en consultas cortas. No se espera quieto ni se sondea a ciegas.

Lo que depende de otra persona o de otro agente no se sondea: se termina el turno y el aviso llega solo.

## Tope

- 5 minutos por defecto.
- 60 a 120 segundos para cosas locales (un servicio que arranca, un comando de desarrollo).
- El tope es un techo, no una espera: si la condición se cumple antes, se sigue en ese instante.

## Al llegar al tope o sin avance en 2 minutos

1. Diagnosticar por qué: servicio caído, configuración rota, proceso colgado, compilación en frío.
2. Arreglar lo que se pueda arreglar.
3. Si solo es lentitud por naturaleza, no ampliar el tiempo por cuenta propia: se informa qué se espera, cuánto lleva y qué se diagnosticó, y se propone el tiempo extra.
4. En modo autónomo, la decisión la toma el agente y la registra.

## Casos frecuentes

- **Suite de pruebas o E2E:** máximo aproximado de 5 minutos. Se lanzan en segundo plano con `timeout 300`, log y consultas cortas. Un proyecto de Playwright por llamada (`--project=chromium`, luego `--project=mobile`). Si no arranca a la primera, se cubre por otra vía y se declara la causa.
- **Compilación en frío de Next:** se precalienta con un `curl` a la ruta y no cuenta como fallo.
- **Servicios de desarrollo:** se levantan en segundo plano, una sola vez y compartidos. Antes de levantar se comprueba con `curl` si ya corren.
- **Comandos largos** (seed, migrate, build, instalación): en segundo plano con log y sin relanzarlos en bucle.
- **Navegador:** se reutiliza la ventana abierta. No se abre una segunda instancia mientras la primera se usa.
- **Correo:** si un servicio pide captcha, se detiene y se avisa a la persona responsable en lugar de intentar rodearlo.
