// Verificación del modo llamada sin dependencias nuevas.
// Se ejecuta con la eliminación de tipos de Node:
//
//   pnpm --filter @lingua/web test:llamada

import {
  MAX_INTERCAMBIOS_LLAMADA,
  MIN_INTERCAMBIOS_LLAMADA,
  UMBRAL_APROBACION_LLAMADA,
  construirContextoLlamadaLeccion,
  contarIntercambiosLlamada,
  esLeccionLlamada,
  historialParaLlamada,
} from '../lib/llamada-leccion.ts'
import { describirFaseLlamada } from '../lib/llamada-fase.ts'
import { promptLlamada, promptLlamadaEvaluacion, promptLlamadaLeccion } from '../lib/ia/prompts.ts'

let fallos = 0

function comprobar(condicion, mensaje) {
  if (!condicion) {
    fallos += 1
    console.log(`FALLA: ${mensaje}`)
  } else {
    console.log(`OK    ${mensaje}`)
  }
}

function leccionLlamadaDePrueba(sobreescrituras = {}) {
  return {
    slug: 'saludos-llamada',
    titulo: 'Llamada: Los saludos',
    tipo: 'llamada',
    unidadTitulo: 'Saludos',
    nivelCefr: 'A1',
    regla: null,
    ejercicios: [
      {
        tipo: 'llamada',
        payload: {
          tema: 'Los saludos',
          situacion: 'Practica los saludos hablando en voz alta.',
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

comprobar(MIN_INTERCAMBIOS_LLAMADA === 5, 'el mínimo de intercambios es 5')
comprobar(MAX_INTERCAMBIOS_LLAMADA === 10, 'el máximo de intercambios es 10')
comprobar(UMBRAL_APROBACION_LLAMADA === 70, 'el umbral de aprobación es 70')

comprobar(esLeccionLlamada({ tipo: 'llamada' }) === true, 'detecta la lección solo de llamada')
comprobar(esLeccionLlamada({ tipo: 'estandar' }) === false, 'la lección normal no es de llamada')
comprobar(
  esLeccionLlamada({ tipo: 'prueba-nivel' }) === false,
  'la prueba de nivel no es de llamada',
)

comprobar(
  contarIntercambiosLlamada([
    { rol: 'asistente' },
    { rol: 'usuario' },
    { rol: 'asistente' },
    { rol: 'usuario' },
  ]) === 2,
  'solo cuentan los mensajes de la persona',
)

const historial = historialParaLlamada([
  { rol: 'usuario', coreano: '안녕', romanizacion: 'annyeong', traduccion: 'hola', extra: 1 },
])

comprobar(
  historial.length === 1 && historial[0].coreano === '안녕' && !('extra' in historial[0]),
  'el historial conserva rol, coreano, romanización y traducción sin campos extra',
)

const contexto = construirContextoLlamadaLeccion(leccionLlamadaDePrueba())

comprobar(contexto.tema === 'Los saludos', 'el contexto usa el tema del ejercicio de llamada')
comprobar(
  contexto.situacion === 'Practica los saludos hablando en voz alta.',
  'el contexto usa la situación del ejercicio',
)
comprobar(contexto.tituloLeccion === 'Llamada: Los saludos', 'el contexto usa el título')
comprobar(contexto.unidadTitulo === 'Saludos', 'el contexto usa la unidad')
comprobar(contexto.nivel === 'A1', 'el contexto usa el nivel')
comprobar(
  Array.isArray(contexto.frases) &&
    contexto.frases.length === 1 &&
    contexto.frases[0] === '안녕하세요?',
  'la apertura del ejercicio de llamada entra al contexto',
)

const sinTema = construirContextoLlamadaLeccion(
  leccionLlamadaDePrueba({
    titulo: 'Llamada sin tema',
    ejercicios: [
      {
        tipo: 'llamada',
        payload: {
          tema: '   ',
          apertura: { coreano: '안녕', romanizacion: 'annyeong', traduccion: 'hola' },
        },
      },
    ],
  }),
)

comprobar(sinTema.tema === 'Llamada sin tema', 'sin tema válido se usa el título de la lección')
comprobar(sinTema.situacion === undefined, 'sin situación no hay situación')

const contextoLargo = construirContextoLlamadaLeccion(
  leccionLlamadaDePrueba({
    ejercicios: [
      {
        tipo: 'llamada',
        payload: {
          tema: 'Largo',
          apertura: { coreano: `안녕${'하'.repeat(300)}`, romanizacion: 'x', traduccion: 'y' },
        },
      },
    ],
  }),
)

comprobar(
  contextoLargo.frases === undefined,
  'las frases de más de 200 caracteres no entran al contexto',
)

comprobar(
  describirFaseLlamada('escuchando') === 'Escuchando...',
  'la fase de escucha tiene su texto',
)
comprobar(describirFaseLlamada('pensando') === 'Pensando...', 'la fase de espera tiene su texto')
comprobar(describirFaseLlamada('hablando') === 'Hablando...', 'la fase de voz tiene su texto')

// La IA de la llamada habla acorde al nivel: A0 restringe, C2 libera.
const sistemaLlamadaA0 = promptLlamadaLeccion({
  contexto: {
    tituloLeccion: 'Llamada: Las vocales',
    unidadTitulo: 'El alfabeto',
    nivel: 'A0',
    tema: 'Las vocales',
    frases: ['안녕하세요?'],
  },
  historial: [],
}).sistema

comprobar(
  sistemaLlamadaA0.includes('8 palabras'),
  'la llamada en A0 limita las frases a 8 palabras',
)
comprobar(
  sistemaLlamadaA0.includes('pasado') && sistemaLlamadaA0.includes('futuro'),
  'la llamada en A0 prohíbe pasado y futuro',
)

const sistemaLlamadaC2 = promptLlamadaLeccion({
  contexto: {
    tituloLeccion: 'Llamada: Debate avanzado',
    unidadTitulo: 'Opinión',
    nivel: 'C2',
    tema: 'Debate avanzado',
    frases: ['안녕하세요?'],
  },
  historial: [],
}).sistema

comprobar(!sistemaLlamadaC2.includes('8 palabras'), 'la llamada en C2 libera el tope de palabras')
comprobar(
  !sistemaLlamadaC2.includes('pasado') && !sistemaLlamadaC2.includes('futuro'),
  'la llamada en C2 libera pasado y futuro',
)

const sistemaLlamadaLibreA0 = promptLlamada({
  nivel: 'A0',
  tema: 'Saludos',
  historial: [],
  contexto: {
    cursoTitulo: 'Introducción',
    nivelCefr: 'A0',
    unidadTitulo: 'El alfabeto',
    leccionTitulo: 'Las vocales',
    temas: ['Las vocales'],
  },
}).sistema

comprobar(
  sistemaLlamadaLibreA0.includes('8 palabras'),
  'la llamada libre en A0 limita las frases a 8 palabras',
)

const veredictoLlamadaA0 = promptLlamadaEvaluacion({
  contexto: {
    tituloLeccion: 'Llamada: Las vocales',
    unidadTitulo: 'El alfabeto',
    nivel: 'A0',
    tema: 'Las vocales',
  },
  historial: [],
}).sistema

comprobar(
  !veredictoLlamadaA0.includes('8 palabras'),
  'el veredicto de la llamada no limita a la IA: juzga a la persona',
)

if (fallos > 0) {
  console.log(`${fallos} comprobaciones fallaron`)
  process.exit(1)
}

console.log('Modo llamada: todas las comprobaciones pasaron')
