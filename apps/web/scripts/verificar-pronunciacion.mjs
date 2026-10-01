// Verificación de la comparación de pronunciación sin dependencias nuevas.
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:pronunciacion

import {
  compararPronunciacion,
  elegirMejorTranscripcion,
  fonetizar,
} from '../lib/voz/comparacion.ts'
import { CASOS_PRONUNCIACION } from '../lib/voz/casos-pronunciacion.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  }
}

for (const caso of CASOS_PRONUNCIACION) {
  const { puntaje, correcto } = compararPronunciacion(caso.objetivo, caso.transcripcion)
  const veredicto = correcto ? 'correcto' : 'incorrecto'
  const etiqueta = veredicto === caso.esperado ? 'OK   ' : 'FALLA'

  if (veredicto !== caso.esperado) {
    fallos += 1
  }

  console.log(
    `${etiqueta} ${caso.objetivo} <- "${caso.transcripcion}" => ${veredicto} (${puntaje}) :: ${caso.nota}`,
  )
}

// La forma fonética agrupa las consonantes tensas con las simples.
comprobar(fonetizar('학교') === fonetizar('학꾜'), '학교 y 학꾜 deben compartir forma fonética.')

// Entre varios intentos se elige el que más se acerca al objetivo.
comprobar(
  elegirMejorTranscripcion('우유', ['오잇', '유유']) === '유유',
  'Debe elegirse la transcripción más cercana al objetivo.',
)
comprobar(
  elegirMejorTranscripcion('우유', ['', '   ']) === '',
  'Sin transcripciones válidas debe devolver una cadena vacía.',
)

// Una transcripción vacía nunca aprueba.
comprobar(compararPronunciacion('우유', '').correcto === false, 'Sin texto no puede aprobar.')

console.log(`\nCasos: ${CASOS_PRONUNCIACION.length}, fallos: ${fallos}`)

if (fallos > 0) {
  process.exit(1)
}
