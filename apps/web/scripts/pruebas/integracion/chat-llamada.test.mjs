// Contratos de chat y llamada: solicitudes, evaluación y respuesta normalizada.

import {
  esquemaEvaluacionChatIa,
  esquemaEvaluacionLlamadaIa,
  esquemaResultadoChatIa,
  esquemaResultadoLlamadaIa,
  esquemaSolicitudChat,
  esquemaSolicitudLlamada,
  esquemaRespuestaChatEvaluacion,
  esquemaRespuestaConversacionIa,
  esquemaRespuestaLlamadaEvaluacion,
} from '../../../lib/ia/esquemas.ts'
import {
  normalizarEvaluacion,
  normalizarRespuestaConversacion,
} from '../../../lib/ia/normalizacion.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

const contextoChat = {
  leccionSlug: 'cafe-1',
  tituloLeccion: 'Pedir un café',
  unidadTitulo: 'Unidad 3',
  nivel: 'A1',
  tema: 'Pedir un café',
  situacion: 'Estás en una cafetería',
  frases: ['아메리카노 주세요'],
  rol: 'Barista',
  objetivo: 'Pedir una bebida',
  rubrica: ['Saludo', 'Pedido'],
  turnos: 3,
}

const mensaje = {
  rol: 'usuario',
  coreano: '아메리카노 주세요',
  traduccion: 'Un americano, por favor',
}

describir('Solicitud de chat')

comprobar(
  esquemaSolicitudChat.safeParse({ accion: 'iniciar', contexto: contextoChat }).success,
  'un chat iniciar con contexto completo pasa el contrato',
)
comprobar(
  esquemaSolicitudChat.safeParse({
    accion: 'responder',
    contexto: contextoChat,
    historial: Array.from({ length: 20 }, () => mensaje),
  }).success,
  'un chat responder con 20 mensajes pasa justo en el límite',
)
comprobar(
  !esquemaSolicitudChat.safeParse({
    accion: 'responder',
    contexto: contextoChat,
    historial: [],
  }).success,
  'un chat responder sin historial se rechaza',
)
comprobar(
  !esquemaSolicitudChat.safeParse({
    accion: 'responder',
    contexto: contextoChat,
    historial: Array.from({ length: 21 }, () => mensaje),
  }).success,
  'un historial de más de 20 mensajes se rechaza',
)
comprobar(
  !esquemaSolicitudChat.safeParse({
    accion: 'iniciar',
    contexto: { ...contextoChat, nivel: 'D1' },
  }).success,
  'un nivel CEFR inexistente se rechaza',
)
comprobar(
  !esquemaSolicitudChat.safeParse({
    accion: 'iniciar',
    contexto: { ...contextoChat, turnos: 8 },
  }).success,
  'más de 7 turnos se rechaza en chat',
)

describir('Solicitud de llamada')

const contextoLlamada = {
  leccionSlug: 'cafe-1',
  tituloLeccion: 'Pedir un café',
  unidadTitulo: 'Unidad 3',
  nivel: 'A1',
  tema: 'Pedir un café',
  frases: ['아메리카노 주세요'],
  turnos: 7,
}

comprobar(
  esquemaSolicitudLlamada.safeParse({ accion: 'iniciar', contexto: contextoLlamada }).success,
  'una llamada iniciar con 7 turnos pasa justo en el límite',
)
comprobar(
  !esquemaSolicitudLlamada.safeParse({
    accion: 'iniciar',
    contexto: { ...contextoLlamada, turnos: 2 },
  }).success,
  'menos de 3 turnos se rechaza en llamada',
)
comprobar(
  !esquemaSolicitudLlamada.safeParse({ accion: 'responder', contexto: contextoLlamada }).success,
  'una llamada responder sin historial se rechaza',
)
comprobar(
  !esquemaSolicitudLlamada.safeParse({
    accion: 'evaluar',
    contexto: { ...contextoLlamada, frases: Array.from({ length: 13 }, () => 'x') },
    historial: [mensaje],
  }).success,
  'más de 12 frases de apoyo se rechaza en llamada',
)

describir('Evaluación normalizada')

const evaluacion = normalizarEvaluacion({ score: '70', feedback: 'Buen intento', summary: 'Ok' })

comprobar(
  esquemaEvaluacionChatIa.safeParse(evaluacion).success,
  'la evaluación de chat pasa el contrato',
)
comprobar(
  esquemaEvaluacionLlamadaIa.safeParse(evaluacion).success,
  'la misma evaluación sirve para la llamada',
)

const decimal = normalizarEvaluacion({ score: 89.5, feedback: 'x' })

comprobar(
  !esquemaEvaluacionChatIa.safeParse(decimal).success,
  'una evaluación decimal no se normaliza y el contrato la rechaza',
)
comprobar(
  !esquemaEvaluacionChatIa.safeParse({ puntaje: 70, feedback: '' }).success,
  'una evaluación sin feedback se rechaza',
)

describir('Resultado del veredicto')

comprobar(
  esquemaResultadoChatIa.safeParse({
    aprobado: true,
    puntaje: 70,
    feedback: 'Aprobado',
  }).success,
  'el veredicto de chat aprobado en el umbral pasa el contrato',
)
comprobar(
  !esquemaResultadoChatIa.safeParse({
    aprobado: true,
    puntaje: 101,
    feedback: 'Aprobado',
  }).success,
  'un veredicto con puntaje mayor a 100 se rechaza',
)
comprobar(
  esquemaResultadoLlamadaIa.safeParse({
    aprobado: false,
    puntaje: 69,
    feedback: 'Reprobado',
    resumen: 'Faltó el saludo',
  }).success,
  'el veredicto de llamada reprobado pasa el contrato',
)

describir('Respuesta del asistente normalizada')

const respuesta = normalizarRespuestaConversacion(
  `\`\`\`json\n{"coreano":"네, 주문하세요","romanizacion":"ne, jumunhaseyo","traduccion":"Sí, ordene","pista":"${'a'.repeat(300)}"}\n\`\`\``,
)
const respuestaParseada = esquemaRespuestaConversacionIa.safeParse(respuesta)

comprobar(respuestaParseada.success, 'la respuesta normalizada pasa el contrato de conversación')
comprobarIgual(
  respuestaParseada.success ? respuestaParseada.data.pista?.length : 0,
  220,
  'la normalización recorta la pista al tope del contrato',
)
comprobar(
  !esquemaRespuestaConversacionIa.safeParse(
    normalizarRespuestaConversacion({ romanizacion: 'annyeong' }),
  ).success,
  'una respuesta sin coreano se rechaza',
)

describir('Verificación de cierre')

comprobar(
  !esquemaSolicitudChat.safeParse({
    accion: 'iniciar',
    contexto: { ...contextoChat, leccionSlug: '' },
  }).success,
  'el contexto de chat exige leccionSlug para poder emitir la verificación',
)
comprobar(
  !esquemaSolicitudLlamada.safeParse({
    accion: 'evaluar',
    contexto: { ...contextoLlamada, leccionSlug: '' },
    historial: [mensaje],
  }).success,
  'el contexto de llamada exige leccionSlug',
)
comprobar(
  !esquemaRespuestaChatEvaluacion.safeParse({
    resultado: { aprobado: true, puntaje: 80, feedback: 'Bien' },
    metadata: { provider: 'nvidia', isFallback: false, latencyMs: 10 },
  }).success,
  'la evaluación de chat sin verificación se rechaza',
)
comprobar(
  esquemaRespuestaLlamadaEvaluacion.safeParse({
    resultado: { aprobado: true, puntaje: 80, feedback: 'Bien' },
    metadata: { provider: 'nvidia', isFallback: false, latencyMs: 10 },
    verificacion: '00000000-0000-4000-8000-000000000001',
  }).success,
  'la evaluación de llamada con verificación válida pasa el contrato',
)
