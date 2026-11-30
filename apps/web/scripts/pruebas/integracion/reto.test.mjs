// Contrato del reto semanal: envío, normalización del proveedor y respuesta.

import { esquemaResultadoRetoIa } from '../../../lib/ia/esquemas.ts'
import {
  esquemaRespuestaEnvioReto,
  esquemaRespuestaReto,
  esquemaReto,
  esquemaSolicitudReto,
} from '../../../lib/reto-esquemas.ts'
import { normalizarResultadoReto } from '../../../lib/reto-normalizacion.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Solicitud del reto')

const respuestas = ['먹어요', '가요', '해요', '와요', '봐요']

comprobar(
  esquemaSolicitudReto.safeParse({ oraciones: respuestas }).success,
  'cinco respuestas realistas pasan el contrato',
)
comprobar(
  esquemaSolicitudReto.safeParse({
    oraciones: Array.from(
      { length: 5 },
      (_, indice) => `${String(indice).padStart(3, '0')}${'가'.repeat(197)}`,
    ),
  }).success,
  'cinco respuestas distintas de 200 caracteres pasan justo en el límite',
)
comprobar(
  !esquemaSolicitudReto.safeParse({ oraciones: respuestas.map(() => '먹어요') }).success,
  'cinco respuestas repetidas se rechazan',
)
comprobar(
  !esquemaSolicitudReto.safeParse({ oraciones: respuestas.slice(0, 4) }).success,
  'cuatro respuestas se rechazan porque el reto exige cinco',
)
comprobar(
  !esquemaSolicitudReto.safeParse({ oraciones: [...respuestas, '먹어요'] }).success,
  'seis respuestas se rechazan porque el reto exige cinco',
)
comprobar(
  !esquemaSolicitudReto.safeParse({ oraciones: [respuestas[0], '   ', ...respuestas.slice(2)] })
    .success,
  'una respuesta de solo espacios se rechaza',
)

describir('Normalización del proveedor y contrato del resultado')

const normalizado = normalizarResultadoReto({
  resultados: [
    { oracion: 0, correct: true, feedback: 'Bien' },
    { oracion: 1, correct: false, feedback: 'Revisa la partícula' },
    { oracion: 2, correct: true, feedback: 'Bien' },
    { oracion: 3, correct: true, feedback: 'Bien' },
    { oracion: 4, correct: false, feedback: 'Falta la terminación' },
  ],
  resumen: 'Buen intento',
  puntaje: 120,
})

const resultado = esquemaResultadoRetoIa.safeParse(normalizado)

comprobar(resultado.success, 'el resultado normalizado de Groq pasa el contrato del reto')
comprobarIgual(
  normalizado.puntaje,
  100,
  'el puntaje global fuera de rango se acota antes de validar',
)
comprobarIgual(
  resultado.success ? resultado.data.oraciones.length : 0,
  5,
  'el contrato recibe exactamente cinco respuestas',
)
comprobar(
  !esquemaResultadoRetoIa.safeParse({
    oraciones: normalizado.oraciones.slice(0, 4),
    resumen: 'x',
    puntaje: 50,
  }).success,
  'un resultado con cuatro respuestas se rechaza',
)
comprobar(
  !esquemaResultadoRetoIa.safeParse({ ...normalizado, puntaje: -1 }).success,
  'un resultado con puntaje negativo se rechaza',
)

describir('Reto guardado')

const reto = {
  semana: '2026-W48',
  estado: 'completado',
  reglaNombre: 'Partículas de tema',
  reglaFormula: '은/는',
  formato: 'oraciones',
  consigna: 'Escribe 5 oraciones que usen esta regla',
  oraciones: normalizado.oraciones.map((oracion) => ({
    texto: '저는 학생이에요',
    correcto: oracion.correcto,
    puntaje: oracion.puntaje,
    feedback: oracion.feedback,
  })),
  puntaje: 80,
  resumen: 'Buen trabajo',
}

comprobar(esquemaReto.safeParse(reto).success, 'un reto guardado realista pasa el contrato')
comprobar(
  esquemaReto.safeParse({ ...reto, formato: 'palabras', puntaje: null, resumen: null }).success,
  'un reto pendiente acepta puntaje y resumen nulos',
)
comprobar(
  !esquemaReto.safeParse({ ...reto, formato: 'textos' }).success,
  'un formato de reto que no existe se rechaza',
)
comprobar(
  !esquemaReto.safeParse({ ...reto, estado: 'en curso' }).success,
  'un estado de reto que no existe se rechaza',
)
comprobar(
  !esquemaReto.safeParse({ ...reto, puntaje: 80.5 }).success,
  'un reto con puntaje decimal se rechaza',
)

describir('Respuesta del reto')

const resumen = {
  xpGanado: 20,
  xpTotal: 500,
  nivel: 3,
  racha: 5,
  tarjetasActualizadas: 0,
  logros: [],
}

comprobar(esquemaRespuestaReto.safeParse({ reto: null }).success, 'una semana sin reto es válida')
comprobar(
  esquemaRespuestaEnvioReto.safeParse({ reto, metadata: null, resumen }).success,
  'la respuesta de envío con reto, metadata y resumen pasa el contrato',
)
comprobar(
  !esquemaRespuestaEnvioReto.safeParse({
    reto,
    metadata: { provider: 'nvidia', isFallback: false, latencyMs: 0, fallbackReason: 7 },
    resumen,
  }).success,
  'una metadata con motivo de respaldo no textual se rechaza',
)
comprobar(
  !esquemaRespuestaEnvioReto.safeParse({
    reto,
    metadata: null,
    resumen: { ...resumen, tarjetasActualizadas: undefined },
  }).success,
  'un resumen sin tarjetas actualizadas se rechaza',
)
