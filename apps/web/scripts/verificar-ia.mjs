// Verificación de la normalización de respuestas de IA sin red.
//
//   pnpm --filter @lingua/web test:ia

import { extraerJson, normalizarRespuestaConversacion } from '../lib/ia/normalizacion.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

function iguales(obtenido, esperado) {
  return JSON.stringify(obtenido) === JSON.stringify(esperado)
}

const objetoCorrecto = normalizarRespuestaConversacion({
  coreano: '안녕하세요',
  romanizacion: 'annyeonghaseyo',
  traduccion: 'hola',
})

comprobar(
  iguales(objetoCorrecto, {
    coreano: '안녕하세요',
    romanizacion: 'annyeonghaseyo',
    traduccion: 'hola',
  }),
  'un objeto correcto se conserva igual',
)

const clavesEspanol = normalizarRespuestaConversacion({
  coreano: '감사합니다',
  romanización: 'gamsahamnida',
  traducción: 'gracias',
})

comprobar(
  iguales(clavesEspanol, {
    coreano: '감사합니다',
    romanizacion: 'gamsahamnida',
    traduccion: 'gracias',
  }),
  'las claves con acento se normalizan a sus nombres canónicos',
)

const conFences = normalizarRespuestaConversacion(
  '```json\n{"coreano":"안녕","traduccion":"hola"}\n```',
)

comprobar(
  iguales(conFences, { coreano: '안녕', traduccion: 'hola' }),
  'un string con fences se parsea y normaliza',
)

const envuelto = normalizarRespuestaConversacion({
  mensaje: { coreano: '네', traduccion: 'sí' },
})

comprobar(
  iguales(envuelto, { coreano: '네', traduccion: 'sí' }),
  'un objeto envuelto en mensaje se desenvuelve',
)

const sinRomanizacion = normalizarRespuestaConversacion({
  coreano: '안녕',
  traduccion: 'hola',
})

comprobar(
  sinRomanizacion !== null &&
    typeof sinRomanizacion === 'object' &&
    !('romanizacion' in sinRomanizacion),
  'sin romanización no se agrega la clave',
)

const sinTraduccion = normalizarRespuestaConversacion({
  coreano: '안녕',
  romanizacion: 'annyeong',
})

comprobar(
  sinTraduccion !== null && typeof sinTraduccion === 'object' && !('traduccion' in sinTraduccion),
  'sin traducción no se agrega la clave',
)

const sinCoreano = { mensaje: 'no hay coreano' }
const resultadoSinCoreano = normalizarRespuestaConversacion(sinCoreano)

comprobar(resultadoSinCoreano === sinCoreano, 'sin coreano devuelve el valor bruto sin cambiar')

const pistaRecortada = normalizarRespuestaConversacion({
  coreano: '안녕',
  pista: 'a'.repeat(300),
})

comprobar(
  pistaRecortada !== null &&
    typeof pistaRecortada === 'object' &&
    'pista' in pistaRecortada &&
    typeof pistaRecortada.pista === 'string' &&
    pistaRecortada.pista.length === 220,
  'la pista se recorta a 220 caracteres',
)

comprobar(iguales(extraerJson('{"a":1}'), { a: 1 }), 'extraerJson acepta JSON directo')

comprobar(
  iguales(extraerJson('```json\n{"a":1}\n```'), { a: 1 }),
  'extraerJson quita los fences de código',
)

comprobar(
  iguales(extraerJson('Aquí está: {"a":1} y termina'), { a: 1 }),
  'extraerJson toma el JSON rodeado de texto',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('IA: todas las comprobaciones pasaron')
