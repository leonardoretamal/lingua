// Verificación sin red de la normalización tolerante de la corrección de IA.
// Cubre las variantes reales de Groq y los casos límite del contrato.
//
//   cd apps/web
//   node --experimental-strip-types --no-warnings scripts/verificar-correccion-ia.mjs

import { esquemaResultadoCorreccionIa } from '../lib/ia/esquemas.ts'
import {
  FEEDBACK_CORRECCION_NEUTRO,
  normalizarResultadoCorreccion,
} from '../lib/ia/normalizacion.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

function validaConEsquema(valor) {
  const resultado = esquemaResultadoCorreccionIa.safeParse(valor)
  return resultado.success ? resultado.data : null
}

// 1. Objeto estándar: se conserva sin cambios.
const estandar = normalizarResultadoCorreccion({
  isCorrect: false,
  score: 40,
  feedback: 'Falta el verbo comer.',
  correction: '밥을 먹고 있어요',
})
comprobar(estandar.score === 40 && estandar.isCorrect === false, 'conserva el objeto estándar')
comprobar(estandar.correction === '밥을 먹고 있어요', 'conserva la corrección estándar')

// 2. Puntaje como texto.
const puntajeTexto = normalizarResultadoCorreccion({
  isCorrect: true,
  score: '85',
  feedback: 'Bien',
  correction: '밥을 먹고 있어요',
})
comprobar(puntajeTexto.score === 85, 'convierte el puntaje "85" a número 85')
comprobar(Number.isInteger(puntajeTexto.score), 'deja el puntaje como entero')

// 3. JSON dentro de fences de markdown.
const conFences = normalizarResultadoCorreccion(
  '```json\n{"isCorrect":false,"score":"40","feedback":"Casi","correction":"밥을 먹고 있어요"}\n```',
)
comprobar(conFences.score === 40 && conFences.isCorrect === false, 'parsea JSON dentro de fences')
comprobar(conFences.correction === '밥을 먹고 있어요', 'extrae la corrección de los fences')

// 4. Claves en español.
const enEspanol = normalizarResultadoCorreccion({
  puntuacion: '70',
  correcto: 'true',
  retroalimentacion: 'Vas bien',
  correccion: '먹고 있어요',
})
comprobar(enEspanol.score === 70, 'acepta puntuacion en español')
comprobar(enEspanol.isCorrect === true, 'acepta correcto como "true"')
comprobar(enEspanol.feedback === 'Vas bien', 'acepta retroalimentacion')
comprobar(enEspanol.correction === '먹고 있어요', 'acepta correccion')

// 5. Booleanos como texto.
comprobar(
  normalizarResultadoCorreccion({ isCorrect: 'false', score: 20, feedback: 'x', correction: '' })
    .isCorrect === false,
  'acepta "false" como booleano falso',
)
comprobar(
  normalizarResultadoCorreccion({ isCorrect: 'true', score: 90, feedback: 'x', correction: '' })
    .isCorrect === true,
  'acepta "true" como booleano verdadero',
)

// 5b. Booleanos numéricos y texto no reconocido.
comprobar(
  normalizarResultadoCorreccion({ isCorrect: 1, score: 50, feedback: 'x', correction: '' })
    .isCorrect === true,
  'acepta 1 como booleano verdadero',
)
comprobar(
  normalizarResultadoCorreccion({ isCorrect: 'quizás', score: 30, feedback: 'x', correction: '' })
    .isCorrect === false,
  'deriva el booleano del score cuando el texto no se reconoce',
)

comprobar(
  normalizarResultadoCorreccion({ isCorrect: 0, score: 10, feedback: 'x', correction: '' })
    .isCorrect === false,
  'acepta 0 como booleano falso',
)

comprobar(
  normalizarResultadoCorreccion({ isCorrect: 2, score: 80, feedback: 'x', correction: '' })
    .isCorrect === true,
  'deriva el booleano del score cuando el número no es 0 ni 1',
)

// 6. Feedback vacío: texto neutro en español.
const feedbackVacio = normalizarResultadoCorreccion({
  isCorrect: false,
  score: 10,
  feedback: '   ',
  correction: '먹고 있어요',
})
comprobar(
  feedbackVacio.feedback === FEEDBACK_CORRECCION_NEUTRO,
  'reemplaza el feedback vacío por el texto neutro',
)

// 7. Score fuera de rango: se acota a 0..100.
comprobar(
  normalizarResultadoCorreccion({ isCorrect: true, score: 150, feedback: 'x', correction: '' })
    .score === 100,
  'acota el score 150 a 100',
)
comprobar(
  normalizarResultadoCorreccion({ isCorrect: false, score: -20, feedback: 'x', correction: '' })
    .score === 0,
  'acota el score -20 a 0',
)

// 7b. Score no numérico: se deriva de la corrección.
comprobar(
  normalizarResultadoCorreccion({ isCorrect: false, score: {}, feedback: 'x', correction: '' })
    .score === 0,
  'deriva score 0 cuando el puntaje no es numérico y la respuesta es incorrecta',
)

// 8. Correction ausente: cadena vacía.
comprobar(
  normalizarResultadoCorreccion({ isCorrect: false, score: 0, feedback: 'x' }).correction === '',
  'deja correction vacío cuando no viene',
)

// 9. JSON inválido: se devuelve el bruto sin romper.
const invalido = 'esto no es json {roto'
comprobar(
  normalizarResultadoCorreccion(invalido) === invalido,
  'devuelve el texto sin cambios si el JSON es inválido',
)
const noObjeto = 42
comprobar(normalizarResultadoCorreccion(noObjeto) === noObjeto, 'devuelve el bruto si no es objeto')

// 10. Texto con prosa alrededor del JSON.
const conProsa = normalizarResultadoCorreccion(
  'Aquí está el resultado: {"correct":false,"puntaje":"55","feedback":"Revisa","correction":"먹고 있어요"} fin',
)
comprobar(conProsa.score === 55 && conProsa.isCorrect === false, 'extrae el JSON rodeado de prosa')

// 11. Conserva los campos opcionales válidos.
const opcionales = normalizarResultadoCorreccion({
  isCorrect: false,
  score: 30,
  feedback: 'Revisa la partícula',
  correction: '밥을 먹고 있어요',
  explanation: 'Falta el objeto',
  grammarRuleApplied: '-고 있다',
  nextHint: 'Agrega 을/를',
})
comprobar(opcionales.explanation === 'Falta el objeto', 'conserva explanation')
comprobar(opcionales.grammarRuleApplied === '-고 있다', 'conserva grammarRuleApplied')
comprobar(opcionales.nextHint === 'Agrega 을/를', 'conserva nextHint')

// 12. El caso real de Groq pasa el esquema estricto tras normalizar.
const casoGroq = normalizarResultadoCorreccion({
  score: 40,
  correct: false,
  feedback: 'Casi correcto, falta el verbo comer.',
  correction: '밥을 먹고 있어요',
})
comprobar(
  validaConEsquema(casoGroq) !== null,
  'el caso real de Groq pasa esquemaResultadoCorreccionIa',
)

// 13. Los casos límite también pasan el esquema estricto.
for (const [nombre, bruto] of [
  ['score string', { isCorrect: 'true', score: '85', feedback: '', correction: '' }],
  ['score 150', { isCorrect: true, score: 150, feedback: 'x', correction: 'y' }],
  ['claves español', { puntuacion: '70', correcto: 'true', retroalimentacion: 'bien' }],
]) {
  comprobar(
    validaConEsquema(normalizarResultadoCorreccion(bruto)) !== null,
    `${nombre} pasa el esquema`,
  )
}

if (fallos === 0) {
  console.log('\nOK: todas las comprobaciones pasaron')
  process.exitCode = 0
} else {
  console.log(`\nFALLA: ${fallos} comprobación(es) fallaron`)
  process.exitCode = 1
}
