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
  historialParaChat,
} from '../lib/chat-leccion.ts'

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

comprobar(MIN_INTERCAMBIOS_CHAT === 4, 'el mínimo de intercambios es 4')
comprobar(MAX_INTERCAMBIOS_CHAT === 5, 'el máximo de intercambios es 5')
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

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Modo chat: todas las comprobaciones pasaron')
