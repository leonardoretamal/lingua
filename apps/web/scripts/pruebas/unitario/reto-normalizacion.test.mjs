// Ramas del normalizador del reto que test:reto no ejercitaba: índice cero
// explícito, índices fuera de rango, puntajes como texto y rechazos.

import { normalizarResultadoReto } from '../../../lib/reto-normalizacion.ts'
import { comprobar, comprobarIgual, comprobarLanza, describir } from '../apoyo.mjs'

describir('Índices de las respuestas del reto')

const ceroExplicito = normalizarResultadoReto({
  oraciones: [
    { indice: 0, puntaje: 100, feedback: 'primera' },
    { indice: 1, puntaje: 50, feedback: 'segunda' },
  ],
})

comprobarIgual(
  ceroExplicito.oraciones[0]?.indice,
  1,
  'un índice 0 explícito se interpreta como base cero y pasa a 1',
)
comprobarIgual(ceroExplicito.oraciones[1]?.indice, 2, 'el segundo índice cero se convierte en 2')
comprobarIgual(
  ceroExplicito.oraciones[1]?.correcto,
  false,
  'un puntaje de 50 sin correcto explícito no aprueba',
)

const mezcla = normalizarResultadoReto({
  resultados: [
    { oracion: 0, correct: true },
    { oracion: 2, correct: true },
  ],
})

comprobarIgual(
  mezcla.oraciones[0]?.indice,
  1,
  'detectar un cero convierte toda la lista a base cero',
)
comprobarIgual(mezcla.oraciones[2]?.indice, 3, 'el índice 2 de la lista en base cero pasa a 3')

const sinIndice = normalizarResultadoReto({
  oraciones: [
    { puntaje: 100, feedback: 'a' },
    { puntaje: 20, feedback: 'b' },
  ],
})

comprobarIgual(sinIndice.oraciones[0]?.indice, 1, 'sin índice usa la posición 1')
comprobarIgual(sinIndice.oraciones[1]?.indice, 2, 'sin índice usa la posición 2')

const fueraDeRango = normalizarResultadoReto({
  oraciones: [{ indice: 6, puntaje: 90, feedback: 'fuera' }],
})

comprobar(
  fueraDeRango.oraciones.every((oracion) => oracion.puntaje === 0 && oracion.feedback === ''),
  'un índice mayor a 5 se descarta sin tocar las respuestas por defecto',
)
comprobarIgual(fueraDeRango.oraciones[4]?.indice, 5, 'el contrato conserva los índices 1 a 5')

describir('Puntajes del reto')

const puntajesTexto = normalizarResultadoReto({
  oraciones: [
    { indice: 1, puntaje: '85', feedback: '  con espacios  ' },
    { indice: 2, puntaje: '  ', feedback: 'vacío' },
    { indice: 3, puntaje: 'no es número', feedback: 7 },
  ],
})

comprobarIgual(puntajesTexto.oraciones[0]?.puntaje, 85, 'un puntaje de texto se convierte a número')
comprobarIgual(
  puntajesTexto.oraciones[0]?.feedback,
  'con espacios',
  'el feedback se recorta antes de guardarlo',
)
comprobarIgual(puntajesTexto.oraciones[1]?.puntaje, 0, 'un puntaje de solo espacios vale 0')
comprobarIgual(puntajesTexto.oraciones[2]?.puntaje, 0, 'un puntaje no numérico vale 0')
comprobarIgual(puntajesTexto.oraciones[2]?.feedback, '', 'un feedback que no es texto queda vacío')

const justo = normalizarResultadoReto({
  oraciones: [
    { indice: 1, puntaje: 60 },
    { indice: 2, puntaje: 59 },
  ],
})

comprobarIgual(justo.oraciones[0]?.correcto, true, 'sin correcto, el puntaje 60 aprueba')
comprobarIgual(justo.oraciones[1]?.correcto, false, 'sin correcto, el puntaje 59 no aprueba')

const correctoTexto = normalizarResultadoReto({
  oraciones: [{ indice: 1, puntaje: 50, correcto: 'true' }],
})

comprobarIgual(
  correctoTexto.oraciones[0]?.correcto,
  false,
  'un correcto en texto no se interpreta como booleano y manda el puntaje',
)

describir('Puntaje global y resumen')

const globalTexto = normalizarResultadoReto({
  oraciones: [{ indice: 1, puntaje: 90, feedback: 'ok' }],
  puntaje: '70',
})

comprobarIgual(globalTexto.puntaje, 70, 'el puntaje global de texto se convierte a número')

const promedio = normalizarResultadoReto({
  oraciones: [100, 80, 60, 40, 20].map((puntaje, posicion) => ({
    indice: posicion + 1,
    puntaje,
    feedback: 'ok',
  })),
  puntaje: '',
})

comprobarIgual(
  promedio.puntaje,
  60,
  'un puntaje global vacío cae al promedio simple de las cinco respuestas',
)

const resumenVacio = normalizarResultadoReto({
  oraciones: [{ indice: 1, puntaje: 100 }],
  resumen: '   ',
})

comprobarIgual(
  resumenVacio.resumen,
  'Puntaje total: 20 de 100.',
  'un resumen vacío se reemplaza por el puntaje total calculado',
)

describir('Rechazos del normalizador')

comprobarLanza(
  () => normalizarResultadoReto(42),
  'un valor que no es registro se rechaza',
  (error) => error instanceof Error && error.message.includes('formato esperado'),
)

comprobarLanza(
  () => normalizarResultadoReto('[1,2,3]'),
  'un arreglo JSON se rechaza porque el contrato espera un objeto',
  (error) => error instanceof Error && error.message.includes('formato esperado'),
)

comprobarLanza(
  () => normalizarResultadoReto('texto sin json'),
  'un texto sin JSON se rechaza con el mensaje propio del reto',
  (error) => error instanceof Error && error.message.includes('no contiene un objeto JSON'),
)
