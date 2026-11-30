// Ramas de la normalización de IA que test:ia no ejercitaba: corrección
// completa, contenedores alternativos y rechazos de la evaluación.

import {
  FEEDBACK_CORRECCION_NEUTRO,
  extraerJson,
  normalizarEvaluacion,
  normalizarRespuestaConversacion,
  normalizarResultadoCorreccion,
} from '../../../lib/ia/normalizacion.ts'
import { comprobarIgual, describir } from '../apoyo.mjs'

describir('Resultado de corrección')

comprobarIgual(
  normalizarResultadoCorreccion(
    '```json\n{"score":"85","feedback":"Bien","correction":"고쳐요"}\n```',
  ),
  { isCorrect: true, score: 85, feedback: 'Bien', correction: '고쳐요' },
  'un string con fences se parsea y el puntaje de texto se convierte a número',
)

comprobarIgual(
  normalizarResultadoCorreccion({ puntuacion: '69,5', correcto: 'no', correccion: '고쳐요' }),
  {
    isCorrect: false,
    score: 70,
    feedback: FEEDBACK_CORRECCION_NEUTRO,
    correction: '고쳐요',
  },
  'acepta coma decimal, booleano en español y rellena el feedback neutro',
)

comprobarIgual(
  normalizarResultadoCorreccion({ score: -10, feedback: 'bajo' }),
  { isCorrect: false, score: 0, feedback: 'bajo', correction: '' },
  'un puntaje negativo se acota a 0 y no aprueba',
)

comprobarIgual(
  normalizarResultadoCorreccion({ score: 150, feedback: 'alto' }),
  { isCorrect: true, score: 100, feedback: 'alto', correction: '' },
  'un puntaje mayor a 100 se acota a 100 y aprueba',
)

comprobarIgual(
  normalizarResultadoCorreccion({ correcto: false }),
  { isCorrect: false, score: 0, feedback: FEEDBACK_CORRECCION_NEUTRO, correction: '' },
  'sin puntaje, un correcto falso da puntaje 0',
)

comprobarIgual(
  normalizarResultadoCorreccion({ feedback: 'sin puntaje' }),
  { isCorrect: true, score: 100, feedback: 'sin puntaje', correction: '' },
  'sin puntaje ni correcto se asume aprobado con 100, igual que antes',
)

comprobarIgual(
  normalizarResultadoCorreccion({ score: 'texto', isCorrect: 'sí' }),
  { isCorrect: true, score: 100, feedback: FEEDBACK_CORRECCION_NEUTRO, correction: '' },
  'un score ilegible y un sí explícito dan 100 aprobado',
)

comprobarIgual(
  normalizarResultadoCorreccion({ puntaje: '60' }),
  { isCorrect: true, score: 60, feedback: FEEDBACK_CORRECCION_NEUTRO, correction: '' },
  'el puntaje 60 justo aprueba por el umbral',
)

comprobarIgual(
  normalizarResultadoCorreccion({
    score: 80,
    feedback: '  bien  ',
    correction: '  고쳐요  ',
    explicación: '  por qué  ',
    regla: '  은/는  ',
    pista: '  mira  ',
  }),
  {
    isCorrect: true,
    score: 80,
    feedback: 'bien',
    correction: '고쳐요',
    explanation: 'por qué',
    grammarRuleApplied: '은/는',
    nextHint: 'mira',
  },
  'recorta los opcionales y acepta las claves en español',
)

comprobarIgual(
  normalizarResultadoCorreccion({ score: 80, explanation: '   ', nextHint: '' }),
  { isCorrect: true, score: 80, feedback: FEEDBACK_CORRECCION_NEUTRO, correction: '' },
  'un opcional vacío no se agrega al resultado',
)

comprobarIgual(
  normalizarResultadoCorreccion('sin json'),
  'sin json',
  'un texto que no es JSON se devuelve sin cambios para que el esquema decida',
)
comprobarIgual(
  normalizarResultadoCorreccion(['no', 'es', 'registro']),
  ['no', 'es', 'registro'],
  'un arreglo no se normaliza como si fuera un registro',
)

describir('Extracción de JSON')

comprobarIgual(
  extraerJson('antes {no es json} después'),
  'antes {no es json} después',
  'si el recorte tampoco es JSON devuelve el texto original',
)

describir('Respuesta de conversación')

comprobarIgual(
  normalizarRespuestaConversacion({
    data: { texto: '안녕', translation: 'hola', hint: 'di hola' },
  }),
  { coreano: '안녕', traduccion: 'hola', pista: 'di hola' },
  'desenvuelve data y acepta la variante texto, translation y hint',
)

comprobarIgual(
  normalizarRespuestaConversacion({
    respuesta: { korean: '네', espanol: 'sí', correction: '네.' },
  }),
  { coreano: '네', traduccion: 'sí', correccion: '네.' },
  'desenvuelve respuesta y conserva la corrección',
)

comprobarIgual(
  normalizarRespuestaConversacion({ coreano: '  안녕  ', romanizacion: '   ', traduccion: '  ' }),
  { coreano: '안녕' },
  'recorta el coreano y omite los campos que quedan vacíos',
)

const pistaLimite = normalizarRespuestaConversacion({ coreano: '안녕', pista: 'a'.repeat(221) })

comprobarIgual(
  pistaLimite.pista.length,
  220,
  'una pista de 221 caracteres se recorta al límite de 220',
)

describir('Evaluación de chat y llamada')

comprobarIgual(
  normalizarEvaluacion({ puntaje: '70', retroalimentacion: '  bien  ', summary: 'ok' }),
  { puntaje: 70, feedback: 'bien', resumen: 'ok' },
  'acepta puntaje de texto, feedback en español y summary',
)

comprobarIgual(
  normalizarEvaluacion({ respuesta: { puntuacion: 0, feedback: 'x' } }),
  { puntaje: 0, feedback: 'x' },
  'desenvuelve respuesta y acepta el puntaje 0',
)

const decimal = { resultado: { score: 89.5, feedback: 'x' } }

comprobarIgual(
  normalizarEvaluacion(decimal),
  decimal,
  'un puntaje decimal no se redondea y se devuelve sin cambios',
)

const feedbackVacio = { score: 100, feedback: '   ' }

comprobarIgual(
  normalizarEvaluacion(feedbackVacio),
  feedbackVacio,
  'un feedback vacío no se completa y se devuelve sin cambios',
)

comprobarIgual(
  normalizarEvaluacion('```json\n{"score":70,"feedback":"ok"}\n```'),
  { puntaje: 70, feedback: 'ok' },
  'parsea una evaluación envuelta en un bloque de código',
)
