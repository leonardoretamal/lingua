// Contrato del diario: solicitud, entrada compuesta y respuesta con resumen.

import {
  esquemaEntradaDiario,
  esquemaRespuestaDiario,
  esquemaSolicitudDiario,
} from '../../../lib/diario-esquemas.ts'
import { esquemaMensajeAclaracion } from '../../../lib/ia/esquemas.ts'
import { componerFeedbackDiario, interpretarFeedbackDiario } from '../../../lib/diario-feedback.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Solicitud del diario')

comprobar(
  esquemaSolicitudDiario.safeParse({ texto: '오늘은 카페에 갔어요.' }).success,
  'una frase diaria realista pasa el contrato',
)
comprobar(
  esquemaSolicitudDiario.safeParse({ texto: '가'.repeat(500) }).success,
  'una frase de 500 caracteres pasa justo en el límite',
)
comprobar(
  !esquemaSolicitudDiario.safeParse({ texto: '가'.repeat(501) }).success,
  'una frase de 501 caracteres se rechaza',
)
comprobar(
  !esquemaSolicitudDiario.safeParse({ texto: '   ' }).success,
  'una frase de solo espacios se rechaza',
)
comprobar(!esquemaSolicitudDiario.safeParse({ texto: '' }).success, 'una frase vacía se rechaza')

describir('Entrada compuesta desde el feedback')

const feedback = componerFeedbackDiario({
  feedback: 'Revisa la partícula de tema',
  traduccion: 'Hoy fui a la cafetería',
  sugerencia: 'Practica 은/는',
})
const interpretado = interpretarFeedbackDiario(feedback)
const entrada = {
  id: '00000000-0000-4000-8000-000000000000',
  contenido: '오늘은 카페에 갔어요.',
  correccion: '오늘은 카페에 갔어요.',
  retroalimentacion: interpretado.retroalimentacion,
  traduccion: interpretado.traduccion,
  puntaje: 90,
  aclaraciones: [],
  creadoEn: '2026-11-30T10:00:00.000Z',
}

comprobar(esquemaEntradaDiario.safeParse(entrada).success, 'la entrada compuesta pasa el contrato')
comprobarIgual(
  entrada.traduccion,
  'Hoy fui a la cafetería',
  'la traducción compuesta se recupera antes de validar',
)
comprobarIgual(
  entrada.retroalimentacion,
  'Revisa la partícula de tema\n\nPractica 은/는',
  'el feedback y la sugerencia vuelven juntos como retroalimentación',
)
comprobar(
  !esquemaEntradaDiario.safeParse({ ...entrada, puntaje: 90.5 }).success,
  'una entrada con puntaje decimal se rechaza',
)
comprobar(
  !esquemaEntradaDiario.safeParse({ ...entrada, id: 'no-es-uuid' }).success,
  'una entrada con id que no es UUID se rechaza',
)

describir('Respuesta del diario')

const resumen = {
  xpGanado: 10,
  xpTotal: 210,
  nivel: 2,
  racha: 4,
  tarjetasActualizadas: 0,
  logros: [],
}

comprobar(
  esquemaRespuestaDiario.safeParse({
    entrada,
    metadata: null,
    resumen,
    yaExistia: false,
  }).success,
  'la respuesta del diario con metadata y resumen pasa el contrato',
)
comprobar(
  esquemaRespuestaDiario.safeParse({
    entrada,
    metadata: { provider: 'nvidia', isFallback: true, latencyMs: 120, fallbackReason: 'timeout' },
    resumen: null,
    yaExistia: true,
  }).success,
  'la metadata del proveedor y el resumen nulo son válidos',
)
comprobar(
  !esquemaRespuestaDiario.safeParse({
    entrada,
    metadata: { provider: 'otro', isFallback: false, latencyMs: 1 },
    resumen: null,
    yaExistia: false,
  }).success,
  'un proveedor desconocido en la metadata se rechaza',
)
comprobar(
  !esquemaRespuestaDiario.safeParse({
    entrada,
    metadata: null,
    resumen: { ...resumen, logros: [{ slug: 'x' }] },
    yaExistia: false,
  }).success,
  'un logro sin nombre en el resumen se rechaza',
)

describir('Mensajes de aclaración')

comprobar(
  esquemaMensajeAclaracion.safeParse({
    rol: 'asistente',
    texto: 'Quise decir hola',
    creadoEn: '2026-11-30T10:00:00.000Z',
  }).success,
  'un mensaje de aclaración realista pasa el contrato',
)
comprobar(
  !esquemaMensajeAclaracion.safeParse({
    rol: 'sistema',
    texto: 'x',
    creadoEn: '2026-11-30T10:00:00.000Z',
  }).success,
  'un rol que no es usuario ni asistente se rechaza',
)
