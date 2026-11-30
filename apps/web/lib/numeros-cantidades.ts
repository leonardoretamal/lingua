// Cantidades y números grandes en coreano para la pestaña /numeros.
//
// Los contadores de tiempo y frecuencia (시간, 달, 주, 번, 가지, 살) piden número
// nativo; 년 y 개월 piden sino-coreano. El modificador de los nativos cambia ante
// el contador (한, 두, 세, 네, 스무), así que la forma se compone con
// formaNativaConContador en lugar de pegar el número suelto.

import { NUMEROS_NATIVOS, componerSino, formaNativaConContador } from '@lingua/config'

export type SistemaContador = 'nativo' | 'sino'

export interface ContadorDeCantidad {
  hangul: string
  romanizacion: string
  traduccion: string
  sistema: SistemaContador
  valorEjemplo: number
  traduccionEjemplo: string
  audio: string
}

export interface FormaDeCantidad {
  hangul: string
  romanizacion: string
  audio: string
}

export interface NumeroGrande {
  valor: number
  hangul: string
  romanizacion: string
  digitos: string
  audio: string
}

export interface PotenciaGrande extends NumeroGrande {
  traduccion: string
}

export type EjemploGrande = NumeroGrande

export function formaDeCantidad(valor: number, contador: ContadorDeCantidad): FormaDeCantidad {
  if (!Number.isInteger(valor) || valor < 1) {
    throw new RangeError(`El valor ${valor} debe ser un entero mayor que cero.`)
  }

  if (contador.sistema === 'nativo') {
    const forma = formaNativaConContador(valor)
    const numero = NUMEROS_NATIVOS.find((candidato) => candidato.valor === valor)

    if (!numero) {
      throw new RangeError(`Falta el número nativo ${valor}.`)
    }

    const hangul = `${forma} ${contador.hangul}`

    return {
      hangul,
      romanizacion: `${numero.romanizacionConContador} ${contador.romanizacion}`,
      audio: hangul,
    }
  }

  const numero = componerSino(valor)
  const hangul = `${numero.hangul} ${contador.hangul}`

  return {
    hangul,
    romanizacion: `${numero.romanizacion} ${contador.romanizacion}`,
    audio: hangul,
  }
}

export const CONTADORES_DE_CANTIDAD: readonly ContadorDeCantidad[] = [
  {
    hangul: '시간',
    romanizacion: 'sigan',
    traduccion: 'horas que dura algo',
    sistema: 'nativo',
    valorEjemplo: 2,
    traduccionEjemplo: 'dos horas',
    audio: '두 시간',
  },
  {
    hangul: '달',
    romanizacion: 'dal',
    traduccion: 'meses que dura algo',
    sistema: 'nativo',
    valorEjemplo: 2,
    traduccionEjemplo: 'dos meses',
    audio: '두 달',
  },
  {
    hangul: '주',
    romanizacion: 'ju',
    traduccion: 'semanas que dura algo',
    sistema: 'nativo',
    valorEjemplo: 1,
    traduccionEjemplo: 'una semana',
    audio: '한 주',
  },
  {
    hangul: '번',
    romanizacion: 'beon',
    traduccion: 'veces que ocurre algo',
    sistema: 'nativo',
    valorEjemplo: 1,
    traduccionEjemplo: 'una vez',
    audio: '한 번',
  },
  {
    hangul: '가지',
    romanizacion: 'gaji',
    traduccion: 'tipos o clases de algo',
    sistema: 'nativo',
    valorEjemplo: 3,
    traduccionEjemplo: 'tres tipos',
    audio: '세 가지',
  },
  {
    hangul: '살',
    romanizacion: 'sal',
    traduccion: 'años de edad',
    sistema: 'nativo',
    valorEjemplo: 2,
    traduccionEjemplo: 'dos años de edad',
    audio: '두 살',
  },
  {
    hangul: '년',
    romanizacion: 'nyeon',
    traduccion: 'años que dura algo',
    sistema: 'sino',
    valorEjemplo: 2,
    traduccionEjemplo: 'dos años',
    audio: '이 년',
  },
  {
    hangul: '개월',
    romanizacion: 'gaewol',
    traduccion: 'meses que dura algo, en registro formal',
    sistema: 'sino',
    valorEjemplo: 3,
    traduccionEjemplo: 'tres meses',
    audio: '삼 개월',
  },
]

export function digitosConMiles(valor: number): string {
  if (!Number.isInteger(valor) || valor < 0) {
    throw new RangeError(`El número ${valor} no se puede escribir en cifras.`)
  }

  return valor.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export function numeroGrande(valor: number): NumeroGrande {
  if (!Number.isInteger(valor) || valor < 100 || valor > 99_999_999) {
    throw new RangeError(`El número ${valor} queda fuera del rango de 100 a 99.999.999.`)
  }

  const numero = componerSino(valor)

  return {
    valor,
    hangul: numero.hangul,
    romanizacion: numero.romanizacion,
    digitos: digitosConMiles(valor),
    audio: numero.hangul,
  }
}

const TRADUCCIONES_POTENCIAS: Record<number, string> = {
  100: 'cien',
  1000: 'mil',
  10000: 'diez mil',
  100000: 'cien mil',
  1000000: 'un millón',
}

export const POTENCIAS_GRANDES: readonly PotenciaGrande[] = [100, 1000, 10000, 100000, 1000000].map(
  (valor) => {
    const traduccion = TRADUCCIONES_POTENCIAS[valor]

    if (!traduccion) {
      throw new RangeError(`Falta la traducción de la potencia ${valor}.`)
    }

    return { ...numeroGrande(valor), traduccion }
  },
)

export const EJEMPLOS_GRANDES: readonly EjemploGrande[] = [
  101, 1001, 3500, 12000, 50000, 500000,
].map((valor) => numeroGrande(valor))
