// Preguntas deterministas de la práctica profunda: se arman con los ejemplos
// avanzados de la regla y se puntúan sin IA ni base de datos.

export const MAXIMO_PREGUNTAS_PROFUNDAS = 5
export const PUNTAJE_MINIMO_PARA_XP = 60

export interface EjemploParaPreguntas {
  coreano: string
  romanizacion: string
  traduccion: string
}

export interface ReglaParaPreguntas {
  ejemplos: EjemploParaPreguntas[]
  ejemplosAvanzados?: EjemploParaPreguntas[]
}

export interface PreguntaProfunda {
  id: string
  coreano: string
  romanizacion: string
  opciones: string[]
  indiceCorrecto: number
  explicacion: string
}

// Version publica que viaja al cliente antes de evaluar: nunca incluye el
// indice correcto ni la traduccion.
export type PreguntaPublicaProfunda = Pick<
  PreguntaProfunda,
  'id' | 'coreano' | 'romanizacion' | 'opciones'
>

export function publicarPreguntasProfundas(
  preguntas: PreguntaProfunda[],
): PreguntaPublicaProfunda[] {
  return preguntas.map(({ id, coreano, romanizacion, opciones }) => ({
    id,
    coreano,
    romanizacion,
    opciones,
  }))
}

export interface RespuestaProfunda {
  preguntaId: string
  indice: number
}

export interface DetalleRespuestaProfunda {
  preguntaId: string
  coreano: string
  romanizacion: string
  traduccion: string
  elegida: string | null
  correcta: boolean
  explicacion: string
}

export interface ResultadoPuntuacionProfunda {
  puntaje: number
  correctas: number
  total: number
  detalle: DetalleRespuestaProfunda[]
}

function hashTexto(texto: string): number {
  let hash = 2166136261

  for (let indice = 0; indice < texto.length; indice += 1) {
    hash ^= texto.charCodeAt(indice)
    hash = Math.imul(hash, 16777619)
  }

  return hash >>> 0
}

function ordenarDeterminista<T>(items: T[], semilla: string): T[] {
  return items
    .map((item, indice) => ({
      item,
      indice,
      clave: hashTexto(`${semilla}:${indice}:${String(item)}`),
    }))
    .sort((a, b) => a.clave - b.clave || a.indice - b.indice)
    .map((entrada) => entrada.item)
}

function tomarDistractores(
  traduccionCorrecta: string,
  candidatas: string[],
  semilla: string,
): string[] {
  const unicas = [...new Set(candidatas.filter((texto) => texto !== traduccionCorrecta))]
  return ordenarDeterminista(unicas, `${semilla}:distractores`).slice(0, 3)
}

export function construirPreguntasProfundas(regla: ReglaParaPreguntas): PreguntaProfunda[] {
  const avanzados = (regla.ejemplosAvanzados ?? []).slice(0, MAXIMO_PREGUNTAS_PROFUNDAS)

  if (avanzados.length === 0) {
    return []
  }

  const traducciones = [...avanzados, ...regla.ejemplos]
    .map((ejemplo) => ejemplo.traduccion.trim())
    .filter((traduccion) => traduccion.length > 0)
  const unicas = [...new Set(traducciones)]

  if (unicas.length < 2) {
    return []
  }

  return avanzados.map((ejemplo, indice) => {
    const correcta = ejemplo.traduccion.trim()
    const distractores = tomarDistractores(correcta, unicas, ejemplo.coreano)
    const opciones = ordenarDeterminista([correcta, ...distractores], `${ejemplo.coreano}:opciones`)

    return {
      id: `pregunta-${indice + 1}`,
      coreano: ejemplo.coreano,
      romanizacion: ejemplo.romanizacion,
      opciones,
      indiceCorrecto: opciones.indexOf(correcta),
      explicacion: `"${ejemplo.coreano}" (${ejemplo.romanizacion}) significa "${correcta}".`,
    }
  })
}

export function respuestasExactas(
  preguntas: PreguntaProfunda[],
  respuestas: RespuestaProfunda[],
): boolean {
  if (preguntas.length === 0 || respuestas.length !== preguntas.length) {
    return false
  }

  const porId = new Map(preguntas.map((pregunta) => [pregunta.id, pregunta]))
  const vistas = new Set<string>()

  for (const respuesta of respuestas) {
    if (vistas.has(respuesta.preguntaId)) {
      return false
    }

    const pregunta = porId.get(respuesta.preguntaId)

    if (!pregunta) {
      return false
    }

    if (
      !Number.isInteger(respuesta.indice) ||
      respuesta.indice < 0 ||
      respuesta.indice >= pregunta.opciones.length
    ) {
      return false
    }

    vistas.add(respuesta.preguntaId)
  }

  return vistas.size === porId.size
}

export function puntuarPreguntasProfundas(
  preguntas: PreguntaProfunda[],
  respuestas: RespuestaProfunda[],
): ResultadoPuntuacionProfunda {
  const porId = new Map<string, number>()

  for (const respuesta of respuestas) {
    if (!porId.has(respuesta.preguntaId)) {
      porId.set(respuesta.preguntaId, respuesta.indice)
    }
  }

  const detalle = preguntas.map((pregunta) => {
    const indice = porId.get(pregunta.id)
    const elegida =
      indice !== undefined && indice >= 0 && indice < pregunta.opciones.length
        ? (pregunta.opciones[indice] ?? null)
        : null
    const correcta = indice !== undefined && indice === pregunta.indiceCorrecto

    return {
      preguntaId: pregunta.id,
      coreano: pregunta.coreano,
      romanizacion: pregunta.romanizacion,
      traduccion: pregunta.opciones[pregunta.indiceCorrecto] ?? '',
      elegida,
      correcta,
      explicacion: pregunta.explicacion,
    }
  })

  const correctas = detalle.filter((item) => item.correcta).length
  const total = preguntas.length
  const puntaje = total > 0 ? Math.round((correctas * 100) / total) : 0

  return { puntaje, correctas, total, detalle }
}
