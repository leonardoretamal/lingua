import { extraerJson } from '../ia/normalizacion'

function esRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function leerTexto(valor: unknown): string {
  return typeof valor === 'string' ? valor.trim() : ''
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

function desenvolver(valor: Record<string, unknown>): Record<string, unknown> {
  const candidatos = ['mensaje', 'resultado', 'data'] as const

  for (const clave of candidatos) {
    const candidato = valor[clave]

    if (esRegistro(candidato)) {
      return candidato
    }
  }

  return valor
}

function normalizarBloque(bruto: unknown): Record<string, unknown> | null {
  if (!esRegistro(bruto)) {
    return null
  }

  const coreano = leerPrimerTexto(bruto, ['coreano', 'hangul', 'korean', 'texto'])
  const romanizacion = leerPrimerTexto(bruto, ['romanizacion', 'romanización', 'romanization'])
  const traduccion = leerPrimerTexto(bruto, ['traduccion', 'traducción', 'translation', 'espanol'])

  if (coreano.length === 0 || romanizacion.length === 0 || traduccion.length === 0) {
    return null
  }

  return { coreano, romanizacion, traduccion }
}

export function normalizarRespuestaChatLibre(bruto: unknown): unknown {
  const parseado = typeof bruto === 'string' ? extraerJson(bruto) : bruto

  if (!esRegistro(parseado)) {
    return bruto
  }

  const valor = desenvolver(parseado)
  const respuesta = leerPrimerTexto(valor, ['respuesta', 'texto', 'explicacion', 'contenido'])
  const bloquesCrudos = Array.isArray(valor.bloques)
    ? valor.bloques
    : Array.isArray(valor.blocks)
      ? valor.blocks
      : []

  const bloques: Record<string, unknown>[] = []

  for (const bloqueCrudo of bloquesCrudos) {
    const bloque = normalizarBloque(bloqueCrudo)

    if (bloque) {
      bloques.push(bloque)
    }
  }

  const coreanoSuelto = leerPrimerTexto(valor, ['coreano', 'hangul'])
  const romanizacionSuelta = leerPrimerTexto(valor, ['romanizacion', 'romanización'])
  const traduccionSuelta = leerPrimerTexto(valor, ['traduccion', 'traducción'])

  if (
    bloques.length === 0 &&
    coreanoSuelto.length > 0 &&
    romanizacionSuelta.length > 0 &&
    traduccionSuelta.length > 0
  ) {
    bloques.push({
      coreano: coreanoSuelto,
      romanizacion: romanizacionSuelta,
      traduccion: traduccionSuelta,
    })
  }

  const textoRespuesta =
    respuesta.length > 0
      ? respuesta
      : traduccionSuelta.length > 0
        ? traduccionSuelta
        : coreanoSuelto

  if (textoRespuesta.length === 0 && bloques.length === 0) {
    return bruto
  }

  return {
    respuesta: textoRespuesta.length > 0 ? textoRespuesta : 'Revisa los bloques de coreano.',
    bloques,
  }
}

export function normalizarResumenChatLibre(bruto: unknown): unknown {
  const parseado = typeof bruto === 'string' ? extraerJson(bruto) : bruto

  if (typeof parseado === 'string') {
    const resumen = parseado.trim()
    return resumen.length > 0 ? { resumen } : bruto
  }

  if (!esRegistro(parseado)) {
    return bruto
  }

  const valor = desenvolver(parseado)
  const resumen = leerPrimerTexto(valor, ['resumen', 'summary', 'texto', 'contenido'])

  return resumen.length > 0 ? { resumen } : bruto
}

export function normalizarSugerenciasChatLibre(bruto: unknown): unknown {
  const parseado = typeof bruto === 'string' ? extraerJson(bruto) : bruto

  if (!esRegistro(parseado)) {
    return bruto
  }

  const valor = desenvolver(parseado)
  const crudas = Array.isArray(valor.sugerencias)
    ? valor.sugerencias
    : Array.isArray(valor.ideas)
      ? valor.ideas
      : Array.isArray(valor.suggestions)
        ? valor.suggestions
        : []

  const vistas = new Set<string>()
  const sugerencias: string[] = []

  for (const cruda of crudas) {
    const texto = leerTexto(cruda).replace(/^[-*•]\s*/, '')

    if (texto.length === 0 || vistas.has(texto)) {
      continue
    }

    vistas.add(texto)
    sugerencias.push(texto.slice(0, 160))

    if (sugerencias.length >= 5) {
      break
    }
  }

  return sugerencias.length > 0 ? { sugerencias } : bruto
}
