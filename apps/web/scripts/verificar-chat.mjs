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
} from '../lib/chat-leccion.ts'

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

comprobar(MIN_INTERCAMBIOS_CHAT === 6, 'el mínimo de intercambios es 6')
comprobar(MAX_INTERCAMBIOS_CHAT === 7, 'el máximo de intercambios es 7')
comprobar(UMBRAL_APROBACION_CHAT === 70, 'el umbral de aprobación es 70')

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
