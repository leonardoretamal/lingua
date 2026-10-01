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

export interface ResultadoPronunciacion {
  puntaje: number
  correcto: boolean
  explicacion: string
}

// Convierte un texto en su forma fonética comparable: quita espacios y signos,
// descompone cada sílaba Hangul en jamo y los agrupa en clases de sonido.
export function fonetizar(texto: string): string {
  const limpio = texto.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  let resultado = ''

  for (const caracter of limpio) {
    const codigo = caracter.codePointAt(0) ?? 0

    if (codigo >= 0xac00 && codigo <= 0xd7a3) {
      const indice = codigo - 0xac00
      const inicial = CONSONANTES_INICIALES[Math.floor(indice / 588)] ?? ''
      const vocal = VOCALES[Math.floor((indice % 588) / 28)] ?? ''
      const final = CONSONANTES_FINALES[indice % 28] ?? ''

      resultado += CLASES_INICIALES[inicial] ?? inicial
      resultado += CLASES_VOCALES[vocal] ?? vocal
      resultado += CLASES_FINALES[final] ?? final
    } else {
      resultado += caracter
    }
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

export function compararPronunciacion(esperado: string, obtenido: string): ResultadoPronunciacion {
  const objetivo = fonetizar(esperado)
  const dicho = fonetizar(obtenido)

  if (!objetivo || !dicho) {
    return {
      puntaje: 0,
      correcto: false,
      explicacion: 'No se escuchó ninguna frase. Intenta de nuevo.',
    }
  }

  const distancia = distanciaLevenshtein(objetivo, dicho)
  const similitud = 1 - distancia / Math.max(objetivo.length, dicho.length, 1)
  const seContienen = dicho.includes(objetivo) || objetivo.includes(dicho)
  const ajuste = seContienen && Math.min(objetivo.length, dicho.length) >= 2 ? AJUSTE_CONTENCION : 0
  const puntaje = Math.max(0, Math.min(100, Math.round((similitud + ajuste) * 100)))
  const correcto = puntaje >= UMBRAL_APROBACION

  return {
    puntaje,
    correcto,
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
