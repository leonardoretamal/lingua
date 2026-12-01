// Composición de los números coreanos de packages/config, sin framework ni
// red ni reloj ni archivos fuera del paquete:
//
//   pnpm --filter @lingua/config test
//
// Un fallo deja código de salida 1 para que turbo corte la cadena de test.

import { isDeepStrictEqual } from 'node:util'

import {
  MAXIMO_SINO,
  componerSino,
  enlazarConsonante,
  formaNativaConContador,
  horaCompleta,
  precioEnWon,
  rangoPaginaNumeros,
} from '../src/numeros.ts'

let fallos = 0

function describir(titulo) {
  console.log(`\n${titulo}`)
}

function comprobar(condicion, mensaje) {
  if (condicion) {
    console.log(`OK    ${mensaje}`)
    return
  }

  fallos += 1
  console.log(`FALLA: ${mensaje}`)
}

function comprobarIgual(obtenido, esperado, mensaje) {
  if (isDeepStrictEqual(obtenido, esperado)) {
    console.log(`OK    ${mensaje}`)
    return
  }

  fallos += 1
  console.log(`FALLA: ${mensaje}`)
  console.log(`       se esperaba: ${formatear(esperado)}`)
  console.log(`       se obtuvo:   ${formatear(obtenido)}`)
}

function comprobarLanza(funcion, mensaje) {
  try {
    funcion()
  } catch (error) {
    if (error instanceof RangeError) {
      console.log(`OK    ${mensaje}`)
      return
    }

    fallos += 1
    console.log(`FALLA: ${mensaje}`)
    console.log(`       lanzó ${error instanceof Error ? error.message : String(error)}`)
    return
  }

  fallos += 1
  console.log(`FALLA: ${mensaje}`)
  console.log('       no lanzó ningún error')
}

function formatear(valor) {
  if (typeof valor === 'string') {
    return JSON.stringify(valor)
  }

  return JSON.stringify(valor) ?? String(valor)
}

describir('Unidades y decenas sino-coreanas')

comprobarIgual(componerSino(0), { hangul: '영', romanizacion: 'yeong' }, 'cero se escribe 영')
comprobarIgual(
  componerSino(10),
  { hangul: '십', romanizacion: 'sip' },
  'diez es 십, sin 일 delante',
)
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

describir('Centenas, millares y el máximo')

comprobarIgual(componerSino(100), { hangul: '백', romanizacion: 'baek' }, 'cien es 백')
comprobarIgual(
  componerSino(101),
  { hangul: '백일', romanizacion: 'baegil' },
  'ciento uno es 백일 y romaniza baegil',
)
comprobarIgual(
  componerSino(1001),
  { hangul: '천일', romanizacion: 'cheonil' },
  'mil uno es 천일 y conserva el 일 de la unidad',
)
comprobarIgual(componerSino(10000), { hangul: '만', romanizacion: 'man' }, 'diez mil es 만')
comprobarIgual(
  componerSino(10001),
  { hangul: '만일', romanizacion: 'manil' },
  'diez mil uno es 만일',
)
comprobarIgual(
  componerSino(21000),
  { hangul: '이만천', romanizacion: 'imancheon' },
  'veintiún mil es 이만천',
)
comprobarIgual(
  componerSino(MAXIMO_SINO),
  {
    hangul: '구천구백구십구만구천구백구십구',
    romanizacion: 'gucheongubaekgusipgumangucheongubaekgusipgu',
  },
  'el máximo de 99.999.999 se compone entero',
)

comprobarLanza(() => componerSino(-1), 'un negativo queda fuera del rango')
comprobarLanza(() => componerSino(MAXIMO_SINO + 1), 'el máximo más uno queda fuera del rango')
comprobarLanza(() => componerSino(1.5), 'un decimal queda fuera del rango')

describir('Enlace de consonante')

comprobarIgual(enlazarConsonante('sip', 'o'), 'sibo', 'la p de 십 pasa a b ante vocal: sibo')
comprobarIgual(enlazarConsonante('sip', 'il'), 'sibil', 'la p de 십 pasa a b ante vocal: sibil')
comprobarIgual(enlazarConsonante('baek', 'il'), 'baegil', 'la k de 백 pasa a g ante vocal: baegil')
comprobarIgual(enlazarConsonante('baek', 'man'), 'baekman', 'sin vocal no hay enlace')
comprobarIgual(componerSino(15).romanizacion, 'sibo', 'quince romaniza sibo de punta a punta')
comprobarIgual(componerSino(11).romanizacion, 'sibil', 'once romaniza sibil de punta a punta')
comprobarIgual(componerSino(101).romanizacion, 'baegil', 'ciento uno romaniza baegil')

describir('Precio en won')

comprobarIgual(
  precioEnWon(1000),
  {
    valor: 1000,
    hangul: '천 원',
    romanizacion: 'cheon won',
    traduccion: '1.000 wones',
    audio: '천 원',
  },
  'mil wones se compone 천 원 y agrupa los miles',
)
comprobarIgual(precioEnWon(21000).hangul, '이만천 원', 'veintiún mil wones es 이만천 원')
comprobarIgual(
  precioEnWon(21000).traduccion,
  '21.000 wones',
  'veintiún mil wones agrupa los miles en español',
)
comprobarIgual(
  precioEnWon(1001),
  {
    valor: 1001,
    hangul: '천일 원',
    romanizacion: 'cheonil won',
    traduccion: '1.001 wones',
    audio: '천일 원',
  },
  'mil un wones conserva el 일 final de la unidad',
)
comprobarIgual(precioEnWon(1).traduccion, 'un won', 'un won va en singular')
comprobarIgual(precioEnWon(1).hangul, '일 원', 'un won conserva el 일 de la unidad')

comprobarLanza(() => precioEnWon(0), 'un precio de cero no es válido')
comprobarLanza(() => precioEnWon(-1000), 'un precio negativo no es válido')
comprobarLanza(() => precioEnWon(1500.5), 'un precio decimal no es válido')

describir('Forma nativa con contador')

comprobarIgual(formaNativaConContador(1), '한', 'uno ante contador es 한')
comprobarIgual(formaNativaConContador(3), '세', 'tres ante contador es 세')
comprobarIgual(formaNativaConContador(20), '스무', 'veinte ante contador es 스무')
comprobarIgual(formaNativaConContador(21), '스물한', 'veintiuno ante contador es 스물한')
comprobarIgual(formaNativaConContador(99), '아흔아홉', 'noventa y nueve ante contador es 아흔아홉')

comprobarLanza(() => formaNativaConContador(0), 'cero no tiene forma con contador')
comprobarLanza(() => formaNativaConContador(100), 'cien no tiene forma nativa con contador')
comprobarLanza(() => formaNativaConContador(2.5), 'un decimal no tiene forma con contador')

describir('Hora completa')

comprobarIgual(
  horaCompleta(9),
  {
    hora: 9,
    minuto: 0,
    hangul: '아홉 시',
    romanizacion: 'ahop si',
    traduccion: 'las nueve',
    audio: '아홉 시',
  },
  'la hora en punto no agrega minutos',
)
comprobarIgual(horaCompleta(9, 30).hangul, '아홉 시 반', 'la media hora usa 반')
comprobarIgual(
  horaCompleta(9, 30).traduccion,
  'las nueve y media',
  'la media hora se traduce y media',
)
comprobarIgual(
  horaCompleta(7, 15).hangul,
  '일곱 시 십오 분',
  'los minutos se componen en sino-coreano',
)
comprobarIgual(
  horaCompleta(7, 15).romanizacion,
  'ilgop si sibo bun',
  'la hora completa enlaza sibo',
)
comprobarIgual(horaCompleta(1, 1).traduccion, 'la una y un minuto', 'un minuto va en singular')

comprobarLanza(() => horaCompleta(0), 'la hora cero no es válida')
comprobarLanza(() => horaCompleta(13), 'la hora trece no es válida')
comprobarLanza(() => horaCompleta(1, -1), 'un minuto negativo no es válido')
comprobarLanza(() => horaCompleta(1, 60), 'sesenta minutos no son válidos')
comprobarLanza(() => horaCompleta(1, 30.5), 'un minuto decimal no es válido')

describir('Rango de páginas de números')

comprobarIgual(
  rangoPaginaNumeros(1),
  { desde: 1, hasta: 10, etiqueta: 'Del 1 al 10' },
  'la primera página va del 1 al 10',
)
comprobarIgual(
  rangoPaginaNumeros(10),
  { desde: 91, hasta: 99, etiqueta: 'Del 91 al 99' },
  'la última página va del 91 al 99 y no se pasa del total',
)

comprobarLanza(() => rangoPaginaNumeros(0), 'la página cero no es válida')
comprobarLanza(() => rangoPaginaNumeros(11), 'la página once no es válida')
comprobarLanza(() => rangoPaginaNumeros(1.5), 'una página decimal no es válida')

if (fallos > 0) {
  console.log(`\nConfig números: ${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('\nConfig números: todas las comprobaciones pasaron')
