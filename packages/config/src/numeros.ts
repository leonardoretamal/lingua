export const SISTEMAS_NUMEROS = ['nativo', 'sino'] as const

export type SistemaNumeros = (typeof SISTEMAS_NUMEROS)[number]

export interface NumeroCoreano {
  valor: number
  hangul: string
  romanizacion: string
  traduccion: string
  audio: string
}

export interface NumeroNativo extends NumeroCoreano {
  formaConContador: string
  romanizacionConContador: string
}

export type NumeroSino = NumeroCoreano
export type PotenciaSino = NumeroCoreano

export interface Contador {
  hangul: string
  romanizacion: string
  traduccion: string
  ejemplo: {
    hangul: string
    romanizacion: string
    traduccion: string
  }
  audio: string
}

export interface Hora {
  hora: number
  hangul: string
  romanizacion: string
  traduccion: string
  audio: string
}

export interface Minuto {
  minuto: number
  hangul: string
  romanizacion: string
  traduccion: string
  audio: string
}

export interface EjemploUso {
  hangul: string
  romanizacion: string
  traduccion: string
  audio: string
}

export interface HoraCompleta extends EjemploUso {
  hora: number
  minuto: number
}

export interface PrecioEjemplo extends EjemploUso {
  valor: number
}

interface EntradaNativa {
  valor: number
  hangul: string
  romanizacion: string
  contador: string
  romanizacionContador: string
}

const UNIDADES_NATIVAS: readonly EntradaNativa[] = [
  { valor: 1, hangul: '하나', romanizacion: 'hana', contador: '한', romanizacionContador: 'han' },
  { valor: 2, hangul: '둘', romanizacion: 'dul', contador: '두', romanizacionContador: 'du' },
  { valor: 3, hangul: '셋', romanizacion: 'set', contador: '세', romanizacionContador: 'se' },
  { valor: 4, hangul: '넷', romanizacion: 'net', contador: '네', romanizacionContador: 'ne' },
  {
    valor: 5,
    hangul: '다섯',
    romanizacion: 'daseot',
    contador: '다섯',
    romanizacionContador: 'daseot',
  },
  {
    valor: 6,
    hangul: '여섯',
    romanizacion: 'yeoseot',
    contador: '여섯',
    romanizacionContador: 'yeoseot',
  },
  {
    valor: 7,
    hangul: '일곱',
    romanizacion: 'ilgop',
    contador: '일곱',
    romanizacionContador: 'ilgop',
  },
  {
    valor: 8,
    hangul: '여덟',
    romanizacion: 'yeodeol',
    contador: '여덟',
    romanizacionContador: 'yeodeol',
  },
  {
    valor: 9,
    hangul: '아홉',
    romanizacion: 'ahop',
    contador: '아홉',
    romanizacionContador: 'ahop',
  },
]

const DECENAS_NATIVAS: readonly EntradaNativa[] = [
  { valor: 10, hangul: '열', romanizacion: 'yeol', contador: '열', romanizacionContador: 'yeol' },
  {
    valor: 20,
    hangul: '스물',
    romanizacion: 'seumul',
    contador: '스무',
    romanizacionContador: 'seumu',
  },
  {
    valor: 30,
    hangul: '서른',
    romanizacion: 'seoreun',
    contador: '서른',
    romanizacionContador: 'seoreun',
  },
  {
    valor: 40,
    hangul: '마흔',
    romanizacion: 'maheun',
    contador: '마흔',
    romanizacionContador: 'maheun',
  },
  { valor: 50, hangul: '쉰', romanizacion: 'swin', contador: '쉰', romanizacionContador: 'swin' },
  {
    valor: 60,
    hangul: '예순',
    romanizacion: 'yesun',
    contador: '예순',
    romanizacionContador: 'yesun',
  },
  {
    valor: 70,
    hangul: '일흔',
    romanizacion: 'ilheun',
    contador: '일흔',
    romanizacionContador: 'ilheun',
  },
  {
    valor: 80,
    hangul: '여든',
    romanizacion: 'yeodeun',
    contador: '여든',
    romanizacionContador: 'yeodeun',
  },
  {
    valor: 90,
    hangul: '아흔',
    romanizacion: 'aheun',
    contador: '아흔',
    romanizacionContador: 'aheun',
  },
]

const UNIDADES_SINO: readonly EntradaNativa[] = [
  { valor: 1, hangul: '일', romanizacion: 'il', contador: '일', romanizacionContador: 'il' },
  { valor: 2, hangul: '이', romanizacion: 'i', contador: '이', romanizacionContador: 'i' },
  { valor: 3, hangul: '삼', romanizacion: 'sam', contador: '삼', romanizacionContador: 'sam' },
  { valor: 4, hangul: '사', romanizacion: 'sa', contador: '사', romanizacionContador: 'sa' },
  { valor: 5, hangul: '오', romanizacion: 'o', contador: '오', romanizacionContador: 'o' },
  { valor: 6, hangul: '육', romanizacion: 'yuk', contador: '육', romanizacionContador: 'yuk' },
  { valor: 7, hangul: '칠', romanizacion: 'chil', contador: '칠', romanizacionContador: 'chil' },
  { valor: 8, hangul: '팔', romanizacion: 'pal', contador: '팔', romanizacionContador: 'pal' },
  { valor: 9, hangul: '구', romanizacion: 'gu', contador: '구', romanizacionContador: 'gu' },
]

const DECENAS_SINO: readonly EntradaNativa[] = [
  { valor: 10, hangul: '십', romanizacion: 'sip', contador: '십', romanizacionContador: 'sip' },
  {
    valor: 20,
    hangul: '이십',
    romanizacion: 'isip',
    contador: '이십',
    romanizacionContador: 'isip',
  },
  {
    valor: 30,
    hangul: '삼십',
    romanizacion: 'samsip',
    contador: '삼십',
    romanizacionContador: 'samsip',
  },
  {
    valor: 40,
    hangul: '사십',
    romanizacion: 'sasip',
    contador: '사십',
    romanizacionContador: 'sasip',
  },
  {
    valor: 50,
    hangul: '오십',
    romanizacion: 'osip',
    contador: '오십',
    romanizacionContador: 'osip',
  },
  {
    valor: 60,
    hangul: '육십',
    romanizacion: 'yuksip',
    contador: '육십',
    romanizacionContador: 'yuksip',
  },
  {
    valor: 70,
    hangul: '칠십',
    romanizacion: 'chilsip',
    contador: '칠십',
    romanizacionContador: 'chilsip',
  },
  {
    valor: 80,
    hangul: '팔십',
    romanizacion: 'palsip',
    contador: '팔십',
    romanizacionContador: 'palsip',
  },
  {
    valor: 90,
    hangul: '구십',
    romanizacion: 'gusip',
    contador: '구십',
    romanizacionContador: 'gusip',
  },
]

const UNIDADES_ESPANOL: Record<number, string> = {
  0: 'cero',
  1: 'uno',
  2: 'dos',
  3: 'tres',
  4: 'cuatro',
  5: 'cinco',
  6: 'seis',
  7: 'siete',
  8: 'ocho',
  9: 'nueve',
}

const DECENAS_ESPANOL: Record<number, string> = {
  10: 'diez',
  20: 'veinte',
  30: 'treinta',
  40: 'cuarenta',
  50: 'cincuenta',
  60: 'sesenta',
  70: 'setenta',
  80: 'ochenta',
  90: 'noventa',
}

const ESPECIALES_ESPANOL: Record<number, string> = {
  11: 'once',
  12: 'doce',
  13: 'trece',
  14: 'catorce',
  15: 'quince',
  16: 'dieciséis',
  17: 'diecisiete',
  18: 'dieciocho',
  19: 'diecinueve',
  21: 'veintiuno',
  22: 'veintidós',
  23: 'veintitrés',
  24: 'veinticuatro',
  25: 'veinticinco',
  26: 'veintiséis',
  27: 'veintisiete',
  28: 'veintiocho',
  29: 'veintinueve',
}

function traduccionCardinal(valor: number): string {
  if (!Number.isInteger(valor) || valor < 0 || valor > 99) {
    throw new RangeError(`El número ${valor} queda fuera del rango de 1 a 99.`)
  }

  const especial = ESPECIALES_ESPANOL[valor]
  if (especial) {
    return especial
  }

  const decena = Math.floor(valor / 10) * 10
  const unidad = valor % 10

  if (decena === 0) {
    return UNIDADES_ESPANOL[unidad] ?? ''
  }

  if (unidad === 0) {
    return DECENAS_ESPANOL[decena] ?? ''
  }

  return `${DECENAS_ESPANOL[decena]} y ${UNIDADES_ESPANOL[unidad]}`
}

function buscarPorValor(entradas: readonly EntradaNativa[], valor: number): EntradaNativa {
  const entrada = entradas.find((candidata) => candidata.valor === valor)
  if (!entrada) {
    throw new RangeError(`Falta la entrada de valor ${valor}.`)
  }
  return entrada
}

function construirNumeroNativo(valor: number): NumeroNativo {
  if (!Number.isInteger(valor) || valor < 1 || valor > 99) {
    throw new RangeError(`El número nativo ${valor} queda fuera del rango de 1 a 99.`)
  }

  const decenaValor = Math.floor(valor / 10) * 10
  const unidadValor = valor % 10
  const audio = (hangul: string) => hangul

  if (decenaValor === 0) {
    const unidad = buscarPorValor(UNIDADES_NATIVAS, valor)
    return {
      valor,
      hangul: unidad.hangul,
      romanizacion: unidad.romanizacion,
      traduccion: traduccionCardinal(valor),
      audio: audio(unidad.hangul),
      formaConContador: unidad.contador,
      romanizacionConContador: unidad.romanizacionContador,
    }
  }

  const decena = buscarPorValor(DECENAS_NATIVAS, decenaValor)

  if (unidadValor === 0) {
    return {
      valor,
      hangul: decena.hangul,
      romanizacion: decena.romanizacion,
      traduccion: traduccionCardinal(valor),
      audio: audio(decena.hangul),
      formaConContador: decena.contador,
      romanizacionConContador: decena.romanizacionContador,
    }
  }

  const unidad = buscarPorValor(UNIDADES_NATIVAS, unidadValor)
  const hangul = `${decena.hangul}${unidad.hangul}`

  return {
    valor,
    hangul,
    romanizacion: `${decena.romanizacion}${unidad.romanizacion}`,
    traduccion: traduccionCardinal(valor),
    audio: audio(hangul),
    formaConContador: `${decena.hangul}${unidad.contador}`,
    romanizacionConContador: `${decena.romanizacion}${unidad.romanizacionContador}`,
  }
}

// Ante una terminación que empieza por sonido vocálico, la consonante final del
// número pasa a la sílaba siguiente: 십오 se lee [시보] y se romaniza sibo.
const ENLACES_CONSONANTE: Record<string, string> = { l: 'r', p: 'b', k: 'g' }
const INICIOS_VOCALICOS = ['a', 'e', 'i', 'o', 'u', 'w']

function construirNumeroSino(valor: number): NumeroSino {
  if (!Number.isInteger(valor) || valor < 1 || valor > 99) {
    throw new RangeError(`El número sino-coreano ${valor} queda fuera del rango de 1 a 99.`)
  }

  const decenaValor = Math.floor(valor / 10) * 10
  const unidadValor = valor % 10

  if (decenaValor === 0) {
    const unidad = buscarPorValor(UNIDADES_SINO, valor)
    return {
      valor,
      hangul: unidad.hangul,
      romanizacion: unidad.romanizacion,
      traduccion: traduccionCardinal(valor),
      audio: unidad.hangul,
    }
  }

  const decena = buscarPorValor(DECENAS_SINO, decenaValor)

  if (unidadValor === 0) {
    return {
      valor,
      hangul: decena.hangul,
      romanizacion: decena.romanizacion,
      traduccion: traduccionCardinal(valor),
      audio: decena.hangul,
    }
  }

  const unidad = buscarPorValor(UNIDADES_SINO, unidadValor)
  const hangul = `${decena.hangul}${unidad.hangul}`

  return {
    valor,
    hangul,
    romanizacion: enlazarConsonante(decena.romanizacion, unidad.romanizacion),
    traduccion: traduccionCardinal(valor),
    audio: hangul,
  }
}

export const NUMEROS_NATIVOS: NumeroNativo[] = Array.from({ length: 99 }, (_, indice) =>
  construirNumeroNativo(indice + 1),
)

export const NUMEROS_SINO: NumeroSino[] = Array.from({ length: 99 }, (_, indice) =>
  construirNumeroSino(indice + 1),
)

export const NUMEROS_POR_PAGINA = 10
export const TOTAL_NUMEROS = NUMEROS_NATIVOS.length
export const TOTAL_PAGINAS_NUMEROS = Math.ceil(TOTAL_NUMEROS / NUMEROS_POR_PAGINA)

export interface RangoPaginaNumeros {
  desde: number
  hasta: number
  etiqueta: string
}

export function rangoPaginaNumeros(pagina: number): RangoPaginaNumeros {
  if (!Number.isInteger(pagina) || pagina < 1 || pagina > TOTAL_PAGINAS_NUMEROS) {
    throw new RangeError(
      `La página ${pagina} queda fuera del rango de 1 a ${TOTAL_PAGINAS_NUMEROS}.`,
    )
  }

  const desde = (pagina - 1) * NUMEROS_POR_PAGINA + 1
  const hasta = Math.min(pagina * NUMEROS_POR_PAGINA, TOTAL_NUMEROS)

  return { desde, hasta, etiqueta: `Del ${desde} al ${hasta}` }
}

export const POTENCIAS_SINO: PotenciaSino[] = [
  { valor: 100, hangul: '백', romanizacion: 'baek', traduccion: 'cien', audio: '백' },
  { valor: 1000, hangul: '천', romanizacion: 'cheon', traduccion: 'mil', audio: '천' },
  { valor: 10000, hangul: '만', romanizacion: 'man', traduccion: 'diez mil', audio: '만' },
]

export function formaNativaConContador(valor: number): string {
  if (!Number.isInteger(valor) || valor < 1 || valor > 99) {
    throw new RangeError(`El número ${valor} no tiene forma con contador.`)
  }
  return construirNumeroNativo(valor).formaConContador
}

const DIGITOS_SINO: readonly string[] = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구']
const ROMANOS_SINO: readonly string[] = [
  '',
  'il',
  'i',
  'sam',
  'sa',
  'o',
  'yuk',
  'chil',
  'pal',
  'gu',
]
const GRUPOS_SINO = [
  { valor: 1000, hangul: '천', romanizacion: 'cheon' },
  { valor: 100, hangul: '백', romanizacion: 'baek' },
  { valor: 10, hangul: '십', romanizacion: 'sip' },
  { valor: 1, hangul: '', romanizacion: '' },
] as const

export const MAXIMO_SINO = 99_999_999

export interface SinoCompuesto {
  hangul: string
  romanizacion: string
}

interface SilabaSino {
  hangul: string
  romanizacion: string
}

export function enlazarConsonante(romanizacion: string, terminacion: string): string {
  const ultima = romanizacion.at(-1) ?? ''
  const enlace = INICIOS_VOCALICOS.includes(terminacion.at(0) ?? '')
    ? ENLACES_CONSONANTE[ultima]
    : undefined

  if (!enlace) {
    return `${romanizacion}${terminacion}`
  }

  return `${romanizacion.slice(0, -1)}${enlace}${terminacion}`
}

function silabasDelGrupoSino(valor: number): SilabaSino[] {
  const silabas: SilabaSino[] = []

  for (const grupo of GRUPOS_SINO) {
    const digito = Math.floor(valor / grupo.valor) % 10

    if (digito === 0) {
      continue
    }

    // 천, 백 y 십 omiten el 일 delante; la unidad suelta siempre lo escribe.
    if (digito !== 1 || grupo.valor === 1) {
      silabas.push({ hangul: DIGITOS_SINO[digito] ?? '', romanizacion: ROMANOS_SINO[digito] ?? '' })
    }

    if (grupo.hangul) {
      silabas.push({ hangul: grupo.hangul, romanizacion: grupo.romanizacion })
    }
  }

  return silabas
}

function unirSilabasSino(silabas: readonly SilabaSino[]): SinoCompuesto {
  let hangul = ''
  let romanizacion = ''

  for (const silaba of silabas) {
    if (hangul.length === 0) {
      hangul = silaba.hangul
      romanizacion = silaba.romanizacion
      continue
    }

    hangul += silaba.hangul
    romanizacion = enlazarConsonante(romanizacion, silaba.romanizacion)
  }

  return { hangul, romanizacion }
}

export function componerSino(valor: number): SinoCompuesto {
  if (!Number.isInteger(valor) || valor < 0 || valor > MAXIMO_SINO) {
    throw new RangeError(`El número ${valor} queda fuera del rango de 0 a ${MAXIMO_SINO}.`)
  }

  if (valor === 0) {
    return { hangul: '영', romanizacion: 'yeong' }
  }

  const manes = Math.floor(valor / 10000)
  const resto = valor % 10000
  const silabas: SilabaSino[] = []

  if (manes > 0) {
    if (manes > 1) {
      silabas.push(...silabasDelGrupoSino(manes))
    }
    silabas.push({ hangul: '만', romanizacion: 'man' })
  }

  if (resto > 0) {
    silabas.push(...silabasDelGrupoSino(resto))
  }

  return unirSilabasSino(silabas)
}

export function textoSino(valor: number): string {
  return componerSino(valor).hangul
}

export function romanizacionSino(valor: number): string {
  return componerSino(valor).romanizacion
}

function formatearMiles(valor: number): string {
  return valor.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function precioEnWon(valor: number): PrecioEjemplo {
  if (!Number.isInteger(valor) || valor < 1) {
    throw new RangeError(`El precio ${valor} debe ser un entero mayor que cero.`)
  }

  const { hangul, romanizacion } = componerSino(valor)
  const traduccion = valor === 1 ? 'un won' : `${formatearMiles(valor)} wones`

  return {
    valor,
    hangul: `${hangul} 원`,
    romanizacion: `${romanizacion} won`,
    traduccion,
    audio: `${hangul} 원`,
  }
}

export const CONTADORES: Contador[] = [
  {
    hangul: '개',
    romanizacion: 'gae',
    traduccion: 'cosas y objetos',
    ejemplo: { hangul: '한 개', romanizacion: 'han gae', traduccion: 'un objeto' },
    audio: '한 개',
  },
  {
    hangul: '명',
    romanizacion: 'myeong',
    traduccion: 'personas',
    ejemplo: { hangul: '한 명', romanizacion: 'han myeong', traduccion: 'una persona' },
    audio: '한 명',
  },
  {
    hangul: '마리',
    romanizacion: 'mari',
    traduccion: 'animales',
    ejemplo: { hangul: '한 마리', romanizacion: 'han mari', traduccion: 'un animal' },
    audio: '한 마리',
  },
  {
    hangul: '권',
    romanizacion: 'gwon',
    traduccion: 'libros',
    ejemplo: { hangul: '한 권', romanizacion: 'han gwon', traduccion: 'un libro' },
    audio: '한 권',
  },
  {
    hangul: '잔',
    romanizacion: 'jan',
    traduccion: 'vasos',
    ejemplo: { hangul: '한 잔', romanizacion: 'han jan', traduccion: 'un vaso' },
    audio: '한 잔',
  },
  {
    hangul: '병',
    romanizacion: 'byeong',
    traduccion: 'botellas',
    ejemplo: { hangul: '한 병', romanizacion: 'han byeong', traduccion: 'una botella' },
    audio: '한 병',
  },
  {
    hangul: '시',
    romanizacion: 'si',
    traduccion: 'horas',
    ejemplo: { hangul: '한 시', romanizacion: 'han si', traduccion: 'la una' },
    audio: '한 시',
  },
  {
    hangul: '분',
    romanizacion: 'bun',
    traduccion: 'minutos',
    ejemplo: { hangul: '한 분', romanizacion: 'han bun', traduccion: 'un minuto' },
    audio: '한 분',
  },
  {
    hangul: '원',
    romanizacion: 'won',
    traduccion: 'won, la moneda coreana',
    ejemplo: { hangul: '천 원', romanizacion: 'cheon won', traduccion: 'mil wones' },
    audio: '천 원',
  },
]

export const HORAS: Hora[] = [
  { hora: 1, hangul: '한 시', romanizacion: 'han si', traduccion: 'la una', audio: '한 시' },
  { hora: 2, hangul: '두 시', romanizacion: 'du si', traduccion: 'las dos', audio: '두 시' },
  { hora: 3, hangul: '세 시', romanizacion: 'se si', traduccion: 'las tres', audio: '세 시' },
  { hora: 4, hangul: '네 시', romanizacion: 'ne si', traduccion: 'las cuatro', audio: '네 시' },
  {
    hora: 5,
    hangul: '다섯 시',
    romanizacion: 'daseot si',
    traduccion: 'las cinco',
    audio: '다섯 시',
  },
  {
    hora: 6,
    hangul: '여섯 시',
    romanizacion: 'yeoseot si',
    traduccion: 'las seis',
    audio: '여섯 시',
  },
  {
    hora: 7,
    hangul: '일곱 시',
    romanizacion: 'ilgop si',
    traduccion: 'las siete',
    audio: '일곱 시',
  },
  {
    hora: 8,
    hangul: '여덟 시',
    romanizacion: 'yeodeol si',
    traduccion: 'las ocho',
    audio: '여덟 시',
  },
  {
    hora: 9,
    hangul: '아홉 시',
    romanizacion: 'ahop si',
    traduccion: 'las nueve',
    audio: '아홉 시',
  },
  { hora: 10, hangul: '열 시', romanizacion: 'yeol si', traduccion: 'las diez', audio: '열 시' },
  {
    hora: 11,
    hangul: '열한 시',
    romanizacion: 'yeolhan si',
    traduccion: 'las once',
    audio: '열한 시',
  },
  {
    hora: 12,
    hangul: '열두 시',
    romanizacion: 'yeoldu si',
    traduccion: 'las doce',
    audio: '열두 시',
  },
]

function construirMinuto(minuto: number): Minuto {
  const numero = construirNumeroSino(minuto)
  const traduccion = minuto === 1 ? 'un minuto' : `${traduccionCardinal(minuto)} minutos`

  return {
    minuto,
    hangul: `${numero.hangul} 분`,
    romanizacion: `${numero.romanizacion} bun`,
    traduccion,
    audio: `${numero.hangul} 분`,
  }
}

export const MINUTOS: Minuto[] = Array.from({ length: 59 }, (_, indice) =>
  construirMinuto(indice + 1),
)

export const MEDIA_HORA: EjemploUso = {
  hangul: '반',
  romanizacion: 'ban',
  traduccion: 'media hora',
  audio: '반',
}

export function horaCompleta(hora: number, minuto = 0): HoraCompleta {
  if (!Number.isInteger(hora) || hora < 1 || hora > 12) {
    throw new RangeError(`La hora ${hora} debe estar entre 1 y 12.`)
  }

  if (!Number.isInteger(minuto) || minuto < 0 || minuto > 59) {
    throw new RangeError(`El minuto ${minuto} debe estar entre 0 y 59.`)
  }

  const base = HORAS.find((candidata) => candidata.hora === hora)
  if (!base) {
    throw new RangeError(`Falta la hora ${hora}.`)
  }

  if (minuto === 0) {
    return {
      hora,
      minuto,
      hangul: base.hangul,
      romanizacion: base.romanizacion,
      traduccion: base.traduccion,
      audio: base.hangul,
    }
  }

  if (minuto === 30) {
    return {
      hora,
      minuto,
      hangul: `${base.hangul} ${MEDIA_HORA.hangul}`,
      romanizacion: `${base.romanizacion} ${MEDIA_HORA.romanizacion}`,
      traduccion: `${base.traduccion} y media`,
      audio: `${base.hangul} ${MEDIA_HORA.hangul}`,
    }
  }

  const minutos = MINUTOS.find((candidata) => candidata.minuto === minuto)
  if (!minutos) {
    throw new RangeError(`Falta el minuto ${minuto}.`)
  }

  return {
    hora,
    minuto,
    hangul: `${base.hangul} ${minutos.hangul}`,
    romanizacion: `${base.romanizacion} ${minutos.romanizacion}`,
    traduccion: `${base.traduccion} y ${minutos.traduccion}`,
    audio: `${base.hangul} ${minutos.hangul}`,
  }
}

export const EJEMPLOS_HORA: EjemploUso[] = [
  {
    hangul: '지금 몇 시예요?',
    romanizacion: 'jigeum myeot siyeyo?',
    traduccion: '¿Qué hora es ahora?',
    audio: '지금 몇 시예요?',
  },
  {
    hangul: '두 시예요.',
    romanizacion: 'du siyeyo.',
    traduccion: 'Son las dos.',
    audio: '두 시예요.',
  },
  {
    hangul: '세 시에 만나요.',
    romanizacion: 'se sie mannayo.',
    traduccion: 'Nos vemos a las tres.',
    audio: '세 시에 만나요.',
  },
  {
    hangul: '일곱 시 십오 분에 만나요.',
    romanizacion: 'ilgop si sibo bune mannayo.',
    traduccion: 'Nos vemos a las siete y cuarto.',
    audio: '일곱 시 십오 분에 만나요.',
  },
  {
    hangul: '아홉 시 반에 만나요.',
    romanizacion: 'ahop si bane mannayo.',
    traduccion: 'Nos vemos a las nueve y media.',
    audio: '아홉 시 반에 만나요.',
  },
]

export const PRECIOS: PrecioEjemplo[] = [
  precioEnWon(1000),
  precioEnWon(2000),
  precioEnWon(3500),
  precioEnWon(5000),
  precioEnWon(8000),
  precioEnWon(10000),
  precioEnWon(12000),
  precioEnWon(15000),
  precioEnWon(20000),
  precioEnWon(30000),
]
