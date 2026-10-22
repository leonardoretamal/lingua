// Normaliza la salida de cualquier proveedor al contrato de corrección.
//
// Groq en modo JSON puede devolver el puntaje como texto ("85"), los booleanos
// como "true"/"false", claves en español o el objeto envuelto en bloques de
// código. Gemini a veces entrega texto con el JSON dentro. Esta función es pura
// y tolerante: si el valor no se puede interpretar, lo devuelve sin cambios
// para que el esquema estricto decida.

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

function extraerJson(texto: string): unknown {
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
