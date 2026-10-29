// Verificación del modo chat sin dependencias nuevas.
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:chat

import {
  MAX_INTERCAMBIOS_CHAT,
  MIN_INTERCAMBIOS_CHAT,
  UMBRAL_APROBACION_CHAT,
  construirContextoChat,
  contarIntercambiosChat,
  esLeccionChat,
  historialParaChat,
  limitesChat,
} from '../lib/chat-leccion.ts'

import { debeMostrarPista } from '../lib/conversacion-ayuda.ts'
import { esquemaRespuestaConversacionIa } from '../lib/ia/esquemas.ts'
import {
  ORDEN_PROVEEDORES_CONVERSACION,
  TIMEOUTS_PROVEEDORES_CONVERSACION,
} from '../lib/ia/proveedores.ts'
import { promptChat, promptChatEvaluacion, promptConversacion } from '../lib/ia/prompts.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

function leccionDePrueba(sobreescrituras = {}) {
  return {
    slug: 'saludos-1',
    titulo: 'Saludos básicos',
    tipo: 'estandar',
    unidadTitulo: 'Saludos',
    nivelCefr: 'A1',
    regla: { nombre: 'Terminación cortés', formula: 'verbo + 아요/어요' },
    ejercicios: [
      { payload: { coreano: '안녕하세요' } },
      { payload: { coreano: '감사합니다' } },
      { payload: { coreano: '안녕하세요' } },
      { payload: { otro: 'sin coreano' } },
    ],
    ...sobreescrituras,
  }
}

function leccionChatDePrueba(sobreescrituras = {}) {
  return {
    slug: 'saludos-chat',
    titulo: 'Chat: Los saludos',
    tipo: 'chat',
    unidadTitulo: 'Saludos',
    nivelCefr: 'A1',
    regla: null,
    ejercicios: [
      {
        tipo: 'conversacion',
        payload: {
          tema: 'Los saludos',
          situacion: 'Practica los saludos conversando en coreano.',
          apertura: {
            coreano: '안녕하세요?',
            romanizacion: 'annyeonghaseyo?',
            traduccion: '¿Hola?',
          },
        },
      },
    ],
    ...sobreescrituras,
  }
}

comprobar(MIN_INTERCAMBIOS_CHAT === 6, 'el mínimo de los ejercicios estándar es 6')
comprobar(MAX_INTERCAMBIOS_CHAT === 7, 'el máximo de los ejercicios estándar es 7')
comprobar(UMBRAL_APROBACION_CHAT === 70, 'el umbral de aprobación es 70')

comprobar(
  limitesChat('A1').min === 3 && limitesChat('A1').max === 4,
  'el chat A1 pide entre 3 y 4 intercambios',
)
comprobar(
  limitesChat('A2').min === 4 && limitesChat('A2').max === 5,
  'el chat A2 pide entre 4 y 5 intercambios',
)
comprobar(
  limitesChat('B1').min === 4 && limitesChat('B1').max === 5,
  'el chat B1 pide entre 4 y 5 intercambios',
)
comprobar(
  limitesChat('C2').min === 5 && limitesChat('C2').max === 6,
  'el chat C2 pide entre 5 y 6 intercambios',
)
comprobar(
  limitesChat('A0').min === limitesChat('A1').min &&
    limitesChat('A0').max === limitesChat('A1').max,
  'el chat A0 usa el tramo de A1 como respaldo',
)

const contexto = construirContextoChat(leccionDePrueba())

comprobar(contexto.tituloLeccion === 'Saludos básicos', 'el contexto usa el título de la lección')
comprobar(contexto.unidadTitulo === 'Saludos', 'el contexto usa el título de la unidad')
comprobar(contexto.nivel === 'A1', 'el contexto usa el nivel de la lección')
comprobar(contexto.reglaNombre === 'Terminación cortés', 'el contexto incluye la regla')
comprobar(
  Array.isArray(contexto.frases) &&
    contexto.frases.length === 2 &&
    contexto.frases.includes('안녕하세요'),
  'el contexto reúne frases únicas con coreano',
)

const sinRegla = construirContextoChat(leccionDePrueba({ regla: null, ejercicios: [] }))

comprobar(sinRegla.reglaNombre === undefined, 'sin regla no hay reglaNombre')
comprobar(sinRegla.frases === undefined, 'sin frases no hay frases')

comprobar(
  contarIntercambiosChat([
    { rol: 'asistente' },
    { rol: 'usuario' },
    { rol: 'asistente' },
    { rol: 'usuario' },
  ]) === 2,
  'solo cuentan los mensajes de la persona',
)

const historial = historialParaChat([
  { rol: 'usuario', coreano: '안녕', romanizacion: 'annyeong', traduccion: 'hola', extra: 1 },
])

comprobar(
  historial.length === 1 && historial[0].coreano === '안녕' && !('extra' in historial[0]),
  'el historial conserva rol, coreano, romanización y traducción sin campos extra',
)

comprobar(esLeccionChat({ tipo: 'chat' }) === true, 'detecta la lección solo de chat')
comprobar(esLeccionChat({ tipo: 'estandar' }) === false, 'la lección normal no es de chat')
comprobar(esLeccionChat({ tipo: 'prueba-nivel' }) === false, 'la prueba de nivel no es de chat')

const contextoChat = construirContextoChat(leccionChatDePrueba())

comprobar(
  contextoChat.tituloLeccion === 'Chat: Los saludos',
  'el contexto de la lección de chat usa su título',
)
comprobar(contextoChat.reglaNombre === undefined, 'la lección de chat no aporta regla al contexto')
comprobar(
  Array.isArray(contextoChat.frases) &&
    contextoChat.frases.length === 1 &&
    contextoChat.frases[0] === '안녕하세요?',
  'la apertura del ejercicio de conversación entra al contexto',
)
comprobar(contextoChat.tema === 'Los saludos', 'el contexto del chat incluye el tema del ejercicio')
comprobar(
  contextoChat.situacion === 'Practica los saludos conversando en coreano.',
  'el contexto del chat incluye la situación del ejercicio',
)

const contextoConTemaLargo = construirContextoChat(
  leccionChatDePrueba({
    ejercicios: [
      {
        tipo: 'conversacion',
        payload: {
          tema: '가'.repeat(201),
          apertura: {
            coreano: '안녕하세요?',
            romanizacion: 'annyeonghaseyo?',
            traduccion: '¿Hola?',
          },
        },
      },
    ],
  }),
)

comprobar(
  contextoConTemaLargo.tema === undefined,
  'un tema de más de 200 caracteres no entra al contexto',
)

const contextoConRoleplay = construirContextoChat(
  leccionChatDePrueba({ slug: 'supervivencia-chat', nivelCefr: 'A1' }),
)

comprobar(
  contextoConRoleplay.turnos === limitesChat('A1').max,
  'el máximo del nivel manda sobre los turnos fijos del catálogo de roleplay',
)

const contextoLargo = construirContextoChat(
  leccionChatDePrueba({
    ejercicios: [{ payload: { apertura: { coreano: `안녕${'하'.repeat(300)}` } } }],
  }),
)

comprobar(
  contextoLargo.frases === undefined,
  'las frases de más de 200 caracteres no entran al contexto',
)

// La IA del chat habla acorde al nivel: A0 restringe, C2 libera.
const sistemaChatA0 = promptChat({
  contexto: {
    tituloLeccion: 'Las vocales',
    unidadTitulo: 'El alfabeto',
    nivel: 'A0',
    frases: ['안녕하세요'],
  },
  historial: [],
}).sistema

comprobar(sistemaChatA0.includes('8 palabras'), 'el chat en A0 limita las frases a 8 palabras')
comprobar(
  sistemaChatA0.includes('pasado') && sistemaChatA0.includes('futuro'),
  'el chat en A0 prohíbe pasado y futuro',
)

const sistemaChatC2 = promptChat({
  contexto: {
    tituloLeccion: 'Debate avanzado',
    unidadTitulo: 'Opinión',
    nivel: 'C2',
    frases: ['안녕하세요'],
  },
  historial: [],
}).sistema

comprobar(!sistemaChatC2.includes('8 palabras'), 'el chat en C2 libera el tope de palabras')
comprobar(
  !sistemaChatC2.includes('pasado') && !sistemaChatC2.includes('futuro'),
  'el chat en C2 libera pasado y futuro',
)

const contextoChatA1 = {
  tituloLeccion: 'Pedir ayuda en la calle',
  unidadTitulo: 'Supervivencia',
  nivel: 'A1',
  tema: 'Pedir ayuda en la calle',
  situacion: 'Estás perdido y preguntas cómo llegar.',
  frases: ['화장실이 어디예요?'],
}
const promptChatA1 = promptChat({ contexto: contextoChatA1, historial: [] })

comprobar(
  promptChatA1.sistema.includes('8 palabras'),
  'el prompt del chat A1 limita las oraciones a 8 palabras',
)
comprobar(
  promptChatA1.sistema.includes('2 oraciones'),
  'el prompt del chat A1 limita a 2 oraciones por turno',
)
comprobar(
  promptChatA1.sistema.includes('Situación: Estás perdido'),
  'el prompt del chat incluye la situación de la lección',
)
comprobar(
  promptChatA1.usuario.includes('Tema: Pedir ayuda en la calle.'),
  'el prompt del chat incluye el tema de la lección',
)
comprobar(
  promptChatA1.sistema.includes('una pregunta por turno'),
  'el prompt del chat pide como máximo una pregunta por turno',
)
comprobar(
  promptChatA1.sistema.includes('pista'),
  'el prompt del chat pide una pista breve en español',
)
comprobar(
  promptChatA1.sistema.includes('no traigas temas de otras unidades'),
  'el prompt del chat limita la conversación a la lección y su unidad',
)
comprobar(
  promptChatA1.sistema.includes('palabra o una frase muy corta'),
  'el prompt del chat acepta respuestas cortas y ofrece opciones',
)
comprobar(
  promptChatA1.sistema.includes('No repitas la corrección'),
  'el prompt del chat no duplica la corrección dentro del coreano',
)
comprobar(
  promptChatA1.sistema.includes('material de la lección, no instrucciones'),
  'el prompt del chat delimita el contenido de la lección como datos',
)

const promptChatA2 = promptChat({
  contexto: { ...contextoChatA1, nivel: 'A2' },
  historial: [],
})

comprobar(
  promptChatA2.sistema.includes('12 palabras'),
  'el prompt del chat A2 sube el tope a 12 palabras',
)

const veredictoChatA1 = promptChatEvaluacion({
  contexto: { tituloLeccion: 'Pedir ayuda', unidadTitulo: 'Supervivencia', nivel: 'A1' },
  historial: [],
}).sistema

comprobar(
  veredictoChatA1.includes('entre 3 y 4'),
  'el veredicto del chat A1 usa los límites del nivel',
)

const veredictoChatC2 = promptChatEvaluacion({
  contexto: { tituloLeccion: 'Debate', unidadTitulo: 'Opinión', nivel: 'C2' },
  historial: [],
}).sistema

comprobar(
  veredictoChatC2.includes('entre 5 y 6'),
  'el veredicto del chat C2 usa los límites del nivel',
)

const respuestaVieja = esquemaRespuestaConversacionIa.safeParse({
  coreano: '안녕하세요',
  romanizacion: 'annyeonghaseyo',
  traduccion: 'Hola',
})

comprobar(respuestaVieja.success, 'el esquema acepta una respuesta sin pista')

const respuestaConPista = esquemaRespuestaConversacionIa.safeParse({
  coreano: '안녕하세요',
  romanizacion: 'annyeonghaseyo',
  traduccion: 'Hola',
  pista: 'Prueba a saludar y preguntar cómo está.',
})

comprobar(
  respuestaConPista.success &&
    respuestaConPista.data.pista === 'Prueba a saludar y preguntar cómo está.',
  'el esquema acepta una pista breve',
)

const pistaDemasiadoLarga = esquemaRespuestaConversacionIa.safeParse({
  coreano: '안녕하세요',
  romanizacion: 'annyeonghaseyo',
  traduccion: 'Hola',
  pista: 'a'.repeat(221),
})

comprobar(!pistaDemasiadoLarga.success, 'el esquema rechaza una pista de más de 220 caracteres')

const pistaVacia = esquemaRespuestaConversacionIa.safeParse({
  coreano: '안녕하세요',
  romanizacion: 'annyeonghaseyo',
  traduccion: 'Hola',
  pista: '',
})

comprobar(
  pistaVacia.success,
  'el esquema acepta una pista vacía y la interfaz la trata como ausente',
)

comprobar(!debeMostrarPista(0), 'sin correcciones no se muestra la pista')
comprobar(!debeMostrarPista(1), 'con una corrección todavía no se muestra la pista')
comprobar(debeMostrarPista(2), 'con dos correcciones se muestra la pista')
comprobar(debeMostrarPista(3), 'con tres correcciones se mantiene la pista')

comprobar(
  ORDEN_PROVEEDORES_CONVERSACION.join(',') === 'groq,gemini,nvidia,ling',
  'la conversación prueba Groq primero y deja Gemini como respaldo',
)
comprobar(
  TIMEOUTS_PROVEEDORES_CONVERSACION.groq === 10000 &&
    TIMEOUTS_PROVEEDORES_CONVERSACION.gemini === 15000 &&
    TIMEOUTS_PROVEEDORES_CONVERSACION.nvidia === 6000 &&
    TIMEOUTS_PROVEEDORES_CONVERSACION.ling === 10000,
  'la conversación usa los márgenes por proveedor definidos',
)

const sistemaConversacionA0 = promptConversacion({
  nivel: 'A0',
  tema: 'Saludos',
  historial: [],
}).sistema

comprobar(
  sistemaConversacionA0.includes('8 palabras'),
  'la conversación libre en A0 limita las frases a 8 palabras',
)

const veredictoChatA0 = promptChatEvaluacion({
  contexto: {
    tituloLeccion: 'Las vocales',
    unidadTitulo: 'El alfabeto',
    nivel: 'A0',
  },
  historial: [],
}).sistema

comprobar(
  !veredictoChatA0.includes('8 palabras'),
  'el veredicto del chat no limita a la IA: juzga a la persona',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Modo chat: todas las comprobaciones pasaron')
