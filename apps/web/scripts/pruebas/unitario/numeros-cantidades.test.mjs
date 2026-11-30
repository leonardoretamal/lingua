// Cantidades con contador y números grandes de la pestaña /numeros.

import {
  CONTADORES_DE_CANTIDAD,
  EJEMPLOS_GRANDES,
  POTENCIAS_GRANDES,
  digitosConMiles,
  formaDeCantidad,
  numeroGrande,
} from '../../../lib/numeros-cantidades.ts'
import { comprobar, comprobarIgual, comprobarLanza, describir } from '../apoyo.mjs'

function contadorDe(hangul) {
  const contador = CONTADORES_DE_CANTIDAD.find((candidato) => candidato.hangul === hangul)

  if (!contador) {
    throw new Error(`no existe el contador ${hangul}`)
  }

  return contador
}

describir('Contadores de cantidad')

comprobarIgual(CONTADORES_DE_CANTIDAD.length, 8, 'hay ocho contadores de cantidad')
comprobarIgual(
  CONTADORES_DE_CANTIDAD.map((contador) => contador.hangul),
  ['시간', '달', '주', '번', '가지', '살', '년', '개월'],
  'los contadores son 시간, 달, 주, 번, 가지, 살, 년 y 개월',
)
comprobar(
  CONTADORES_DE_CANTIDAD.filter((contador) => contador.sistema === 'nativo').length === 6,
  'seis contadores piden número nativo',
)
comprobar(
  CONTADORES_DE_CANTIDAD.filter((contador) => contador.sistema === 'sino').length === 2,
  '년 y 개월 piden número sino-coreano',
)
comprobar(
  CONTADORES_DE_CANTIDAD.every(
    (contador) =>
      contador.romanizacion &&
      contador.traduccion &&
      contador.traduccionEjemplo &&
      contador.audio &&
      contador.valorEjemplo > 0,
  ),
  'cada contador trae romanización, traducción, ejemplo y audio',
)

describir('Forma del número ante el contador')

comprobarIgual(formaDeCantidad(1, contadorDe('시간')).hangul, '한 시간', 'una hora se dice 한 시간')
comprobarIgual(
  formaDeCantidad(2, contadorDe('시간')),
  { hangul: '두 시간', romanizacion: 'du sigan', audio: '두 시간' },
  'dos horas se dice 두 시간 y romaniza du sigan',
)
comprobarIgual(
  formaDeCantidad(20, contadorDe('시간')).hangul,
  '스무 시간',
  'veinte horas usa la forma 스무 ante el contador',
)
comprobarIgual(
  formaDeCantidad(11, contadorDe('번')).hangul,
  '열한 번',
  'once veces se dice 열한 번',
)
comprobarIgual(formaDeCantidad(3, contadorDe('가지')).hangul, '세 가지', 'tres tipos es 세 가지')
comprobarIgual(formaDeCantidad(2, contadorDe('살')).hangul, '두 살', 'dos años de edad es 두 살')
comprobarIgual(formaDeCantidad(1, contadorDe('주')).hangul, '한 주', 'una semana es 한 주')
comprobarIgual(formaDeCantidad(2, contadorDe('달')).hangul, '두 달', 'dos meses es 두 달')
comprobarIgual(
  formaDeCantidad(2, contadorDe('년')),
  { hangul: '이 년', romanizacion: 'i nyeon', audio: '이 년' },
  'dos años se dice 이 년 con número sino-coreano',
)
comprobarIgual(
  formaDeCantidad(3, contadorDe('개월')),
  { hangul: '삼 개월', romanizacion: 'sam gaewol', audio: '삼 개월' },
  'tres meses se dice 삼 개월 con número sino-coreano',
)
comprobarIgual(formaDeCantidad(100, contadorDe('년')).hangul, '백 년', 'cien años se dice 백 년')
comprobarLanza(() => formaDeCantidad(0, contadorDe('시간')), 'cero no se cuenta con nativos')
comprobarLanza(
  () => formaDeCantidad(100, contadorDe('시간')),
  'los nativos no pasan de 99 ante un contador',
)
comprobarLanza(() => formaDeCantidad(2.5, contadorDe('번')), 'una cantidad fraccionaria no existe')

describir('Cifras con separador de miles')

comprobarIgual(digitosConMiles(100), '100', 'cien queda en 100')
comprobarIgual(digitosConMiles(1000), '1.000', 'mil se escribe 1.000')
comprobarIgual(digitosConMiles(999999), '999.999', 'seis cifras llevan dos separadores')
comprobarIgual(digitosConMiles(1000000), '1.000.000', 'un millón lleva dos separadores')
comprobarLanza(() => digitosConMiles(-1), 'un número negativo no se escribe en cifras')
comprobarLanza(() => digitosConMiles(1.5), 'un número fraccionario no se escribe en cifras')

describir('Números grandes')

comprobarIgual(numeroGrande(100).hangul, '백', 'cien se dice 백')
comprobarIgual(numeroGrande(1000).hangul, '천', 'mil se dice 천, sin 일 delante')
comprobarIgual(numeroGrande(10000).hangul, '만', 'diez mil se dice 만')
comprobarIgual(numeroGrande(100000).hangul, '십만', 'cien mil se dice 십만')
comprobarIgual(numeroGrande(1000000).hangul, '백만', 'un millón se dice 백만')
comprobarIgual(
  numeroGrande(3500),
  {
    valor: 3500,
    hangul: '삼천오백',
    romanizacion: 'samcheonobaek',
    digitos: '3.500',
    audio: '삼천오백',
  },
  'tres mil quinientos se compone completo',
)
comprobarIgual(numeroGrande(12000).hangul, '만이천', 'doce mil se dice 만이천')
comprobarIgual(numeroGrande(50000).hangul, '오만', 'cincuenta mil se dice 오만')
comprobarIgual(numeroGrande(500000).hangul, '오십만', 'quinientos mil se dice 오십만')
comprobarIgual(numeroGrande(2026).hangul, '이천이십육', 'el año 2026 se dice 이천이십육')
comprobarLanza(() => numeroGrande(99), 'por debajo de cien no es un número grande')
comprobarLanza(() => numeroGrande(100000000), 'cien millones queda fuera del rango')
comprobarLanza(() => numeroGrande(100.5), 'un número fraccionario no es un número grande')

describir('Contenido visible de números grandes')

comprobarIgual(
  POTENCIAS_GRANDES.map((potencia) => potencia.hangul),
  ['백', '천', '만', '십만', '백만'],
  'la pestaña muestra las cinco potencias',
)
comprobar(
  POTENCIAS_GRANDES.every((potencia) => potencia.traduccion && potencia.digitos),
  'cada potencia trae traducción y cifras',
)
comprobar(
  POTENCIAS_GRANDES.every(
    (potencia) => potencia.valor === Number(potencia.digitos.replaceAll('.', '')),
  ),
  'las cifras de cada potencia coinciden con su valor',
)
comprobarIgual(EJEMPLOS_GRANDES.length, 6, 'hay seis ejemplos de números compuestos')
comprobar(
  EJEMPLOS_GRANDES.some((ejemplo) => ejemplo.hangul === '백일' && ejemplo.digitos === '101'),
  'está 백일, el primer número que cruza el cien',
)
comprobar(
  EJEMPLOS_GRANDES.some((ejemplo) => ejemplo.hangul === '천일' && ejemplo.digitos === '1.001'),
  'está 천일, el primer número que cruza el mil',
)
comprobar(
  EJEMPLOS_GRANDES.some((ejemplo) => ejemplo.hangul === '오십만'),
  'está 오십만, el precio de alquiler que usa A2',
)
