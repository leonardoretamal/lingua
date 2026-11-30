// Fechas coreanas de la pestaña /numeros: meses, días de la semana y día del mes.

import {
  DIAS_DEL_MES_VISIBLES,
  DIAS_SEMANA,
  EJEMPLOS_FECHA,
  MESES,
  diaDelMes,
  fechaEnCoreano,
  mesEnCoreano,
} from '../../../lib/numeros-fechas.ts'
import { componerSino, enlazarConsonante } from '../../../../../packages/config/src/numeros.ts'
import { comprobar, comprobarIgual, comprobarLanza, describir } from '../apoyo.mjs'

describir('Meses en coreano')

comprobarIgual(MESES.length, 12, 'hay doce meses')
comprobar(
  MESES.every((mes, indice) => mes.mes === indice + 1),
  'los meses van de 1 a 12 en orden',
)
comprobar(
  MESES.every((mes) => mes.hangul && mes.romanizacion && mes.traduccion && mes.audio),
  'cada mes trae hangul, romanización, traducción y audio',
)
comprobarIgual(new Set(MESES.map((mes) => mes.hangul)).size, 12, 'no hay hangul de mes repetido')
comprobarIgual(
  new Set(MESES.map((mes) => mes.romanizacion)).size,
  12,
  'no hay romanización de mes repetida',
)
comprobarIgual(
  new Set(MESES.map((mes) => mes.traduccion)).size,
  12,
  'no hay traducción de mes repetida',
)
comprobarIgual(mesEnCoreano(3).hangul, '삼월', 'marzo se escribe 삼월')
comprobarIgual(mesEnCoreano(6).hangul, '유월', 'junio es 유월 y no 육월')
comprobarIgual(mesEnCoreano(10).hangul, '시월', 'octubre es 시월 y no 십월')
comprobarIgual(mesEnCoreano(12).hangul, '십이월', 'diciembre se escribe 십이월')
comprobarIgual(mesEnCoreano(6).romanizacion, 'yuwol', 'junio romaniza yuwol')
comprobar(
  MESES.filter((mes) => mes.mes !== 6 && mes.mes !== 10).every((mes) => {
    const esperado = componerSino(mes.mes)
    return (
      mes.hangul === `${esperado.hangul}월` &&
      mes.romanizacion === enlazarConsonante(esperado.romanizacion, 'wol')
    )
  }),
  'los meses regulares se forman con el número sino-coreano y 월',
)
comprobarLanza(() => mesEnCoreano(0), 'el mes 0 no existe')
comprobarLanza(() => mesEnCoreano(13), 'el mes 13 no existe')
comprobarLanza(() => mesEnCoreano(3.5), 'un mes fraccionario no existe')

describir('Días de la semana')

comprobarIgual(DIAS_SEMANA.length, 7, 'hay siete días de la semana')
comprobar(
  DIAS_SEMANA.every((dia, indice) => dia.indice === indice + 1),
  'los días van del 1 al 7 con el lunes primero',
)
comprobar(
  DIAS_SEMANA.every((dia) => dia.hangul.endsWith('요일')),
  'todos los días terminan en 요일',
)
comprobarIgual(
  new Set(DIAS_SEMANA.map((dia) => dia.romanizacion)).size,
  7,
  'no hay romanización de día repetida',
)
comprobarIgual(DIAS_SEMANA[0]?.hangul, '월요일', 'el primer día es 월요일')
comprobarIgual(DIAS_SEMANA[6]?.hangul, '일요일', 'el séptimo día es 일요일')
comprobarIgual(DIAS_SEMANA[5]?.traduccion, 'sábado', '토요일 es sábado')

describir('Día del mes')

comprobarIgual(diaDelMes(1).hangul, '일일', 'el día 1 se escribe 일일')
comprobarIgual(diaDelMes(1).romanizacion, 'iril', 'el día 1 romaniza iril')
comprobarIgual(diaDelMes(10).hangul, '십일', 'el día 10 se escribe 십일')
comprobarIgual(diaDelMes(10).romanizacion, 'sibil', 'el día 10 romaniza sibil')
comprobarIgual(diaDelMes(15).hangul, '십오일', 'el día 15 se escribe 십오일')
comprobarIgual(diaDelMes(21).hangul, '이십일일', 'el día 21 se escribe 이십일일')
comprobarIgual(diaDelMes(21).romanizacion, 'isibiril', 'el día 21 romaniza isibiril')
comprobarIgual(diaDelMes(31).hangul, '삼십일일', 'el día 31 se escribe 삼십일일')
comprobarIgual(diaDelMes(31).romanizacion, 'samsibiril', 'el día 31 romaniza samsibiril')
comprobarIgual(diaDelMes(10).traduccion, 'día 10', 'la traducción nombra el día')
comprobarIgual(diaDelMes(10).audio, '십일', 'el audio usa el hangul del día')
comprobarLanza(() => diaDelMes(0), 'el día 0 no existe')
comprobarLanza(() => diaDelMes(32), 'el día 32 no existe')

describir('Fecha completa')

comprobarIgual(
  fechaEnCoreano(10, 10),
  {
    mes: 10,
    dia: 10,
    hangul: '시월 십일',
    romanizacion: 'siwol sibil',
    traduccion: '10 de octubre',
    audio: '시월 십일',
  },
  'el 10 de octubre se escribe 시월 십일',
)
comprobarIgual(fechaEnCoreano(3, 5).hangul, '삼월 오일', 'el 5 de marzo se escribe 삼월 오일')
comprobarLanza(() => fechaEnCoreano(13, 1), 'una fecha con mes inválido no existe')

describir('Contenido visible de fechas')

comprobarIgual(
  DIAS_DEL_MES_VISIBLES.map((dia) => dia.dia),
  [1, 10, 15, 21, 31],
  'la pestaña muestra cinco días del mes repartidos por el rango',
)
comprobarIgual(EJEMPLOS_FECHA.length, 4, 'hay cuatro ejemplos de fecha')
comprobar(
  EJEMPLOS_FECHA.some((ejemplo) => ejemplo.hangul.includes('시월 십일')),
  'está la fecha de cumpleaños 시월 십일',
)
comprobar(
  EJEMPLOS_FECHA.every(
    (ejemplo) => ejemplo.hangul && ejemplo.romanizacion && ejemplo.traduccion && ejemplo.audio,
  ),
  'cada ejemplo de fecha trae hangul, romanización, traducción y audio',
)
