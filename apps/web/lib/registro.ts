type NivelRegistro = 'info' | 'error'

interface EntradaRegistro {
  evento: string
  traceId?: string
  datos?: Record<string, unknown>
}

export function registrar(nivel: NivelRegistro, entrada: EntradaRegistro) {
  const registro = {
    fecha: new Date().toISOString(),
    nivel,
    evento: entrada.evento,
    traceId: entrada.traceId ?? crypto.randomUUID(),
    ...entrada.datos,
  }

  if (nivel === 'error') {
    console.error(JSON.stringify(registro))
    return
  }

  console.info(JSON.stringify(registro))
}
