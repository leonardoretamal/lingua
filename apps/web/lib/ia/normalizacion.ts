// Normaliza la salida de cualquier proveedor a los contratos de corrección y
// conversación.
//
// Groq en modo JSON puede devolver el puntaje como texto ("85"), los booleanos
// como "true"/"false", claves en español o el objeto envuelto en bloques de
// código. Gemini a veces entrega texto con el JSON dentro. Estas funciones son
// puras y tolerantes: si el valor no se puede interpretar, lo devuelven sin
// cambios para que el esquema estricto decida.

export const FEEDBACK_CORRECCION_NEUTRO = 'Tu respuesta fue revisada.'

export interface ResultadoCorreccionNormalizado {
  isCorrect: boolean
  score: number
  feedback: string
  correction: string
  explanation?: string
  grammarRuleApplied?: string
  nextHint?: string
}

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function intentarParsearJson(texto: string): unknown | null {
  try {
    return JSON.parse(texto)
  } catch {
    return null
  }
}

export function extraerJson(texto: string): unknown {
  const sinFences = texto
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/, '')
    .trim()
  const directo = intentarParsearJson(sinFences)

  if (directo !== null) {
    return directo
  }

  const inicio = sinFences.indexOf('{')
  const fin = sinFences.lastIndexOf('}')

  if (inicio >= 0 && fin > inicio) {
    const recortado = intentarParsearJson(sinFences.slice(inicio, fin + 1))

    if (recortado !== null) {
      return recortado
    }
  }

  return texto
}

function leerCampo(valor: Record<string, unknown>, claves: readonly string[]): unknown {
  for (const clave of claves) {
    const candidato = valor[clave]

    if (candidato !== undefined && candidato !== null) {
      return candidato
    }
  }

  return undefined
}

function leerNumero(valor: unknown): number | null {
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return valor
  }

  if (typeof valor === 'string' && valor.trim() !== '') {
    const numero = Number(valor.trim().replace(',', '.'))
    return Number.isFinite(numero) ? numero : null
  }

  return null
}

function leerBooleano(valor: unknown): boolean | null {
  if (typeof valor === 'boolean') {
    return valor
  }

  if (typeof valor === 'number') {
    if (valor === 1) {
      return true
    }

    if (valor === 0) {
      return false
    }

    return null
  }

  if (typeof valor === 'string') {
    const texto = valor.trim().toLowerCase()

    if (['true', '1', 'si', 'sí', 'verdadero', 'yes'].includes(texto)) {
      return true
    }

    if (['false', '0', 'no', 'falso'].includes(texto)) {
      return false
    }
  }

  return null
}

function acotarPuntaje(valor: number): number {
  return Math.min(100, Math.max(0, Math.round(valor)))
}

function leerTexto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : ''
}

function leerTextoOpcional(valor: unknown): string | undefined {
  const texto = leerTexto(valor)
  return texto.length > 0 ? texto : undefined
}

const CLAVES_CONTENEDOR = ['mensaje', 'respuesta', 'data'] as const
const LIMITE_PISTA = 220

function desenvolver(valor: Record<string, unknown>): Record<string, unknown> {
  for (const clave of CLAVES_CONTENEDOR) {
    const candidato = valor[clave]

    if (esRegistro(candidato)) {
      return candidato
    }
  }

  return valor
}

function leerPrimerTexto(valor: Record<string, unknown>, claves: readonly string[]): string {
  for (const clave of claves) {
    const texto = leerTexto(valor[clave])

    if (texto.length > 0) {
      return texto
    }
  }

  return ''
}

export function normalizarResultadoCorreccion(bruto: unknown): unknown {
  const valor = typeof bruto === 'string' ? extraerJson(bruto) : bruto

  if (!esRegistro(valor)) {
    return bruto
  }

  const scoreCrudo = leerNumero(leerCampo(valor, ['score', 'puntuacion', 'puntuación', 'puntaje']))
  const correctoCrudo = leerBooleano(leerCampo(valor, ['isCorrect', 'correcto', 'correct']))
  const score =
    scoreCrudo === null ? (correctoCrudo === false ? 0 : 100) : acotarPuntaje(scoreCrudo)
  const isCorrect = correctoCrudo === null ? score >= 60 : correctoCrudo
  const feedback = leerTexto(
    leerCampo(valor, ['feedback', 'retroalimentacion', 'retroalimentación']),
  )
  const correction = leerTexto(leerCampo(valor, ['correction', 'correccion', 'corrección']))
  const explanation = leerTextoOpcional(
    leerCampo(valor, ['explanation', 'explicacion', 'explicación']),
  )
  const grammarRuleApplied = leerTextoOpcional(
    leerCampo(valor, ['grammarRuleApplied', 'reglaGramatical', 'regla']),
  )
  const nextHint = leerTextoOpcional(leerCampo(valor, ['nextHint', 'pista']))

  const normalizado: ResultadoCorreccionNormalizado = {
    isCorrect,
    score,
    feedback: feedback.length > 0 ? feedback : FEEDBACK_CORRECCION_NEUTRO,
    correction,
  }

  if (explanation !== undefined) {
    normalizado.explanation = explanation
  }

  if (grammarRuleApplied !== undefined) {
    normalizado.grammarRuleApplied = grammarRuleApplied
  }

  if (nextHint !== undefined) {
    normalizado.nextHint = nextHint
  }

  return normalizado
}

export function normalizarRespuestaConversacion(bruto: unknown): unknown {
  const parseado = typeof bruto === 'string' ? extraerJson(bruto) : bruto

  if (!esRegistro(parseado)) {
    return bruto
  }

  const valor = desenvolver(parseado)
  const coreano = leerPrimerTexto(valor, ['coreano', 'korean', 'texto', 'respuesta'])

  if (coreano.length === 0) {
    return bruto
  }

  const romanizacion = leerPrimerTexto(valor, ['romanizacion', 'romanization', 'romanización'])
  const traduccion = leerPrimerTexto(valor, [
    'traduccion',
    'translation',
    'traducción',
    'espanol',
    'español',
  ])
  const correccion = leerPrimerTexto(valor, ['correccion', 'correction'])
  // La pista es opcional: se acota al limite del esquema en vez de tumbar el turno.
  const pista = leerPrimerTexto(valor, ['pista', 'hint']).slice(0, LIMITE_PISTA)

  const normalizado: Record<string, unknown> = { coreano }

  if (romanizacion.length > 0) {
    normalizado.romanizacion = romanizacion
  }

  if (traduccion.length > 0) {
    normalizado.traduccion = traduccion
  }

  if (correccion.length > 0) {
    normalizado.correccion = correccion
  }

  if (pista.length > 0) {
    normalizado.pista = pista
  }

  return normalizado
}

// El veredicto del chat y de la llamada comparte forma. Groq a veces devuelve
// la clave `score` o envuelve el objeto en `resultado`; sin esta normalizacion
// el esquema estricto falla y la evaluacion cae al respaldo.
export function normalizarEvaluacion(bruto: unknown): unknown {
  const parseado = typeof bruto === 'string' ? extraerJson(bruto) : bruto

  if (!esRegistro(parseado)) {
    return bruto
  }

  const valor = desenvolver(parseado)
  const contenido = esRegistro(valor.resultado) ? valor.resultado : valor
  const puntajeCrudo = leerNumero(
    leerCampo(contenido, ['puntaje', 'score', 'puntuacion', 'puntuación']),
  )

  // Un veredicto incompleto no se completa a mano: se deja tal cual para que
  // el esquema lo rechace y la cascada pruebe otro proveedor.
  if (
    puntajeCrudo === null ||
    !Number.isInteger(puntajeCrudo) ||
    puntajeCrudo < 0 ||
    puntajeCrudo > 100
  ) {
    return bruto
  }

  const feedback = leerTexto(
    leerCampo(contenido, ['feedback', 'retroalimentacion', 'retroalimentación']),
  )

  if (feedback.length === 0) {
    return bruto
  }

  const resumen = leerTextoOpcional(leerCampo(contenido, ['resumen', 'summary']))
  const normalizado: Record<string, unknown> = {
    puntaje: puntajeCrudo,
    feedback,
  }

  if (resumen !== undefined) {
    normalizado.resumen = resumen
  }

  return normalizado
}
