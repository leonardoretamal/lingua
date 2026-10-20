// Verificación sin red del formato y del normalizador del reto semanal.
// Se ejecuta con la eliminación de tipos de Node:
//
//   node --experimental-strip-types --no-warnings apps/web/scripts/verificar-reto.mjs

import {
  consignaRetoPorFormato,
  formatoRetoPorNivel,
  normalizarResultadoReto,
  TOTAL_RESPUESTAS_RETO,
} from '../lib/reto-normalizacion.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

// 1. Formato segun el nivel CEFR real.
comprobar(formatoRetoPorNivel('A0') === 'palabras', 'A0 usa palabras')
comprobar(formatoRetoPorNivel('A1') === 'frases', 'A1 usa frases cortas')

for (const nivel of ['A2', 'B1', 'B2', 'C1', 'C2']) {
  comprobar(formatoRetoPorNivel(nivel) === 'oraciones', `${nivel} usa oraciones`)
}

// 2. Consigna explicita por formato.
comprobar(
  consignaRetoPorFormato('palabras') === 'Escribe 5 palabras que usen esta regla',
  'la consigna de palabras es explicita',
)
comprobar(
  consignaRetoPorFormato('frases') === 'Escribe 5 frases cortas que usen esta regla',
  'la consigna de frases es explicita',
)
comprobar(
  consignaRetoPorFormato('oraciones') === 'Escribe 5 oraciones que usen esta regla',
  'la consigna de oraciones es explicita',
)

// 3. Salida estandar con el contrato exacto.
const estandar = normalizarResultadoReto({
  oraciones: [
    { indice: 1, correcto: true, puntaje: 100, feedback: 'Muy bien' },
    { indice: 2, correcto: true, puntaje: 80, feedback: 'Bien' },
    { indice: 3, correcto: false, puntaje: 40, feedback: 'Revisa el batchim' },
    { indice: 4, correcto: true, puntaje: 90, feedback: 'Correcta' },
    { indice: 5, correcto: false, puntaje: 30, feedback: 'Falta la particula' },
  ],
  resumen: 'Buen trabajo general.',
  puntaje: 68,
})

comprobar(estandar.oraciones.length === TOTAL_RESPUESTAS_RETO, 'devuelve exactamente 5 respuestas')
comprobar(estandar.puntaje === 68, 'conserva el puntaje global del proveedor')
comprobar(estandar.resumen === 'Buen trabajo general.', 'conserva el resumen del proveedor')
comprobar(estandar.oraciones[2]?.indice === 3, 'respeta el indice 1-based')

// 4. Variante de Groq: resultados, oracion 0-based y correct.
const groq = normalizarResultadoReto({
  resultados: [
    { oracion: 0, correct: true, feedback: 'Bien' },
    { oracion: 1, correct: false, feedback: 'Revisa' },
  ],
  resumen: 'Buen intento.',
})

comprobar(groq.oraciones.length === 5, 'completa las 5 respuestas desde resultados')
comprobar(groq.oraciones[0]?.indice === 1, 'convierte el indice 0 a 1')
comprobar(groq.oraciones[0]?.correcto === true, 'acepta la clave correct')
comprobar(groq.oraciones[1]?.indice === 2, 'convierte el segundo indice 0-based a 2')
comprobar(groq.oraciones[1]?.correcto === false, 'respeta correct en false')
comprobar(groq.oraciones[2]?.puntaje === 0, 'rellena con puntaje 0 lo que falta')
comprobar(groq.oraciones[2]?.feedback === '', 'rellena con feedback vacio lo que falta')

// 5. Puntaje global ausente: promedio simple de las 5 respuestas.
const sinGlobal = normalizarResultadoReto({
  oraciones: [100, 80, 60, 40, 20].map((puntaje, posicion) => ({
    indice: posicion + 1,
    correcto: puntaje >= 60,
    puntaje,
    feedback: 'ok',
  })),
})

comprobar(sinGlobal.puntaje === 60, 'calcula el promedio simple cuando falta el puntaje global')

// 6. Texto con bloque de codigo alrededor del JSON.
const envuelto = normalizarResultadoReto(
  '```json\n{"oraciones":[{"indice":1,"correcto":true,"puntaje":75,"feedback":"ok"}],"resumen":"Listo","puntaje":75}\n```',
)

comprobar(envuelto.puntaje === 75, 'lee el JSON envuelto en un bloque de codigo')
comprobar(envuelto.resumen === 'Listo', 'conserva el resumen del JSON envuelto')
comprobar(envuelto.oraciones.length === 5, 'completa las respuestas del JSON envuelto')

// 7. Puntajes fuera de rango y decimales.
const acotado = normalizarResultadoReto({
  oraciones: [
    { indice: 1, correcto: true, puntaje: 150, feedback: 'alto' },
    { indice: 2, correcto: false, puntaje: -20, feedback: 'bajo' },
    { indice: 3, correcto: false, puntaje: 33.7, feedback: 'decimal' },
  ],
  resumen: 'Acotado.',
  puntaje: 120,
})

comprobar(acotado.oraciones[0]?.puntaje === 100, 'acota el puntaje alto a 100')
comprobar(acotado.oraciones[1]?.puntaje === 0, 'acota el puntaje bajo a 0')
comprobar(acotado.oraciones[2]?.puntaje === 34, 'redondea el puntaje decimal')
comprobar(acotado.puntaje === 100, 'acota el puntaje global a 100')

// 8. Resumen ausente: el normalizador deja uno no vacio.
const sinResumen = normalizarResultadoReto({
  oraciones: [{ indice: 1, correcto: true, puntaje: 90, feedback: 'ok' }],
  puntaje: 90,
})

comprobar(sinResumen.resumen.length > 0, 'genera un resumen no vacio cuando falta')

// 9. Sin arreglo de respuestas se rechaza para que la cascada pruebe otro proveedor.
let lanzo = false

try {
  normalizarResultadoReto({ resumen: 'Sin respuestas' })
} catch {
  lanzo = true
}

comprobar(lanzo, 'rechaza una respuesta sin arreglo de respuestas')

// 10. Un arreglo vacio tambien se rechaza: la cascada prueba otro proveedor.
lanzo = false

try {
  normalizarResultadoReto({ oraciones: [], resumen: 'Sin evaluar' })
} catch {
  lanzo = true
}

comprobar(lanzo, 'rechaza un arreglo de respuestas vacio')

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Reto: todas las comprobaciones pasaron')
