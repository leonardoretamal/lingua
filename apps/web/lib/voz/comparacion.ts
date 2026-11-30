// Comparación tolerante de pronunciación para los ejercicios de voz.
//
// El reconocimiento de voz devuelve una transcripción que puede diferir de la
// palabra objetivo en detalles que no cambian el significado (consonantes
// aspiradas o tensas, vocales que se fusionaron en el coreano moderno, la
// neutralización del batchim). Comparar los caracteres de forma literal, como
// se hacía antes, marcaba como incorrecta una pronunciación válida.
//
// Este módulo descompone el Hangul en jamo, agrupa los sonidos que se confunden
// con frecuencia y mide la distancia sobre esa forma normalizada. No cambia el
// proveedor de reconocimiento: solo interpreta mejor lo que devuelve.

const CONSONANTES_INICIALES = [
  'ㄱ',
  'ㄲ',
  'ㄴ',
  'ㄷ',
  'ㄸ',
  'ㄹ',
  'ㅁ',
  'ㅂ',
  'ㅃ',
  'ㅅ',
  'ㅆ',
  'ㅇ',
  'ㅈ',
  'ㅉ',
  'ㅊ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
  'ㅎ',
] as const

const VOCALES = [
  'ㅏ',
  'ㅐ',
  'ㅑ',
  'ㅒ',
  'ㅓ',
  'ㅔ',
  'ㅕ',
  'ㅖ',
  'ㅗ',
  'ㅘ',
  'ㅙ',
  'ㅚ',
  'ㅛ',
  'ㅜ',
  'ㅝ',
  'ㅞ',
  'ㅟ',
  'ㅠ',
  'ㅡ',
  'ㅢ',
  'ㅣ',
] as const

const CONSONANTES_FINALES = [
  '',
  'ㄱ',
  'ㄲ',
  'ㄳ',
  'ㄴ',
  'ㄵ',
  'ㄶ',
  'ㄷ',
  'ㄹ',
  'ㄺ',
  'ㄻ',
  'ㄼ',
  'ㄽ',
  'ㄾ',
  'ㄿ',
  'ㅀ',
  'ㅁ',
  'ㅂ',
  'ㅄ',
  'ㅅ',
  'ㅆ',
  'ㅇ',
  'ㅈ',
  'ㅊ',
  'ㅋ',
  'ㅌ',
  'ㅍ',
  'ㅎ',
] as const

// Clases de sonido: cada grupo reúne sonidos que el oído y el reconocimiento
// confunden. La clave es el jamo y el valor su forma canónica.
const CLASES_INICIALES: Record<string, string> = {
  ㄱ: 'K',
  ㄲ: 'K',
  ㅋ: 'K',
  ㄷ: 'T',
  ㄸ: 'T',
  ㅌ: 'T',
  ㅂ: 'P',
  ㅃ: 'P',
  ㅍ: 'P',
  ㅈ: 'C',
  ㅉ: 'C',
  ㅊ: 'C',
  ㅅ: 'S',
  ㅆ: 'S',
  ㄴ: 'N',
  ㄹ: 'R',
  ㅁ: 'M',
  ㅎ: 'H',
  ㅇ: '',
}

const CLASES_VOCALES: Record<string, string> = {
  ㅏ: 'a',
  ㅐ: 'e',
  ㅑ: 'ya',
  ㅒ: 'e',
  ㅓ: 'eo',
  ㅔ: 'e',
  ㅕ: 'yeo',
  ㅖ: 'e',
  ㅗ: 'o',
  ㅘ: 'wa',
  ㅙ: 'oe',
  ㅚ: 'oe',
  ㅛ: 'yo',
  ㅜ: 'u',
  ㅝ: 'wo',
  ㅞ: 'oe',
  ㅟ: 'wi',
  ㅠ: 'yu',
  ㅡ: 'eu',
  ㅢ: 'ui',
  ㅣ: 'i',
}

// Neutralización del batchim: en la coda solo se pronuncian siete sonidos.
const CLASES_FINALES: Record<string, string> = {
  '': '',
  ㄱ: 'K',
  ㄲ: 'K',
  ㄳ: 'K',
  ㄴ: 'N',
  ㄵ: 'N',
  ㄶ: 'N',
  ㄷ: 'T',
  ㄹ: 'L',
  ㄺ: 'K',
  ㄻ: 'M',
  ㄼ: 'P',
  ㄽ: 'L',
  ㄾ: 'L',
  ㄿ: 'P',
  ㅀ: 'L',
  ㅁ: 'M',
  ㅂ: 'P',
  ㅄ: 'P',
  ㅅ: 'T',
  ㅆ: 'T',
  ㅇ: 'NG',
  ㅈ: 'T',
  ㅊ: 'T',
  ㅋ: 'K',
  ㅌ: 'T',
  ㅍ: 'P',
  ㅎ: 'T',
}

const UMBRAL_APROBACION = 70
const AJUSTE_CONTENCION = 0.08

// Referencias de una lectura pausada en coreano: una sílaba tarda 220 ms y cada
// pausa (espacio o signo) agrega 120 ms. Se ajustan aquí sin tocar la fórmula.
export const SEGUNDOS_POR_SILABA = 0.22
export const SEGUNDOS_POR_PAUSA = 0.12

// Una desviación de ritmo dentro de esta fracción no resta puntos; por encima,
// cada unidad de exceso quita puntos de la escala de 100.
const TOLERANCIA_RITMO = 0.2
const PENALIZACION_RITMO = 150

// Una grabación más corta que esto no alcanza para juzgar el ritmo.
const DURACION_MINIMA_MS = 150

// El fonético manda sobre el ritmo: una lectura clara y apurada no se hunde.
export const PESO_FONETICO = 0.75
export const PESO_RITMO = 0.25

export interface ResultadoPronunciacion {
  puntaje: number
  correcto: boolean
  explicacion: string
  puntajeFonetico: number
  puntajeRitmo: number | null
}

// Desglose por sonido para la interfaz: alinea las sílabas del objetivo con las
// que devolvió el reconocimiento y explica, sonido por sonido, qué se acertó y
// qué se confundió. Reutiliza las mismas clases de sonido del puntaje, así que
// no introduce un criterio distinto: solo hace visible el que ya se aplica.
export type EstadoSonido = 'correcto' | 'confundido' | 'omitido' | 'agregado'

export interface DetalleSonido {
  objetivo: string
  obtenido: string | null
  estado: EstadoSonido
  detalle: string
}

export interface AnalisisPronunciacion extends ResultadoPronunciacion {
  sonidos: DetalleSonido[]
}

interface UnidadSonido {
  caracter: string
  clases: string[]
  jamo: string[] | null
}

interface ParAlineado {
  objetivo: UnidadSonido | null
  obtenido: UnidadSonido | null
}

// Descompone un carácter en su forma fonética: para una sílaba Hangul devuelve
// las clases de la consonante inicial, la vocal y la coda; para cualquier otro
// carácter devuelve el propio carácter. `jamo` expone los jamo originales para
// poder explicar después dónde estuvo la confusión.
function descomponerCaracter(caracter: string): { clases: string[]; jamo: string[] | null } {
  const codigo = caracter.codePointAt(0) ?? 0

  if (codigo >= 0xac00 && codigo <= 0xd7a3) {
    const indice = codigo - 0xac00
    const inicial = CONSONANTES_INICIALES[Math.floor(indice / 588)] ?? ''
    const vocal = VOCALES[Math.floor((indice % 588) / 28)] ?? ''
    const final = CONSONANTES_FINALES[indice % 28] ?? ''

    return {
      clases: [
        CLASES_INICIALES[inicial] ?? inicial,
        CLASES_VOCALES[vocal] ?? vocal,
        CLASES_FINALES[final] ?? final,
      ],
      jamo: [inicial, vocal, final],
    }
  }

  return { clases: [caracter], jamo: null }
}

// Convierte un texto en su forma fonética comparable: quita espacios y signos,
// descompone cada sílaba Hangul en jamo y los agrupa en clases de sonido.
export function fonetizar(texto: string): string {
  const limpio = texto.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  let resultado = ''

  for (const caracter of limpio) {
    resultado += descomponerCaracter(caracter).clases.join('')
  }

  return resultado
}

function distanciaLevenshtein(original: string, propuesta: string): number {
  const filas = original.length + 1
  const columnas = propuesta.length + 1
  let anterior = Array.from({ length: columnas }, (_, indice) => indice)

  for (let fila = 1; fila < filas; fila += 1) {
    const actual = new Array<number>(columnas)
    actual[0] = fila

    for (let columna = 1; columna < columnas; columna += 1) {
      const costo = original[fila - 1] === propuesta[columna - 1] ? 0 : 1
      const superior = (anterior[columna] ?? 0) + 1
      const izquierdo = (actual[columna - 1] ?? 0) + 1
      const diagonal = (anterior[columna - 1] ?? 0) + costo
      actual[columna] = Math.min(superior, izquierdo, diagonal)
    }

    anterior = actual
  }

  return anterior[columnas - 1] ?? original.length
}

// Estima cuánto debería durar la frase: una sílaba Hangul por bloque y una
// pausa por cada grupo de espacios o signos de puntuación.
export function estimarDuracionEsperadaMs(texto: string): number {
  const silabas = (texto.match(/[\uac00-\ud7a3]/gu) ?? []).length
  const pausas = (texto.match(/[\s\p{P}]+/gu) ?? []).length

  return Math.round(silabas * SEGUNDOS_POR_SILABA * 1000 + pausas * SEGUNDOS_POR_PAUSA * 1000)
}

// Puntúa el ritmo de 0 a 100 según qué tan lejos quedó la grabación de la
// duración esperada. Devuelve null cuando no hay una duración medible.
export function puntuarRitmo(texto: string, duracionMs: number): number | null {
  if (!Number.isFinite(duracionMs) || duracionMs < DURACION_MINIMA_MS) {
    return null
  }

  const esperada = estimarDuracionEsperadaMs(texto)

  if (esperada <= 0) {
    return null
  }

  const desviacion = Math.abs(duracionMs - esperada) / esperada
  const exceso = Math.max(0, desviacion - TOLERANCIA_RITMO)

  return Math.max(0, Math.min(100, Math.round(100 - exceso * PENALIZACION_RITMO)))
}

export function compararPronunciacion(
  esperado: string,
  obtenido: string,
  duracionMs?: number | null,
): ResultadoPronunciacion {
  const objetivo = fonetizar(esperado)
  const dicho = fonetizar(obtenido)

  if (!objetivo || !dicho) {
    return {
      puntaje: 0,
      correcto: false,
      explicacion: 'No se escuchó ninguna frase. Intenta de nuevo.',
      puntajeFonetico: 0,
      puntajeRitmo: null,
    }
  }

  const distancia = distanciaLevenshtein(objetivo, dicho)
  const similitud = 1 - distancia / Math.max(objetivo.length, dicho.length, 1)
  const seContienen = dicho.includes(objetivo) || objetivo.includes(dicho)
  const ajuste = seContienen && Math.min(objetivo.length, dicho.length) >= 2 ? AJUSTE_CONTENCION : 0
  const puntajeFonetico = Math.max(0, Math.min(100, Math.round((similitud + ajuste) * 100)))
  const puntajeRitmo = typeof duracionMs === 'number' ? puntuarRitmo(esperado, duracionMs) : null
  const puntaje =
    puntajeRitmo === null
      ? puntajeFonetico
      : Math.max(
          0,
          Math.min(100, Math.round(puntajeFonetico * PESO_FONETICO + puntajeRitmo * PESO_RITMO)),
        )
  const correcto = puntaje >= UMBRAL_APROBACION

  return {
    puntaje,
    correcto,
    puntajeFonetico,
    puntajeRitmo,
    explicacion: correcto
      ? '¡Buena pronunciación!'
      : 'Se entendió, pero puedes acercarte más a la frase objetivo.',
  }
}

// Cuando la persona graba varias veces, se compara cada transcripción y se
// conserva la que más se acerca al objetivo. Así una buena pronunciación no se
// pierde porque una toma salió confusa.
export function elegirMejorTranscripcion(esperado: string, transcripciones: string[]): string {
  const validas = transcripciones.filter((texto) => texto.trim().length > 0)

  if (validas.length === 0) {
    return ''
  }

  let mejor = validas[0] ?? ''
  let mejorPuntaje = -1

  for (const texto of validas) {
    const { puntaje } = compararPronunciacion(esperado, texto)

    if (puntaje >= mejorPuntaje) {
      mejorPuntaje = puntaje
      mejor = texto
    }
  }

  return mejor
}

// Divide el texto en unidades comparables: una por sílaba Hangul (o carácter)
// una vez quitados espacios y signos, igual que hace el puntaje.
function descomponerEnUnidades(texto: string): UnidadSonido[] {
  const limpio = texto.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  const unidades: UnidadSonido[] = []

  for (const caracter of limpio) {
    const { clases, jamo } = descomponerCaracter(caracter)
    unidades.push({ caracter, clases, jamo })
  }

  return unidades
}

// Alinea las unidades del objetivo con las escuchadas por distancia de
// Levenshtein, donde sustituir dos sílabas de la misma clase de sonido no
// cuesta nada. El resultado conserva el orden de la frase objetivo.
function alinearUnidades(objetivo: UnidadSonido[], dicho: UnidadSonido[]): ParAlineado[] {
  const filas = objetivo.length
  const columnas = dicho.length
  const costo: number[][] = Array.from({ length: filas + 1 }, (_, fila) =>
    Array.from({ length: columnas + 1 }, (_, columna) =>
      fila === 0 ? columna : columna === 0 ? fila : 0,
    ),
  )

  for (let fila = 1; fila <= filas; fila += 1) {
    const actual = costo[fila] ?? []
    const anterior = costo[fila - 1] ?? []

    for (let columna = 1; columna <= columnas; columna += 1) {
      const mismoSonido =
        (objetivo[fila - 1]?.clases.join('') ?? '') === (dicho[columna - 1]?.clases.join('') ?? '')
      const superior = (anterior[columna] ?? 0) + 1
      const izquierdo = (actual[columna - 1] ?? 0) + 1
      const diagonal = (anterior[columna - 1] ?? 0) + (mismoSonido ? 0 : 1)

      actual[columna] = Math.min(superior, izquierdo, diagonal)
    }
  }

  const pares: ParAlineado[] = []
  let fila = filas
  let columna = columnas

  while (fila > 0 || columna > 0) {
    if (fila > 0 && columna > 0) {
      const mismoSonido =
        (objetivo[fila - 1]?.clases.join('') ?? '') === (dicho[columna - 1]?.clases.join('') ?? '')
      const porDiagonal = (costo[fila - 1]?.[columna - 1] ?? 0) + (mismoSonido ? 0 : 1)

      if ((costo[fila]?.[columna] ?? 0) === porDiagonal) {
        pares.unshift({
          objetivo: objetivo[fila - 1] ?? null,
          obtenido: dicho[columna - 1] ?? null,
        })
        fila -= 1
        columna -= 1
        continue
      }
    }

    if (fila > 0 && (costo[fila]?.[columna] ?? 0) === (costo[fila - 1]?.[columna] ?? 0) + 1) {
      pares.unshift({ objetivo: objetivo[fila - 1] ?? null, obtenido: null })
      fila -= 1
      continue
    }

    pares.unshift({ objetivo: null, obtenido: dicho[columna - 1] ?? null })
    columna -= 1
  }

  return pares
}

// Explica qué jamo difieren dentro de un par de sílabas confundidas. Solo
// señala las posiciones cuya clase de sonido cambia, que es justo lo que el
// puntaje ya penaliza.
function describirPosicion(
  esperado: UnidadSonido,
  dicho: UnidadSonido,
  posicion: number,
): string | null {
  if ((esperado.clases[posicion] ?? '') === (dicho.clases[posicion] ?? '')) {
    return null
  }

  const jamoEsperado = esperado.jamo?.[posicion] ?? ''
  const jamoDicho = dicho.jamo?.[posicion] ?? ''

  if (posicion === 1) {
    return `Se confundió la vocal ${jamoEsperado} con ${jamoDicho}`
  }

  const consonante = posicion === 0
  const nombre = consonante ? 'la consonante' : 'la coda'
  const lugar = consonante ? ' al inicio' : ''

  if (!esperado.clases[posicion]) {
    return `Se agregó ${nombre} ${jamoDicho}${lugar}`
  }

  if (!dicho.clases[posicion]) {
    return `Faltó ${nombre} ${jamoEsperado}${lugar}`
  }

  return `Se confundió ${nombre} ${jamoEsperado} con ${jamoDicho}`
}

function describirConfusion(objetivo: UnidadSonido, obtenido: UnidadSonido): string {
  if (objetivo.jamo && obtenido.jamo) {
    const diferencias = [0, 1, 2]
      .map((posicion) => describirPosicion(objetivo, obtenido, posicion))
      .filter((texto): texto is string => texto !== null)

    if (diferencias.length > 0) {
      return diferencias.join(' ')
    }
  }

  return `Se escuchó ${obtenido.caracter} en lugar de ${objetivo.caracter}`
}

function describirPar(par: ParAlineado): DetalleSonido {
  const { objetivo, obtenido } = par

  if (objetivo && obtenido) {
    const mismoSonido = objetivo.clases.join('') === obtenido.clases.join('')

    return {
      objetivo: objetivo.caracter,
      obtenido: obtenido.caracter,
      estado: mismoSonido ? 'correcto' : 'confundido',
      detalle: mismoSonido ? '' : describirConfusion(objetivo, obtenido),
    }
  }

  if (objetivo) {
    return {
      objetivo: objetivo.caracter,
      obtenido: null,
      estado: 'omitido',
      detalle: 'No se escuchó este sonido',
    }
  }

  return {
    objetivo: '',
    obtenido: obtenido?.caracter ?? null,
    estado: 'agregado',
    detalle: 'Se escuchó un sonido de más',
  }
}

// Devuelve el mismo veredicto que `compararPronunciacion` más el desglose por
// sonido. La puntuación y los umbrales no cambian: se recalculan con la función
// existente para que la interfaz nunca muestre un detalle que la contradiga.
export function analizarPronunciacion(esperado: string, obtenido: string): AnalisisPronunciacion {
  const base = compararPronunciacion(esperado, obtenido)
  const unidadesObjetivo = descomponerEnUnidades(esperado)
  const unidadesObtenido = descomponerEnUnidades(obtenido)

  if (unidadesObjetivo.length === 0 || unidadesObtenido.length === 0) {
    return { ...base, sonidos: [] }
  }

  return {
    ...base,
    sonidos: alinearUnidades(unidadesObjetivo, unidadesObtenido).map(describirPar),
  }
}
