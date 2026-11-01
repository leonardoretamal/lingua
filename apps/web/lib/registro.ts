import pino from 'pino'

type NivelRegistro = 'info' | 'error'

interface EntradaRegistro {
  evento: string
  traceId?: string
  datos?: Record<string, unknown>
}

const nivel = process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'production' ? 'info' : 'debug')

const logger = pino({
  level: nivel,
  base: undefined,
  timestamp: pino.stdTimeFunctions.isoTime,
  messageKey: 'evento',
  formatters: {
    level: (etiqueta) => ({ nivel: etiqueta }),
  },
})

export function registrar(nivelRegistro: NivelRegistro, entrada: EntradaRegistro) {
  const contexto = {
    traceId: entrada.traceId ?? crypto.randomUUID(),
    ...entrada.datos,
  }

  logger[nivelRegistro](contexto, entrada.evento)
}
