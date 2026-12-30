// Romanización revisada del coreano (Revised Romanization) para acompañar al
// hangul en la transcripción en vivo. Aplica las reglas de pronunciación
// estándar entre sílabas contiguas de una misma palabra.

const BASE_SILABAS = 0xac00
const FIN_SILABAS = 0xd7a3
const TOTAL_MEDIALES = 21
const TOTAL_FINALES = 28

const INICIALES = [
  'g',
  'kk',
  'n',
  'd',
  'tt',
  'r',
  'm',
  'b',
  'pp',
  's',
  'ss',
  '',
  'j',
  'jj',
  'ch',
  'k',
  't',
  'p',
  'h',
] as const

const MEDIALES = [
  'a',
  'ae',
  'ya',
  'yae',
  'eo',
  'e',
  'yeo',
  'ye',
  'o',
  'wa',
  'wae',
  'oe',
  'yo',
  'u',
  'wo',
  'we',
  'wi',
  'yu',
  'eu',
  'ui',
  'i',
] as const

// Índices de los 27 받침 (1 a 27) en su forma representativa.
const SONIDO_FINAL: readonly string[] = [
  '',
  'k', // 1 ㄱ
  'k', // 2 ㄲ
  'k', // 3 ㄳ
  'n', // 4 ㄴ
  'n', // 5 ㄵ
  'n', // 6 ㄶ
  't', // 7 ㄷ
  'l', // 8 ㄹ
  'k', // 9 ㄺ
  'm', // 10 ㄻ
  'l', // 11 ㄼ
  'l', // 12 ㄽ
  'l', // 13 ㄾ
  'p', // 14 ㄿ
  'l', // 15 ㅀ
  'm', // 16 ㅁ
  'p', // 17 ㅂ
  'p', // 18 ㅄ
  't', // 19 ㅅ
  't', // 20 ㅆ
  'ng', // 21 ㅇ
  't', // 22 ㅈ
  't', // 23 ㅊ
  'k', // 24 ㅋ
  't', // 25 ㅌ
  'p', // 26 ㅍ
  't', // 27 ㅎ
]

const CODIGO_INICIAL_NUN = 2
const CODIGO_INICIAL_RIEUL = 5
const CODIGO_INICIAL_MIEUM = 6
const CODIGO_INICIAL_IEUNG = 11
const CODIGO_INICIAL_HIEUT = 18
const CODIGO_MEDIAL_I = 20

const FINAL_IEUNG = 21

// 받침 cuyo sonido representativo es ㄱ, ㄷ o ㅂ.
const FINAL_A_NG = new Set([1, 2, 3, 9, 24])
const FINAL_A_N = new Set([7, 19, 20, 22, 23, 25, 27])
const FINAL_A_M = new Set([17, 26, 14, 18])
// 받침 que contienen ㄹ y terminan en l.
const FINAL_LATERAL = new Set([8, 9, 10, 11, 12, 13, 14, 15])

// Enlace de 받침 compuesto ante vocal: la primera consonante queda como coda
// y la segunda pasa al ataque de la sílaba siguiente.
const ENLACE_COMPUESTO: Record<number, { coda: string; ataque: string }> = {
  3: { coda: 'k', ataque: 's' },
  5: { coda: 'n', ataque: 'j' },
  9: { coda: 'l', ataque: 'g' },
  10: { coda: 'l', ataque: 'm' },
  11: { coda: 'l', ataque: 'b' },
  12: { coda: 'l', ataque: 's' },
  13: { coda: 'l', ataque: 't' },
  14: { coda: 'l', ataque: 'p' },
  18: { coda: 'p', ataque: 's' },
}

// Enlace de 받침 simple ante vocal: el 받침 se convierte en el ataque.
const ENLACE_SIMPLE: Record<number, string> = {
  1: 'g',
  2: 'kk',
  4: 'n',
  7: 'd',
  8: 'r',
  16: 'm',
  17: 'b',
  19: 's',
  20: 'ss',
  22: 'j',
  23: 'ch',
  24: 'k',
  25: 't',
  26: 'p',
}

interface Silaba {
  inicial: number
  medial: number
  final: number
}

interface Pareja {
  coda: string
  ataque: string | null
}

function esSilabaHangul(codigo: number): boolean {
  return codigo >= BASE_SILABAS && codigo <= FIN_SILABAS
}

function descomponer(codigo: number): Silaba {
  const indice = codigo - BASE_SILABAS
  const inicial = Math.floor(indice / (TOTAL_MEDIALES * TOTAL_FINALES))
  const resto = indice % (TOTAL_MEDIALES * TOTAL_FINALES)
  const medial = Math.floor(resto / TOTAL_FINALES)
  const final = resto % TOTAL_FINALES
  return { inicial, medial, final }
}

// Decide la salida de la coda de una sílaba y el ataque de la siguiente. Solo
// se llama cuando la sílaba actual tiene 받침 y existe una sílaba siguiente en
// la misma palabra. Los casos de ㅎ con sustantivos (묵호) no se distinguen sin
// diccionario: se aplica la pronunciación estándar.
function reglaEntre(coda: number, siguiente: Silaba): Pareja {
  const ataqueSiguiente = siguiente.inicial
  const medialSiguiente = siguiente.medial
  const neutral = SONIDO_FINAL[coda] ?? ''

  if (ataqueSiguiente === CODIGO_INICIAL_IEUNG) {
    if (medialSiguiente === CODIGO_MEDIAL_I) {
      if (coda === 7) return { coda: '', ataque: 'j' }
      if (coda === 25 || coda === 13) return { coda: '', ataque: 'ch' }
    }

    if (coda === 27) return { coda: '', ataque: null }
    if (coda === 6) return { coda: '', ataque: 'n' }
    if (coda === 15) return { coda: '', ataque: 'r' }
    if (coda === FINAL_IEUNG) return { coda: 'ng', ataque: null }

    const compuesto = ENLACE_COMPUESTO[coda]
    if (compuesto) {
      return { coda: compuesto.coda, ataque: compuesto.ataque }
    }

    const simple = ENLACE_SIMPLE[coda]
    if (simple) {
      return { coda: '', ataque: simple }
    }

    return { coda: neutral, ataque: null }
  }

  if (ataqueSiguiente === CODIGO_INICIAL_HIEUT) {
    // Palatalización de ㄷ y ㅌ ante 히: 굳히다 → guchida.
    if (medialSiguiente === CODIGO_MEDIAL_I && (coda === 7 || coda === 25 || coda === 13)) {
      return { coda: '', ataque: 'ch' }
    }

    if (FINAL_A_NG.has(coda)) return { coda: '', ataque: 'k' }
    if (FINAL_A_N.has(coda)) return { coda: '', ataque: 't' }
    if (FINAL_A_M.has(coda)) return { coda: '', ataque: 'p' }
    if (coda === 22 || coda === 23) return { coda: '', ataque: 'ch' }
    return { coda: neutral, ataque: null }
  }

  if (coda === 27 || coda === 6 || coda === 15) {
    const base = coda === 6 ? 'n' : coda === 15 ? 'l' : ''

    if (ataqueSiguiente === 0) return { coda: base, ataque: 'k' }
    if (ataqueSiguiente === 3) return { coda: base, ataque: 't' }
    if (ataqueSiguiente === 12) return { coda: base, ataque: 'ch' }
    if (ataqueSiguiente === 9) return { coda: base, ataque: 'ss' }
    if (ataqueSiguiente === CODIGO_INICIAL_NUN) {
      return { coda: coda === 27 ? 'n' : base, ataque: null }
    }
    if (ataqueSiguiente === CODIGO_INICIAL_MIEUM) {
      return { coda: coda === 27 ? 'm' : base, ataque: null }
    }
    return { coda: base === '' ? neutral : base, ataque: null }
  }

  if (ataqueSiguiente === CODIGO_INICIAL_NUN || ataqueSiguiente === CODIGO_INICIAL_MIEUM) {
    if (FINAL_A_NG.has(coda)) return { coda: 'ng', ataque: null }
    if (FINAL_A_N.has(coda)) return { coda: 'n', ataque: null }
    if (FINAL_A_M.has(coda)) return { coda: 'm', ataque: null }
    if (coda === 6 || coda === 5) return { coda: 'n', ataque: null }
    if (ataqueSiguiente === CODIGO_INICIAL_NUN && FINAL_LATERAL.has(coda)) {
      return { coda: 'l', ataque: 'l' }
    }
    return { coda: neutral, ataque: null }
  }

  if (ataqueSiguiente === CODIGO_INICIAL_RIEUL) {
    if (coda === 4 || FINAL_LATERAL.has(coda)) return { coda: 'l', ataque: 'l' }
    if (coda === FINAL_IEUNG) return { coda: 'ng', ataque: 'n' }
    if (FINAL_A_NG.has(coda)) return { coda: 'ng', ataque: 'n' }
    if (FINAL_A_M.has(coda)) return { coda: 'm', ataque: 'n' }
    if (FINAL_A_N.has(coda) || coda === 5 || coda === 6) return { coda: 'n', ataque: 'n' }
    return { coda: neutral, ataque: 'n' }
  }

  return { coda: neutral, ataque: null }
}

function romanizarPalabra(silabas: Silaba[]): string {
  const codas: string[] = silabas.map((silaba) => SONIDO_FINAL[silaba.final] ?? '')
  const ataques: string[] = silabas.map((silaba) => INICIALES[silaba.inicial] ?? '')

  for (let posicion = 0; posicion < silabas.length - 1; posicion += 1) {
    const actual = silabas[posicion]
    const siguiente = silabas[posicion + 1]

    if (!actual || !siguiente || actual.final === 0) {
      continue
    }

    const pareja = reglaEntre(actual.final, siguiente)
    codas[posicion] = pareja.coda

    if (pareja.ataque !== null) {
      ataques[posicion + 1] = pareja.ataque
    }
  }

  let resultado = ''

  for (let posicion = 0; posicion < silabas.length; posicion += 1) {
    const silaba = silabas[posicion]

    if (!silaba) {
      continue
    }

    const medial = MEDIALES[silaba.medial] ?? ''
    resultado += `${ataques[posicion] ?? ''}${medial}${codas[posicion] ?? ''}`
  }

  return resultado
}

export function tieneHangul(texto: string): boolean {
  for (const caracter of texto) {
    const codigo = caracter.codePointAt(0)

    if (codigo !== undefined && esSilabaHangul(codigo)) {
      return true
    }
  }

  return false
}

export function romanizar(texto: string): string {
  if (!texto) {
    return ''
  }

  const caracteres = Array.from(texto)
  const salida: string[] = []
  let posicion = 0

  while (posicion < caracteres.length) {
    const caracter = caracteres[posicion]
    const codigo = caracter?.codePointAt(0) ?? 0

    if (esSilabaHangul(codigo)) {
      const palabra: Silaba[] = []

      while (posicion < caracteres.length) {
        const siguiente = caracteres[posicion]
        const codigoSiguiente = siguiente?.codePointAt(0) ?? 0

        if (!esSilabaHangul(codigoSiguiente)) {
          break
        }

        palabra.push(descomponer(codigoSiguiente))
        posicion += 1
      }

      salida.push(romanizarPalabra(palabra))
      continue
    }

    salida.push(caracter ?? '')
    posicion += 1
  }

  return salida.join('')
}
