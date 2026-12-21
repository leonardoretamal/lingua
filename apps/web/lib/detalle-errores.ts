import type { ParEmparejar, ResultadoEjercicio, ValorEjercicio } from '@lingua/types'

import type { EjercicioReproducible } from './lecciones'

export interface DetalleErrorLeccion {
  ejercicioId: string
  tipo: EjercicioReproducible['tipo']
  enunciado: string
  respuestaElegida: string
  respuestaCorrecta: string
  explicacion: string | null
}

const SIN_RESPUESTA = 'Sin respuesta'
const SIN_SELECCION = 'Sin selección'
const SIN_PARES = 'Sin pares'

function normalizarOracion(oracion: string): string {
  return oracion
    .toLowerCase()
    .replace(/[.,!?¿¡"'“”‘’]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function mismaFrase(propuesta: string, esperada: string): boolean {
  const normalizadaPropuesta = normalizarOracion(propuesta)
  const normalizadaEsperada = normalizarOracion(esperada)

  if (normalizadaPropuesta.length === 0 || normalizadaEsperada.length === 0) {
    return false
  }

  return (
    normalizadaPropuesta === normalizadaEsperada ||
    normalizadaPropuesta.replace(/\s+/g, '') === normalizadaEsperada.replace(/\s+/g, '')
  )
}

function textoDeRespuesta(valor: ValorEjercicio | undefined): string {
  if (valor?.tipo === 'texto') {
    return valor.texto.trim().length > 0 ? valor.texto : SIN_RESPUESTA
  }

  return SIN_RESPUESTA
}

function transcripcionDeVoz(valor: ValorEjercicio | undefined): string {
  if (valor?.tipo === 'voz') {
    return valor.transcripcion.trim().length > 0 ? valor.transcripcion : 'Sin transcripción'
  }

  return 'Sin transcripción'
}

function formatearBooleano(valor: boolean | undefined): string {
  if (valor === true) {
    return 'Verdadero'
  }

  if (valor === false) {
    return 'Falso'
  }

  return SIN_RESPUESTA
}

function formatearPares(pares: ParEmparejar[], ids?: string[]): string {
  const seleccionados = ids ? pares.filter((par) => ids.includes(par.id)) : pares

  if (seleccionados.length === 0) {
    return SIN_PARES
  }

  return seleccionados.map((par) => `${par.coreano} = ${par.espanol}`).join(', ')
}

function unirExplicaciones(textos: (string | undefined)[]): string | null {
  const presentes = textos.filter((texto): texto is string => Boolean(texto))
  return presentes.length > 0 ? presentes.join(' ') : null
}

interface ContenidoDetalleError {
  enunciado: string
  respuestaElegida: string
  respuestaCorrecta: string
  explicacion: string | null
}

interface PreguntaConOpciones {
  id: string
  enunciado: string
  opciones: string[]
  indiceCorrecto: number
  explicacion?: string
}

function construirContenido(
  ejercicio: EjercicioReproducible,
  resultado: ResultadoEjercicio,
  valor: ValorEjercicio | undefined,
): ContenidoDetalleError {
  switch (ejercicio.tipo) {
    case 'presentacion':
      return {
        enunciado: `Presentación: ${ejercicio.payload.coreano} (${ejercicio.payload.traduccion})`,
        respuestaElegida: 'No requiere respuesta',
        respuestaCorrecta: 'No requiere respuesta',
        explicacion: resultado.explicacion ?? null,
      }
    case 'escuchar-elegir':
    case 'leer-elegir': {
      const payload = ejercicio.payload
      const elegida =
        valor?.tipo === 'opcion' ? (payload.opciones[valor.indice] ?? SIN_RESPUESTA) : SIN_RESPUESTA
      const correcta = payload.opciones[payload.indiceCorrecto] ?? 'Sin opción correcta'
      const enunciado =
        ejercicio.tipo === 'escuchar-elegir'
          ? `Escucha y elige la transcripción: ${payload.coreano}`
          : payload.direccion === 'es-ko'
            ? `Elige la opción en coreano para: ${payload.espanol ?? payload.coreano}`
            : `Elige la traducción correcta de: ${payload.coreano}`

      return {
        enunciado,
        respuestaElegida: elegida,
        respuestaCorrecta: correcta,
        explicacion: resultado.explicacion ?? payload.explicacion ?? null,
      }
    }
    case 'ordenar-palabras': {
      const payload = ejercicio.payload
      const elegida =
        valor?.tipo === 'orden' && valor.palabras.length > 0
          ? valor.palabras.join(' ')
          : SIN_RESPUESTA

      return {
        enunciado: `Ordena las palabras para decir: ${payload.traduccion}`,
        respuestaElegida: elegida,
        respuestaCorrecta: payload.oracionCorrecta,
        explicacion: resultado.explicacion ?? payload.explicacion ?? null,
      }
    }
    case 'emparejar': {
      const payload = ejercicio.payload
      const ids = valor?.tipo === 'pares' ? valor.coincidencias : []

      return {
        enunciado:
          payload.modo === 'audio'
            ? 'Une cada audio con su palabra en coreano'
            : 'Une cada palabra coreana con su traducción',
        respuestaElegida: formatearPares(payload.pares, ids),
        respuestaCorrecta: formatearPares(payload.pares),
        explicacion: resultado.explicacion ?? payload.explicacion ?? null,
      }
    }
    case 'highlighter': {
      const payload = ejercicio.payload
      const seleccion =
        valor?.tipo === 'highlighter' && valor.seleccion.length > 0
          ? valor.seleccion.join(', ')
          : SIN_SELECCION

      return {
        enunciado: `Resalta las expresiones clave del texto: ${payload.texto}`,
        respuestaElegida: seleccion,
        respuestaCorrecta:
          payload.fragmentos.length > 0 ? payload.fragmentos.join(', ') : 'Sin fragmentos',
        explicacion: resultado.explicacion ?? payload.explicacion ?? null,
      }
    }
    case 'true-false': {
      const payload = ejercicio.payload
      const respuestas = new Map(
        (valor?.tipo === 'verdadero-falso' ? valor.respuestas : []).map((respuesta) => [
          respuesta.id,
          respuesta.valor,
        ]),
      )
      const items = payload.afirmaciones.map((afirmacion) => ({
        afirmacion,
        elegida: respuestas.get(afirmacion.id),
      }))
      const falladas = items.filter((item) => item.elegida !== item.afirmacion.verdadero)
      const usadas = falladas.length > 0 ? falladas : items
      const base = payload.instrucciones ?? 'Marca si cada afirmación es verdadera o falsa'
      const enunciado =
        usadas.length > 0
          ? `${base}. ${falladas.length > 0 ? 'Afirmaciones falladas' : 'Afirmaciones'}: ${usadas
              .map((item, indice) => `${indice + 1}) ${item.afirmacion.enunciado}`)
              .join(' ')}`
          : base

      return {
        enunciado,
        respuestaElegida:
          usadas.length > 0
            ? usadas
                .map((item, indice) => `${indice + 1}) ${formatearBooleano(item.elegida)}`)
                .join('; ')
            : SIN_RESPUESTA,
        respuestaCorrecta:
          usadas.length > 0
            ? usadas
                .map(
                  (item, indice) =>
                    `${indice + 1}) ${formatearBooleano(item.afirmacion.verdadero)}`,
                )
                .join('; ')
            : 'Sin afirmaciones',
        explicacion:
          resultado.explicacion ??
          unirExplicaciones(falladas.map((item) => item.afirmacion.explicacion)),
      }
    }
    case 'test-mixto': {
      const payload = ejercicio.payload
      const respuestas = new Map(
        (valor?.tipo === 'test' ? valor.respuestas : []).map((respuesta) => [
          respuesta.preguntaId,
          respuesta.respuesta,
        ]),
      )
      const items = payload.preguntas.map((pregunta) => {
        const elegida = respuestas.get(pregunta.id) ?? ''
        const esperada = pregunta.respuesta ?? ''
        const correcta =
          pregunta.tipo === 'elegir'
            ? esperada.trim().length > 0 && elegida.trim() === esperada.trim()
            : mismaFrase(elegida, esperada)

        return { pregunta, elegida, correcta }
      })
      const falladas = items.filter((item) => !item.correcta)
      const usadas = falladas.length > 0 ? falladas : items
      const base = payload.instrucciones ?? 'Responde todas las preguntas del test'
      const enunciado =
        usadas.length > 0
          ? `${base}. ${falladas.length > 0 ? 'Preguntas falladas' : 'Preguntas'}: ${usadas
              .map((item, indice) => `${indice + 1}) ${item.pregunta.enunciado}`)
              .join(' ')}`
          : base

      return {
        enunciado,
        respuestaElegida:
          usadas.length > 0
            ? usadas
                .map(
                  (item, indice) =>
                    `${indice + 1}) ${
                      item.elegida.trim().length > 0 ? item.elegida : SIN_RESPUESTA
                    }`,
                )
                .join('; ')
            : SIN_RESPUESTA,
        respuestaCorrecta:
          usadas.length > 0
            ? usadas
                .map((item, indice) => {
                  const esperada = item.pregunta.respuesta
                  const texto = esperada && esperada.trim().length > 0 ? esperada : SIN_RESPUESTA
                  return `${indice + 1}) ${texto}`
                })
                .join('; ')
            : 'Sin preguntas',
        explicacion:
          resultado.explicacion ??
          unirExplicaciones(falladas.map((item) => item.pregunta.explicacion)),
      }
    }
    case 'lectura':
    case 'gramatica': {
      const preguntas: readonly PreguntaConOpciones[] =
        ejercicio.tipo === 'lectura' ? ejercicio.payload.preguntas : ejercicio.payload.preguntas
      const respuestas = new Map(
        (valor?.tipo === 'test' ? valor.respuestas : []).map((respuesta) => [
          respuesta.preguntaId,
          respuesta.respuesta,
        ]),
      )
      const items = preguntas.map((pregunta) => {
        const elegida = respuestas.get(pregunta.id) ?? ''
        const correcta = pregunta.opciones[pregunta.indiceCorrecto]

        return {
          pregunta,
          elegida,
          correcta: correcta !== undefined && elegida === correcta,
        }
      })
      const falladas = items.filter((item) => !item.correcta)
      const usadas = falladas.length > 0 ? falladas : items
      const etiqueta =
        ejercicio.tipo === 'lectura'
          ? `Lectura${ejercicio.payload.titulo ? ` "${ejercicio.payload.titulo}"` : ''}`
          : `Gramática (${ejercicio.payload.reglaNombre})`
      const enunciado =
        usadas.length > 0
          ? `${etiqueta}. ${falladas.length > 0 ? 'Preguntas falladas' : 'Preguntas'}: ${usadas
              .map((item, indice) => `${indice + 1}) ${item.pregunta.enunciado}`)
              .join(' ')}`
          : etiqueta

      return {
        enunciado,
        respuestaElegida:
          usadas.length > 0
            ? usadas
                .map(
                  (item, indice) =>
                    `${indice + 1}) ${
                      item.elegida.trim().length > 0 ? item.elegida : SIN_RESPUESTA
                    }`,
                )
                .join('; ')
            : SIN_RESPUESTA,
        respuestaCorrecta:
          usadas.length > 0
            ? usadas
                .map(
                  (item, indice) =>
                    `${indice + 1}) ${
                      item.pregunta.opciones[item.pregunta.indiceCorrecto] ?? 'Sin opción correcta'
                    }`,
                )
                .join('; ')
            : 'Sin preguntas',
        explicacion:
          resultado.explicacion ??
          unirExplicaciones(falladas.map((item) => item.pregunta.explicacion)),
      }
    }
    case 'escribir-coreano': {
      const payload = ejercicio.payload

      return {
        enunciado: `Escribe en coreano: ${payload.espanol}`,
        respuestaElegida: textoDeRespuesta(valor),
        respuestaCorrecta: payload.coreano,
        explicacion: resultado.explicacion ?? payload.explicacion ?? null,
      }
    }
    case 'completar-hueco': {
      const payload = ejercicio.payload

      return {
        enunciado: `Completa el espacio: ${payload.oracionConHueco} (${payload.traduccion})`,
        respuestaElegida: textoDeRespuesta(valor),
        respuestaCorrecta: payload.respuesta,
        explicacion: resultado.explicacion ?? payload.explicacion ?? null,
      }
    }
    case 'construir-oracion': {
      const payload = ejercicio.payload

      return {
        enunciado: `Construye una oración con ${payload.reglaNombre} (${payload.reglaFormula}): ${payload.contexto}`,
        respuestaElegida: textoDeRespuesta(valor),
        respuestaCorrecta: payload.oracionCorrecta,
        explicacion: resultado.explicacion ?? payload.explicacion ?? null,
      }
    }
    case 'detectar-error': {
      const payload = ejercicio.payload

      return {
        enunciado: `Corrige la oración con error: ${payload.oracionConError} (${payload.traduccion})`,
        respuestaElegida: textoDeRespuesta(valor),
        respuestaCorrecta: payload.correccion,
        explicacion: resultado.explicacion ?? payload.explicacion ?? null,
      }
    }
    case 'pronunciar':
      return {
        enunciado: `Pronuncia la frase: ${ejercicio.payload.coreano} (${ejercicio.payload.traduccion})`,
        respuestaElegida: transcripcionDeVoz(valor),
        respuestaCorrecta: ejercicio.payload.coreano,
        explicacion: resultado.explicacion ?? null,
      }
    case 'dictado':
      return {
        enunciado: `Escucha y escribe en coreano: ${ejercicio.payload.traduccion}`,
        respuestaElegida: transcripcionDeVoz(valor),
        respuestaCorrecta: ejercicio.payload.coreano,
        explicacion: resultado.explicacion ?? null,
      }
    case 'conversacion':
    case 'llamada': {
      const payload = ejercicio.payload
      const esLlamada = ejercicio.tipo === 'llamada'

      return {
        enunciado: `${esLlamada ? 'Llamada' : 'Conversación'}: ${payload.tema}${
          payload.situacion ? ` (${payload.situacion})` : ''
        }`,
        respuestaElegida: 'Respuesta libre',
        respuestaCorrecta: `Una respuesta coherente con el tema de ${
          esLlamada ? 'la llamada' : 'la conversación'
        }`,
        explicacion: resultado.explicacion ?? null,
      }
    }
    default:
      return {
        enunciado: 'Ejercicio sin detalle',
        respuestaElegida: SIN_RESPUESTA,
        respuestaCorrecta: SIN_RESPUESTA,
        explicacion: resultado.explicacion ?? null,
      }
  }
}

export function construirDetalleErrores(
  ejercicios: readonly EjercicioReproducible[],
  resultados: readonly (ResultadoEjercicio | undefined)[],
  valores: readonly (ValorEjercicio | undefined)[] = [],
): DetalleErrorLeccion[] {
  const errores: DetalleErrorLeccion[] = []

  ejercicios.forEach((ejercicio, indice) => {
    const resultado = resultados[indice]

    if (!resultado || resultado.correcto !== false) {
      return
    }

    const contenido = construirContenido(ejercicio, resultado, valores[indice])

    errores.push({
      ejercicioId: ejercicio.id,
      tipo: ejercicio.tipo,
      ...contenido,
    })
  })

  return errores
}
