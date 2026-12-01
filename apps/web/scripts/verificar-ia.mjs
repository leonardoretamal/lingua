// Verificación de la normalización de respuestas de IA sin red.
//
//   pnpm --filter @lingua/web test:ia

import {
  extraerJson,
  normalizarEvaluacion,
  normalizarRespuestaConversacion,
} from '../lib/ia/normalizacion.ts'
import {
  MODELOS_IA,
  ORDEN_PROVEEDORES_IA,
  ORDEN_PROVEEDORES_CONVERSACION,
  TIMEOUTS_PROVEEDORES_CONVERSACION,
} from '../lib/ia/proveedores.ts'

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

comprobar(
  iguales(normalizarEvaluacion({ score: '85', feedback: 'Bien' }), {
    puntaje: 85,
    feedback: 'Bien',
  }),
  'la evaluación acepta score como texto y lo convierte a puntaje',
)

comprobar(
  iguales(
    normalizarEvaluacion({
      resultado: { puntaje: 70, feedback: 'Ok', summary: 'Resumen' },
    }),
    { puntaje: 70, feedback: 'Ok', resumen: 'Resumen' },
  ),
  'la evaluación desenvuelve resultado y traduce summary',
)

comprobar(
  iguales(normalizarEvaluacion({ feedback: 'sin puntaje' }), { feedback: 'sin puntaje' }),
  'sin puntaje la evaluación se devuelve sin cambios',
)

comprobar(
  iguales(normalizarEvaluacion({ score: 69.6, feedback: 'x' }), { score: 69.6, feedback: 'x' }),
  'un puntaje decimal no se redondea a aprobado',
)

comprobar(
  iguales(normalizarEvaluacion({ score: 999, feedback: 'x' }), { score: 999, feedback: 'x' }),
  'un puntaje fuera de rango no se acota a 100',
)

comprobar(
  iguales(normalizarEvaluacion({ score: 100, feedback: '' }), { score: 100, feedback: '' }),
  'un feedback vacío no se rellena con un texto genérico',
)

comprobar(
  MODELOS_IA.nvidia === 'nvidia/nemotron-3-ultra-550b-a55b',
  'NVIDIA usa Nemotron 3 Ultra 550B como proveedor principal',
)

comprobar(
  MODELOS_IA.ling === 'google/gemini-2.5-flash',
  'el respaldo del gateway usa un modelo disponible en el free tier de Vercel AI Gateway',
)

comprobar(
  ORDEN_PROVEEDORES_IA.join(',') === 'nvidia,gemini,groq,ling',
  'el orden general prueba NVIDIA primero y deja Gemini, Groq y el gateway después',
)

comprobar(ORDEN_PROVEEDORES_CONVERSACION[0] === 'nvidia', 'la conversación prueba NVIDIA primero')

comprobar(
  ORDEN_PROVEEDORES_CONVERSACION.indexOf('ling') > ORDEN_PROVEEDORES_CONVERSACION.indexOf('nvidia'),
  'el gateway de Vercel queda después de NVIDIA en la conversación',
)

comprobar(
  TIMEOUTS_PROVEEDORES_CONVERSACION.nvidia === 12000,
  'la conversación da 12 segundos a NVIDIA, el proveedor que responde primero',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('IA: todas las comprobaciones pasaron')
