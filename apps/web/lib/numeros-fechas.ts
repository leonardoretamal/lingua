// Fechas en coreano para la pestaña /numeros: meses, días de la semana y día del
// mes. Los meses llevan las formas irregulares 유월 y 시월, que no se forman con
// el número sino-coreano suelto (육, 십), y por eso viven aquí y no se calculan.

import { componerSino, enlazarConsonante } from '@lingua/config'

export interface MesCoreano {
  mes: number
  hangul: string
  romanizacion: string
  traduccion: string
  audio: string
}

export interface DiaSemana {
  indice: number
  hangul: string
  romanizacion: string
  traduccion: string
  audio: string
}

export interface DiaDelMes {
  dia: number
  hangul: string
  romanizacion: string
  traduccion: string
  audio: string
}

export interface FechaCoreana {
  mes: number
  dia: number
  hangul: string
  romanizacion: string
  traduccion: string
  audio: string
}

export interface EjemploFecha {
  hangul: string
  romanizacion: string
  traduccion: string
  audio: string
}

export const MESES: readonly MesCoreano[] = [
  { mes: 1, hangul: '일월', romanizacion: 'irwol', traduccion: 'enero', audio: '일월' },
  { mes: 2, hangul: '이월', romanizacion: 'iwol', traduccion: 'febrero', audio: '이월' },
  { mes: 3, hangul: '삼월', romanizacion: 'samwol', traduccion: 'marzo', audio: '삼월' },
  { mes: 4, hangul: '사월', romanizacion: 'sawol', traduccion: 'abril', audio: '사월' },
  { mes: 5, hangul: '오월', romanizacion: 'owol', traduccion: 'mayo', audio: '오월' },
  { mes: 6, hangul: '유월', romanizacion: 'yuwol', traduccion: 'junio', audio: '유월' },
  { mes: 7, hangul: '칠월', romanizacion: 'chirwol', traduccion: 'julio', audio: '칠월' },
  { mes: 8, hangul: '팔월', romanizacion: 'parwol', traduccion: 'agosto', audio: '팔월' },
  { mes: 9, hangul: '구월', romanizacion: 'guwol', traduccion: 'septiembre', audio: '구월' },
  { mes: 10, hangul: '시월', romanizacion: 'siwol', traduccion: 'octubre', audio: '시월' },
  {
    mes: 11,
    hangul: '십일월',
    romanizacion: 'sibirwol',
    traduccion: 'noviembre',
    audio: '십일월',
  },
  {
    mes: 12,
    hangul: '십이월',
    romanizacion: 'sibiwol',
    traduccion: 'diciembre',
    audio: '십이월',
  },
]

export const DIAS_SEMANA: readonly DiaSemana[] = [
  { indice: 1, hangul: '월요일', romanizacion: 'woryoil', traduccion: 'lunes', audio: '월요일' },
  { indice: 2, hangul: '화요일', romanizacion: 'hwayoil', traduccion: 'martes', audio: '화요일' },
  {
    indice: 3,
    hangul: '수요일',
    romanizacion: 'suyoil',
    traduccion: 'miércoles',
    audio: '수요일',
  },
  {
    indice: 4,
    hangul: '목요일',
    romanizacion: 'mogyoil',
    traduccion: 'jueves',
    audio: '목요일',
  },
  {
    indice: 5,
    hangul: '금요일',
    romanizacion: 'geumyoil',
    traduccion: 'viernes',
    audio: '금요일',
  },
  { indice: 6, hangul: '토요일', romanizacion: 'toyoil', traduccion: 'sábado', audio: '토요일' },
  { indice: 7, hangul: '일요일', romanizacion: 'iryoil', traduccion: 'domingo', audio: '일요일' },
]

export function mesEnCoreano(mes: number): MesCoreano {
  if (!Number.isInteger(mes) || mes < 1 || mes > MESES.length) {
    throw new RangeError(`El mes ${mes} queda fuera del rango de 1 a 12.`)
  }

  const encontrado = MESES.find((candidato) => candidato.mes === mes)

  if (!encontrado) {
    throw new RangeError(`Falta el mes ${mes}.`)
  }

  return encontrado
}

export function diaDelMes(dia: number): DiaDelMes {
  if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
    throw new RangeError(`El día ${dia} queda fuera del rango de 1 a 31.`)
  }

  const numero = componerSino(dia)
  const hangul = `${numero.hangul}일`

  return {
    dia,
    hangul,
    romanizacion: enlazarConsonante(numero.romanizacion, 'il'),
    traduccion: `día ${dia}`,
    audio: hangul,
  }
}

export function fechaEnCoreano(mes: number, dia: number): FechaCoreana {
  const mesCoreano = mesEnCoreano(mes)
  const diaCoreano = diaDelMes(dia)

  return {
    mes,
    dia,
    hangul: `${mesCoreano.hangul} ${diaCoreano.hangul}`,
    romanizacion: `${mesCoreano.romanizacion} ${diaCoreano.romanizacion}`,
    traduccion: `${dia} de ${mesCoreano.traduccion}`,
    audio: `${mesCoreano.hangul} ${diaCoreano.hangul}`,
  }
}

export const DIAS_DEL_MES_VISIBLES: readonly DiaDelMes[] = [1, 10, 15, 21, 31].map((dia) =>
  diaDelMes(dia),
)

export const EJEMPLOS_FECHA: readonly EjemploFecha[] = [
  {
    hangul: '오늘은 무슨 요일이에요?',
    romanizacion: 'oneureun museun yoirieyo?',
    traduccion: '¿Qué día de la semana es hoy?',
    audio: '오늘은 무슨 요일이에요?',
  },
  {
    hangul: '오늘은 월요일이에요.',
    romanizacion: 'oneureun woryoirieyo.',
    traduccion: 'Hoy es lunes.',
    audio: '오늘은 월요일이에요.',
  },
  {
    hangul: '제 생일은 시월 십일이에요.',
    romanizacion: 'je saengireun siwol sibiriyeyo.',
    traduccion: 'Mi cumpleaños es el diez de octubre.',
    audio: '제 생일은 시월 십일이에요.',
  },
  {
    hangul: '삼월 오일에 만나요.',
    romanizacion: 'samwol oire mannayo.',
    traduccion: 'Nos vemos el cinco de marzo.',
    audio: '삼월 오일에 만나요.',
  },
]
