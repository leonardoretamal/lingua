// Composición sino-coreana de la pestaña /numeros, resuelta en @lingua/config.
//
// Regla coreana: 일 se omite delante de 천, 백 y 십, pero nunca en la unidad
// suelta; y la consonante final se enlaza con la sílaba siguiente cuando esta
// empieza por sonido vocálico (십오 se romaniza sibo). Estas comprobaciones
// fallan si alguien vuelve a perder el 일 de las unidades o el enlace.

import {
  MAXIMO_SINO,
  componerSino,
  enlazarConsonante,
} from '../../../../../packages/config/src/numeros.ts'
import { comprobarIgual, comprobarLanza, describir } from '../apoyo.mjs'

describir('Unidades y decenas sino-coreanas')

comprobarIgual(componerSino(0), { hangul: '영', romanizacion: 'yeong' }, 'cero se dice 영')
comprobarIgual(componerSino(1).hangul, '일', 'uno se dice 일 y no se omite')
comprobarIgual(componerSino(9).hangul, '구', 'nueve se dice 구')
comprobarIgual(componerSino(10), { hangul: '십', romanizacion: 'sip' }, 'diez es 십 sin 일 delante')
comprobarIgual(
  componerSino(11),
  { hangul: '십일', romanizacion: 'sibil' },
  'once es 십일 y romaniza sibil',
)
comprobarIgual(
  componerSino(15),
  { hangul: '십오', romanizacion: 'sibo' },
  'quince es 십오 y romaniza sibo',
)
comprobarIgual(componerSino(20), { hangul: '이십', romanizacion: 'isip' }, 'veinte es 이십')
comprobarIgual(
  componerSino(21),
  { hangul: '이십일', romanizacion: 'isibil' },
  'veintiuno es 이십일 y romaniza isibil',
)
comprobarIgual(componerSino(31).hangul, '삼십일', 'treinta y uno es 삼십일')
comprobarIgual(componerSino(12).romanizacion, 'sibi', 'doce romaniza sibi y no sipi')
comprobarIgual(componerSino(99).hangul, '구십구', 'noventa y nueve es 구십구')

describir('Centenas y millares sino-coreanos')

comprobarIgual(
  componerSino(100),
  { hangul: '백', romanizacion: 'baek' },
  'cien es 백 sin 일 delante',
)
comprobarIgual(
  componerSino(101),
  { hangul: '백일', romanizacion: 'baegil' },
  'ciento uno es 백일 y romaniza baegil',
)
comprobarIgual(componerSino(110).hangul, '백십', 'ciento diez es 백십')
comprobarIgual(
  componerSino(1000),
  { hangul: '천', romanizacion: 'cheon' },
  'mil es 천 sin 일 delante',
)
comprobarIgual(componerSino(1001), { hangul: '천일', romanizacion: 'cheonil' }, 'mil uno es 천일')
comprobarIgual(componerSino(3500).hangul, '삼천오백', 'tres mil quinientos es 삼천오백')
comprobarIgual(
  componerSino(3500).romanizacion,
  'samcheonobaek',
  'tres mil quinientos romaniza igual',
)

describir('Decenas de millar y millones')

comprobarIgual(componerSino(10000), { hangul: '만', romanizacion: 'man' }, 'diez mil es 만')
comprobarIgual(
  componerSino(10001),
  { hangul: '만일', romanizacion: 'manil' },
  'diez mil uno es 만일 y no 만',
)
comprobarIgual(componerSino(12000).hangul, '만이천', 'doce mil es 만이천')
comprobarIgual(
  componerSino(21000),
  { hangul: '이만천', romanizacion: 'imancheon' },
  'veintiún mil es 이만천',
)
comprobarIgual(componerSino(50000).hangul, '오만', 'cincuenta mil es 오만')
comprobarIgual(componerSino(500000).hangul, '오십만', 'quinientos mil es 오십만')
comprobarIgual(componerSino(1000000).hangul, '백만', 'un millón es 백만')
comprobarIgual(componerSino(2026).hangul, '이천이십육', 'el año 2026 es 이천이십육')
comprobarIgual(componerSino(11111).hangul, '만천백십일', 'once mil ciento once se compone completo')
comprobarIgual(
  componerSino(MAXIMO_SINO).hangul,
  '구천구백구십구만구천구백구십구',
  'el máximo del rango se compone completo',
)

describir('Enlace de la consonante final')

comprobarIgual(enlazarConsonante('sip', 'o'), 'sibo', 'la p pasa a b ante vocal')
comprobarIgual(enlazarConsonante('sip', 'il'), 'sibil', 'la p pasa a b ante 일')
comprobarIgual(enlazarConsonante('baek', 'il'), 'baegil', 'la k pasa a g ante 일')
comprobarIgual(enlazarConsonante('il', 'il'), 'iril', 'la l pasa a r ante 일')
comprobarIgual(enlazarConsonante('sip', 'sam'), 'sipsam', 'ante consonante no hay enlace')
comprobarIgual(
  enlazarConsonante('man', 'il'),
  'manil',
  'la n no cambia, se une a la sílaba siguiente',
)
comprobarIgual(enlazarConsonante('cheon', 'o'), 'cheono', 'la n tampoco cambia ante vocal')

describir('Límites del rango')

comprobarLanza(() => componerSino(-1), 'un número negativo no se compone')
comprobarLanza(() => componerSino(1.5), 'un número fraccionario no se compone')
comprobarLanza(() => componerSino(MAXIMO_SINO + 1), 'por encima del rango no se compone')
