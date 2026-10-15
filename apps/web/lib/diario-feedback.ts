// Traducción del diario dentro de journal_entries.feedback.
//
// La tabla solo guarda un texto de feedback, así que la traducción de la
// intención viaja en el mismo campo. El formato original la guardaba como
// primer párrafo con un prefijo de copy ("Lo que quisiste decir: "), frágil
// ante un salto de línea dentro de la traducción o ante un cambio de ese
// copy. Ahora viaja entre dos marcadores improbables en texto normal, así la
// traducción puede tener saltos de línea y el copy vive solo en la UI.
//
// Cuando toque una migración, lo correcto es una columna o JSONB propio para
// la traducción y dejar feedback solo con la retroalimentación (ver el PR que
// introduce estos marcadores). Hasta entonces, este módulo es la única fuente
// de verdad del formato: no se arma ni se lee el feedback a mano en otro
// lado.

export const MARCADOR_INICIO_TRADUCCION = '⟦lingua:traduccion⟧'
export const MARCADOR_FIN_TRADUCCION = '⟦/lingua:traduccion⟧'

const PREFIJO_INTENCION_HISTORICO = 'Lo que quisiste decir: '

export interface ContenidoFeedbackDiario {
  traduccion?: string | null
  feedback: string
  sugerencia?: string | null
}

export interface FeedbackDiarioInterpretado {
  retroalimentacion: string | null
  traduccion: string | null
}

function sanearTraduccion(traduccion: string): string {
  return traduccion
    .split(MARCADOR_INICIO_TRADUCCION)
    .join('')
    .split(MARCADOR_FIN_TRADUCCION)
    .join('')
    .trim()
}

export function componerFeedbackDiario(valor: ContenidoFeedbackDiario): string {
  const resto = [valor.feedback, valor.sugerencia ?? null]
    .filter((parte): parte is string => Boolean(parte))
    .join('\n\n')
  const traduccion = valor.traduccion ? sanearTraduccion(valor.traduccion) : ''

  if (!traduccion) {
    return resto
  }

  const bloque = `${MARCADOR_INICIO_TRADUCCION}\n${traduccion}\n${MARCADOR_FIN_TRADUCCION}`

  return resto ? `${bloque}\n\n${resto}` : bloque
}

function interpretarFormatoHistorico(feedback: string): FeedbackDiarioInterpretado {
  const [primera, ...resto] = feedback.split('\n\n')

  if (!primera || !primera.startsWith(PREFIJO_INTENCION_HISTORICO)) {
    return { retroalimentacion: feedback, traduccion: null }
  }

  const traduccion = primera.slice(PREFIJO_INTENCION_HISTORICO.length).trim()
  const retroalimentacion = resto.join('\n\n').trim()

  return {
    retroalimentacion: retroalimentacion.length > 0 ? retroalimentacion : null,
    traduccion: traduccion.length > 0 ? traduccion : null,
  }
}

export function interpretarFeedbackDiario(feedback: string | null): FeedbackDiarioInterpretado {
  if (!feedback) {
    return { retroalimentacion: null, traduccion: null }
  }

  if (!feedback.startsWith(MARCADOR_INICIO_TRADUCCION)) {
    return interpretarFormatoHistorico(feedback)
  }

  const fin = feedback.indexOf(MARCADOR_FIN_TRADUCCION)

  if (fin === -1) {
    return { retroalimentacion: feedback, traduccion: null }
  }

  const traduccion = feedback.slice(MARCADOR_INICIO_TRADUCCION.length, fin).trim()
  const retroalimentacion = feedback.slice(fin + MARCADOR_FIN_TRADUCCION.length).trim()

  return {
    retroalimentacion: retroalimentacion.length > 0 ? retroalimentacion : null,
    traduccion: traduccion.length > 0 ? traduccion : null,
  }
}
