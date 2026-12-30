// Eventos JSON que devuelve el motor TinyASR al empujar audio y al cerrar la
// sesión. Se acumulan las palabras confirmadas y se separa la parte abierta
// que todavía puede cambiar.

export interface PalabraReconocida {
  text: string
  start?: number
  end?: number
  join?: boolean
}

export interface EventoReconocimiento {
  type: string
  words?: PalabraReconocida[]
  open?: PalabraReconocida[]
  tail?: PalabraReconocida[]
}

export interface EstadoReconocimiento {
  finales: PalabraReconocida[]
  abiertas: PalabraReconocida[]
  cola: PalabraReconocida[]
}

export interface TextoReconocimiento {
  final: string
  parcial: string
  completo: string
}

export function crearEstadoReconocimiento(): EstadoReconocimiento {
  return { finales: [], abiertas: [], cola: [] }
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null
}

export function normalizarPalabras(valor: unknown): PalabraReconocida[] {
  if (!Array.isArray(valor)) {
    return []
  }

  const palabras: PalabraReconocida[] = []

  for (const item of valor) {
    if (!esObjeto(item)) {
      continue
    }

    const text = item.text

    if (typeof text !== 'string') {
      continue
    }

    const palabra: PalabraReconocida = { text }

    if (typeof item.start === 'number' && Number.isFinite(item.start)) {
      palabra.start = item.start
    }

    if (typeof item.end === 'number' && Number.isFinite(item.end)) {
      palabra.end = item.end
    }

    if (item.join === true) {
      palabra.join = true
    }

    palabras.push(palabra)
  }

  return palabras
}

export function normalizarEventos(datos: unknown): EventoReconocimiento[] {
  if (!Array.isArray(datos)) {
    return []
  }

  const eventos: EventoReconocimiento[] = []

  for (const item of datos) {
    if (!esObjeto(item) || typeof item.type !== 'string') {
      continue
    }

    if (item.type === 'commit' || item.type === 'replace') {
      eventos.push({ type: item.type, words: normalizarPalabras(item.words) })
      continue
    }

    if (item.type === 'partial') {
      eventos.push({
        type: 'partial',
        open: normalizarPalabras(item.open),
        tail: normalizarPalabras(item.tail),
      })
      continue
    }

    eventos.push({ type: item.type })
  }

  return eventos
}

export function aplicarEventos(
  estado: EstadoReconocimiento,
  eventos: EventoReconocimiento[],
): EstadoReconocimiento {
  let finales = estado.finales
  let abiertas = estado.abiertas
  let cola = estado.cola

  for (const evento of eventos) {
    if (evento.type === 'commit') {
      finales = [...finales, ...normalizarPalabras(evento.words)]
      abiertas = []
      cola = []
      continue
    }

    if (evento.type === 'replace') {
      finales = normalizarPalabras(evento.words)
      abiertas = []
      cola = []
      continue
    }

    if (evento.type === 'partial') {
      abiertas = normalizarPalabras(evento.open)
      cola = normalizarPalabras(evento.tail)
    }
  }

  return { finales, abiertas, cola }
}

export function unirPalabras(palabras: PalabraReconocida[]): string {
  let texto = ''

  palabras.forEach((palabra, posicion) => {
    const contenido = palabra.text.replace(/[\r\n]+/g, ' ').trim()

    if (contenido.length === 0) {
      return
    }

    const necesitaEspacio = texto.length > 0 && posicion > 0 && !palabra.join

    if (necesitaEspacio && !texto.endsWith(' ')) {
      texto += ' '
    }

    texto += contenido
  })

  return texto.replace(/\s+/g, ' ').trim()
}

export function leerTextoReconocimiento(estado: EstadoReconocimiento): TextoReconocimiento {
  const final = unirPalabras(estado.finales)
  const parcial = unirPalabras([...estado.abiertas, ...estado.cola])
  const completo = unirPalabras([...estado.finales, ...estado.abiertas, ...estado.cola])

  return { final, parcial, completo }
}
