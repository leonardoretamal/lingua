// Ida y vuelta de la traducción del diario sin dependencias nuevas.
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:diario

import {
  MARCADOR_FIN_TRADUCCION,
  MARCADOR_INICIO_TRADUCCION,
  componerFeedbackDiario,
  interpretarFeedbackDiario,
} from '../lib/diario-feedback.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

// Caso normal: componer y leer devuelve cada parte en su lugar.
const normal = componerFeedbackDiario({
  traduccion: 'Hoy fue un buen día.',
  feedback: 'Bien escrito.',
  sugerencia: 'Sigue así.',
})
const leido = interpretarFeedbackDiario(normal)

comprobar(leido.traduccion === 'Hoy fue un buen día.', 'el ida y vuelta conserva la traducción')
comprobar(
  leido.retroalimentacion === 'Bien escrito.\n\nSigue así.',
  'el ida y vuelta conserva feedback y sugerencia',
)

// La traducción puede tener saltos de línea: el formato viejo la partía por
// '\n\n' y la rompía, el bloque con marcadores no.
const conSalto = componerFeedbackDiario({
  traduccion: 'primera línea\n\nsegunda línea',
  feedback: 'Bien.',
})
const leidoSalto = interpretarFeedbackDiario(conSalto)

comprobar(
  leidoSalto.traduccion === 'primera línea\n\nsegunda línea',
  'la traducción con salto de línea sobrevive intacta',
)
comprobar(leidoSalto.retroalimentacion === 'Bien.', 'el feedback tras un salto sobrevive')

// El copy ya no manda: si el feedback empieza con el prefijo histórico, queda
// como retroalimentación y no se confunde con una traducción.
const conPrefijo = componerFeedbackDiario({
  traduccion: '오늘 좋아요',
  feedback: 'Lo que hiciste bien fue el orden.',
})
const leidoPrefijo = interpretarFeedbackDiario(conPrefijo)

comprobar(leidoPrefijo.traduccion === '오늘 좋아요', 'la traducción no depende del copy')
comprobar(
  leidoPrefijo.retroalimentacion === 'Lo que hiciste bien fue el orden.',
  'el feedback con el prefijo viejo se conserva tal cual',
)
comprobar(
  !conPrefijo.includes('Lo que quisiste decir:'),
  'el formato nuevo no guarda el prefijo de copy',
)

// Los marcadores dentro de la traducción se sanean para no romper el bloque.
const conMarcador = componerFeedbackDiario({
  traduccion: `hola ${MARCADOR_INICIO_TRADUCCION} mundo`,
  feedback: 'Bien.',
})
const leidoMarcador = interpretarFeedbackDiario(conMarcador)

comprobar(
  leidoMarcador.traduccion === 'hola  mundo',
  'un marcador dentro de la traducción no rompe el bloque',
)
comprobar(leidoMarcador.retroalimentacion === 'Bien.', 'el feedback tras sanear sigue intacto')

// Compatibilidad con filas viejas: el prefijo histórico se sigue leyendo.
const historico = interpretarFeedbackDiario('Lo que quisiste decir: 오늘 좋아요\n\nBien.')

comprobar(
  historico.traduccion === '오늘 좋아요',
  'el formato histórico con prefijo se sigue leyendo',
)
comprobar(historico.retroalimentacion === 'Bien.', 'el feedback histórico se sigue leyendo')

const historicoSinPrefijo = interpretarFeedbackDiario('Solo feedback, sin traducción.')

comprobar(
  historicoSinPrefijo.traduccion === null &&
    historicoSinPrefijo.retroalimentacion === 'Solo feedback, sin traducción.',
  'el feedback sin prefijo queda como retroalimentación',
)

// Sin traducción no hay bloque.
const sinTraduccion = componerFeedbackDiario({ traduccion: null, feedback: 'Bien.' })

comprobar(
  !sinTraduccion.includes(MARCADOR_INICIO_TRADUCCION) &&
    interpretarFeedbackDiario(sinTraduccion).traduccion === null,
  'sin traducción no se guarda bloque',
)
comprobar(
  interpretarFeedbackDiario(null).traduccion === null &&
    interpretarFeedbackDiario(null).retroalimentacion === null,
  'el feedback nulo devuelve nulos',
)
comprobar(
  !MARCADOR_INICIO_TRADUCCION.includes('\n') && !MARCADOR_FIN_TRADUCCION.includes('\n'),
  'los marcadores son de una línea y no chocan con el separado de párrafos',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Diario: todas las comprobaciones pasaron')
