// Integración estática de la referencia unificada de gramática, la bandera de
// gramática profunda, la práctica profunda y los enlaces de reglas corregidos.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const raiz = fileURLToPath(new URL('../../../../../', import.meta.url))

function leer(rutaRelativa) {
  return readFileSync(join(raiz, rutaRelativa), 'utf8')
}

function existe(rutaRelativa) {
  return existsSync(join(raiz, rutaRelativa))
}

describir('Ruta unificada /gramatica con pestañas')

const paginaGramatica = leer('apps/web/app/(principal)/gramatica/page.tsx')
comprobar(
  paginaGramatica.includes('VISTAS_GRAMATICA') && paginaGramatica.includes('vista'),
  'la página /gramatica lee la vista desde la URL',
)
comprobar(
  paginaGramatica.includes('PaginaGramaticaUnificada'),
  'la página /gramatica monta la vista unificada',
)
comprobar(
  !paginaGramatica.includes('redirect('),
  'la página /gramatica no redirige al cambiar de vista',
)

const paginaAlfabeto = leer('apps/web/app/(principal)/alfabeto/page.tsx')
const paginaNumeros = leer('apps/web/app/(principal)/numeros/page.tsx')
comprobar(
  paginaAlfabeto.includes('PaginaGramaticaUnificada') &&
    paginaAlfabeto.includes('vista="alfabeto"'),
  'el alias /alfabeto renderiza la vista unificada en la pestaña Alfabeto',
)
comprobar(
  paginaNumeros.includes('PaginaGramaticaUnificada') && paginaNumeros.includes('vista="numeros"'),
  'el alias /numeros renderiza la vista unificada en la pestaña Números',
)
comprobar(
  !paginaAlfabeto.includes('redirect(') && !paginaNumeros.includes('redirect('),
  'los alias /alfabeto y /numeros no redirigen para conservar las anclas',
)

const vistas = leer('apps/web/components/gramatica/vistas-gramatica.ts')
comprobar(
  vistas.indexOf("'gramatica'") < vistas.indexOf("'numeros'") &&
    vistas.indexOf("'numeros'") < vistas.indexOf("'alfabeto'"),
  'las pestañas quedan en el orden Gramática, Números y Alfabeto',
)

const selector = leer('apps/web/components/gramatica/selector-vistas-gramatica.tsx')
comprobar(
  selector.includes('useQueryStates') &&
    selector.includes('q: null') &&
    selector.includes('nivel: null') &&
    selector.includes('pagina: null') &&
    selector.includes('sistema: null'),
  'cambiar de pestaña reinicia búsqueda, filtros, página y sistema',
)
comprobar(
  selector.includes('/gramatica?vista='),
  'desde los alias, las pestañas navegan a la ruta unificada',
)

const vistaUnificada = leer('apps/web/components/gramatica/pagina-gramatica-unificada.tsx')
comprobar(
  vistaUnificada.includes('ListaReglas') &&
    vistaUnificada.includes('ListaNumeros') &&
    vistaUnificada.includes('ListaAlfabeto'),
  'la vista unificada conserva gramática, números y alfabeto',
)
comprobar(
  vistaUnificada.includes('FiltrosGramatica') &&
    vistaUnificada.includes('PaginacionGramatica') &&
    vistaUnificada.includes('ListaNumeros'),
  'la vista unificada conserva búsqueda, paginación y la lista de números',
)
comprobar(
  vistaUnificada.includes('isFeatureEnabled') &&
    vistaUnificada.includes("'gramatica-profunda'") &&
    vistaUnificada.includes('ControlGramaticaProfunda'),
  'la cabecera de /gramatica respeta la bandera y muestra el control de gramática profunda',
)

const navegacion = leer('apps/web/components/panel/nav-principal.tsx')
comprobar(
  /href:\s*'\/gramatica',\s*etiqueta:\s*'Gramática'/.test(navegacion),
  'la navegación conserva una sola entrada de Gramática',
)
comprobar(
  !/href:\s*'\/alfabeto'/.test(navegacion) && !/href:\s*'\/numeros'/.test(navegacion),
  'la navegación ya no tiene entradas directas de Alfabeto ni Números',
)

describir('Bandera y campos profundos condicionales')

const banderas = JSON.parse(leer('packages/db/seeds/banderas.json'))
const banderaProfunda = banderas.find((bandera) => bandera.nombre === 'gramatica-profunda')
comprobarIgual(
  banderaProfunda?.habilitado,
  true,
  'la bandera gramatica-profunda queda habilitada en el seed',
)

const control = leer('apps/web/components/gramatica/control-gramatica-profunda.tsx')
comprobar(
  control.includes('/api/preferencias') &&
    control.includes('modoGramaticaProfunda') &&
    control.includes('router.refresh()') &&
    control.includes('toast.add') &&
    control.includes('error'),
  'el control guarda la preferencia, refresca la vista y avisa con toast',
)

comprobar(
  /modoProfundoActivo[\s\S]{0,400}comparisonEn/.test(vistaUnificada) ||
    /incluirProfundidad[\s\S]{0,400}comparacionEn/.test(vistaUnificada),
  'la vista unificada solo pide los campos profundos cuando el modo está activo',
)

const progresoGramatica = leer('apps/web/lib/progreso-gramatica.ts')
comprobar(
  progresoGramatica.includes('incluirProfundidad') &&
    /incluirProfundidad[\s\S]{0,300}comparacionEn/.test(progresoGramatica),
  'obtenerRepasoDeRegla omite los campos profundos si no se piden',
)

const lecciones = leer('apps/web/lib/lecciones.ts')
comprobar(
  lecciones.includes('incluirProfundidad') &&
    /incluirProfundidad[\s\S]{0,300}comparacionEn/.test(lecciones),
  'obtenerLeccionPorSlug omite los campos profundos si no se piden',
)

const paginaLeccion = leer('apps/web/app/lecciones/[slug]/page.tsx')
const paginaRepaso = leer('apps/web/app/gramatica/[slug]/repaso/page.tsx')
comprobar(
  paginaLeccion.includes("isFeatureEnabled('gramatica-profunda')") &&
    paginaLeccion.includes('obtenerLeccionPorSlug(slug, modoProfundoActivo)'),
  'la página de lección pasa el estado real de gramática profunda',
)
comprobar(
  paginaRepaso.includes("isFeatureEnabled('gramatica-profunda')") &&
    paginaRepaso.includes('obtenerRepasoDeRegla(sesion.user.id, slug, modoProfundoActivo)'),
  'la página de repaso pasa el estado real de gramática profunda',
)

describir('Práctica profunda de gramática')

const paginaProfundizar = 'apps/web/app/gramatica/[slug]/profundizar/page.tsx'
const apiProfundizar = 'apps/web/app/api/gramatica/profundizar/route.ts'
const servidorProfunda = 'apps/web/lib/gramatica-profunda-servidor.ts'
const clienteProfunda = 'apps/web/components/gramatica/practica-profunda.tsx'

comprobar(existe(paginaProfundizar), 'existe la página /gramatica/[slug]/profundizar')
comprobar(existe(apiProfundizar), 'existe la API POST /api/gramatica/profundizar')

const paginaContenido = leer(paginaProfundizar)
comprobar(
  paginaContenido.includes('obtenerSesion') &&
    paginaContenido.includes('obtenerEstadoGramaticaProfunda') &&
    paginaContenido.includes('obtenerReglaParaProfundizar') &&
    paginaContenido.includes('reglaDesbloqueadaPorNivel') &&
    paginaContenido.includes('construirPreguntasProfundas'),
  'la página de práctica valida sesión, modo activo, regla y desbloqueo por nivel',
)

const apiContenido = leer(apiProfundizar)
comprobar(
  apiContenido.includes('obtenerSesion') &&
    apiContenido.includes('consumirLimite') &&
    apiContenido.includes('esquemaSolicitudPracticaProfunda') &&
    apiContenido.includes('withErrorHandler'),
  'la API valida sesión, límite de uso y cuerpo con Zod',
)
comprobar(
  apiContenido.includes('esquemaRespuestaPracticaProfunda'),
  'la API devuelve un resumen validado con Zod',
)

const servidorContenido = leer(servidorProfunda)
comprobar(
  servidorContenido.includes('deepGrammarPractices') &&
    servidorContenido.includes('XP_PRACTICA_PROFUNDA') &&
    servidorContenido.includes('otorgarPracticaEnTransaccion') &&
    servidorContenido.includes('onConflictDoUpdate') &&
    servidorContenido.includes('xpOtorgado'),
  'la práctica actualiza deep_grammar_practices y otorga XP una sola vez por regla',
)
comprobar(
  servidorContenido.includes('respuestasExactas') &&
    servidorContenido.includes('puntuarPreguntasProfundas'),
  'el servidor recalcula el puntaje y exige el conjunto exacto de respuestas',
)

const clienteContenido = leer(clienteProfunda)
comprobar(
  clienteContenido.includes('enviarPracticaProfunda') &&
    clienteContenido.includes('Reintentar') &&
    clienteContenido.includes('Volver a gramática') &&
    clienteContenido.includes('role="alert"') &&
    !clienteContenido.includes('style={{'),
  'la interfaz de práctica muestra carga, error, resultado, reintento y vuelta sin estilos inline',
)

const listaReglas = leer('apps/web/components/gramatica/lista-reglas.tsx')
comprobar(
  listaReglas.includes('/gramatica/${item.slug}/profundizar'),
  'el diálogo y la tarjeta enlazan la práctica profunda de cada regla',
)

describir('Contenido y enlaces corregidos')

const reglaA1 = JSON.parse(leer('packages/db/seeds/gramatica/a1/10-numeros-nativos-sino.json'))
comprobarIgual(
  reglaA1.slug,
  'numeros-nativos-sino-coreanos',
  'la regla A1 de números es la esperada',
)
comprobarIgual(
  reglaA1.ejemplosAvanzados?.length,
  3,
  'la regla A1 de números trae 3 ejemplos avanzados',
)
comprobar(
  Array.isArray(reglaA1.ejemplosAvanzados) &&
    reglaA1.ejemplosAvanzados.every(
      (ejemplo) =>
        typeof ejemplo.coreano === 'string' &&
        ejemplo.coreano.length > 0 &&
        typeof ejemplo.romanizacion === 'string' &&
        ejemplo.romanizacion.length > 0 &&
        typeof ejemplo.traduccion === 'string' &&
        ejemplo.traduccion.length > 0,
    ),
  'los ejemplos avanzados de la regla A1 tienen coreano, romanización y traducción',
)

const retoSemanal = leer('apps/web/components/reto/reto-semanal.tsx')
comprobar(
  !retoSemanal.includes('/gramatica/${') &&
    retoSemanal.includes('/gramatica?q=${encodeURIComponent('),
  'el reto semanal enlaza a /gramatica?q= en lugar de la ruta inexistente /gramatica/<slug>',
)

const listaErrores = leer('apps/web/app/(principal)/repasos/lista-errores-texto.tsx')
comprobar(
  !listaErrores.includes('/gramatica/${') &&
    listaErrores.includes('/gramatica?q=${encodeURIComponent('),
  'los errores de texto libre enlazan a /gramatica?q=',
)
