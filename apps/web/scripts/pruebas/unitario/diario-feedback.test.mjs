// Formato del feedback del diario: composición, marcadores y formato histórico.

import {
  MARCADOR_FIN_TRADUCCION,
  MARCADOR_INICIO_TRADUCCION,
  componerFeedbackDiario,
  interpretarFeedbackDiario,
} from '../../../lib/diario-feedback.ts'
import { comprobarIgual, describir } from '../apoyo.mjs'

describir('Composición del feedback del diario')

comprobarIgual(
  componerFeedbackDiario({ feedback: 'Bien', traduccion: null, sugerencia: null }),
  'Bien',
  'sin traducción ni sugerencia queda solo el feedback',
)
comprobarIgual(
  componerFeedbackDiario({ feedback: 'Bien', sugerencia: 'Sigue así' }),
  'Bien\n\nSigue así',
  'la sugerencia se separa del feedback con una línea en blanco',
)
comprobarIgual(
  componerFeedbackDiario({ feedback: 'Bien', traduccion: 'Lo que quisiste decir' }),
  `${MARCADOR_INICIO_TRADUCCION}\nLo que quisiste decir\n${MARCADOR_FIN_TRADUCCION}\n\nBien`,
  'la traducción viaja entre marcadores antes del feedback',
)
comprobarIgual(
  componerFeedbackDiario({ feedback: '', traduccion: 'Hola' }),
  `${MARCADOR_INICIO_TRADUCCION}\nHola\n${MARCADOR_FIN_TRADUCCION}`,
  'sin feedback queda solo el bloque de traducción',
)
comprobarIgual(
  componerFeedbackDiario({ feedback: '', traduccion: null }),
  '',
  'sin feedback ni traducción el resultado queda vacío',
)
comprobarIgual(
  componerFeedbackDiario({
    feedback: 'Bien',
    traduccion: `Ho${MARCADOR_INICIO_TRADUCCION}la${MARCADOR_FIN_TRADUCCION}`,
  }),
  `${MARCADOR_INICIO_TRADUCCION}\nHola\n${MARCADOR_FIN_TRADUCCION}\n\nBien`,
  'los marcadores dentro de la traducción se eliminan para no romper el formato',
)

describir('Interpretación del feedback del diario')

comprobarIgual(
  interpretarFeedbackDiario(null),
  { retroalimentacion: null, traduccion: null },
  'un feedback nulo no tiene nada que interpretar',
)
comprobarIgual(
  interpretarFeedbackDiario(''),
  { retroalimentacion: null, traduccion: null },
  'un feedback vacío no tiene nada que interpretar',
)
comprobarIgual(
  interpretarFeedbackDiario('Bien'),
  { retroalimentacion: 'Bien', traduccion: null },
  'un feedback sin formato se devuelve como retroalimentación',
)

describir('Formato histórico del diario')

comprobarIgual(
  interpretarFeedbackDiario('Lo que quisiste decir: hola\n\nBien'),
  { retroalimentacion: 'Bien', traduccion: 'hola' },
  'lee el prefijo histórico y separa la traducción del resto',
)
comprobarIgual(
  interpretarFeedbackDiario('Lo que quisiste decir: hola'),
  { retroalimentacion: null, traduccion: 'hola' },
  'el prefijo histórico sin resto deja la retroalimentación en null',
)
comprobarIgual(
  interpretarFeedbackDiario('Lo que quisiste decir: \n\nBien'),
  { retroalimentacion: 'Bien', traduccion: null },
  'una traducción histórica vacía queda en null sin perder el resto',
)
comprobarIgual(
  interpretarFeedbackDiario('Lo que quisiste decir: '),
  { retroalimentacion: null, traduccion: null },
  'un prefijo histórico vacío no inventa contenido',
)

describir('Marcadores incompletos')

comprobarIgual(
  interpretarFeedbackDiario(`${MARCADOR_INICIO_TRADUCCION}\nHola`),
  { retroalimentacion: `${MARCADOR_INICIO_TRADUCCION}\nHola`, traduccion: null },
  'sin marcador de cierre se devuelve el texto completo como retroalimentación',
)
comprobarIgual(
  interpretarFeedbackDiario(`${MARCADOR_INICIO_TRADUCCION}\n\n${MARCADOR_FIN_TRADUCCION}\n\nBien`),
  { retroalimentacion: 'Bien', traduccion: null },
  'un bloque de traducción vacío queda en null',
)
comprobarIgual(
  interpretarFeedbackDiario(`${MARCADOR_INICIO_TRADUCCION}\nHola\n${MARCADOR_FIN_TRADUCCION}`),
  { retroalimentacion: null, traduccion: 'Hola' },
  'un bloque de traducción sin resto deja la retroalimentación en null',
)

const ida = componerFeedbackDiario({
  feedback: 'Revisa el batchim',
  traduccion: 'Quise decir hola',
})

comprobarIgual(
  interpretarFeedbackDiario(ida),
  { retroalimentacion: 'Revisa el batchim', traduccion: 'Quise decir hola' },
  'componer e interpretar conservan el contenido original',
)
