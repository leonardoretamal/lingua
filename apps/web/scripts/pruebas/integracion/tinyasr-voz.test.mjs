// Integracion del reconocimiento en vivo: eventos de TinyASR, normalizacion,
// romanizacion revisada, comparacion de pronunciacion y audio de revision.

import { normalizarTranscripcion } from '../../../lib/ia/audio.ts'
import { compararPronunciacion } from '../../../lib/voz/comparacion.ts'
import { crearDetectorSilencio } from '../../../lib/voz/deteccion-silencio.ts'
import {
  crearBlobWavRevision,
  leerMuestrasWav,
  nombreArchivoRevision,
} from '../../../lib/voz/revision-audio.ts'
import { romanizar, tieneHangul } from '../../../lib/voz/romanizacion.ts'
import { TINYASR, esTinyAsrCompatible } from '../../../lib/voz/tinyasr/modelos.ts'
import {
  aplicarEventos,
  crearEstadoReconocimiento,
  leerTextoReconocimiento,
  normalizarEventos,
} from '../../../lib/voz/tinyasr/protocolo.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Flujo completo de una frase reconocida en el dispositivo')

let estado = crearEstadoReconocimiento()
estado = aplicarEventos(
  estado,
  normalizarEventos([
    { type: 'commit', words: [{ text: '안녕', start: 0, end: 0.4 }] },
    {
      type: 'partial',
      open: [{ text: '하세요', start: 0.4, end: 1 }],
      tail: [],
    },
  ]),
)

const enVivo = leerTextoReconocimiento(estado)
comprobarIgual(enVivo.final, '안녕', 'la parte confirmada ya es estable')
comprobarIgual(enVivo.completo, '안녕 하세요', 'la parte parcial se muestra mientras se habla')
comprobarIgual(
  romanizar(enVivo.completo),
  'annyeong haseyo',
  'la romanizacion en vivo acompaña al hangul',
)

estado = aplicarEventos(
  estado,
  normalizarEventos([{ type: 'commit', words: [{ text: '하세요', start: 0.4, end: 1 }] }]),
)
const textoFinal = normalizarTranscripcion(leerTextoReconocimiento(estado).final)
comprobarIgual(
  textoFinal,
  '안녕 하세요',
  'al cerrar la sesion queda la transcripcion final normalizada',
)
comprobarIgual(romanizar(textoFinal), 'annyeong haseyo', 'el estilo coincide con el de la app')

const comparacion = compararPronunciacion('안녕하세요', textoFinal)
comprobar(comparacion.correcto, 'la transcripcion final alimenta el puntaje de pronunciacion')
comprobar(comparacion.puntaje >= 80, 'una frase exacta obtiene puntaje alto de pronunciacion')

const comparacionConError = compararPronunciacion('안녕하세요', '안녕하시요')
comprobar(
  comparacionConError.puntaje < 100 && comparacionConError.puntaje >= 70,
  'un error de vocal baja el puntaje y sigue usando el mismo comparador',
)

comprobarIgual(
  normalizarTranscripcion('  안녕   하세요 \n'),
  '안녕 하세요',
  'normalizarTranscripcion conserva el criterio de siempre',
)
comprobar(tieneHangul(textoFinal), 'el texto final se reconoce como hangul antes de romanizar')

describir('Modelo fijado y fallback del navegador')

comprobar(
  TINYASR.archivos.coreano.sha256.length === 64 && TINYASR.archivos.vad.sha256.length === 64,
  'modelo y VAD viajan con huella SHA-256 fijada',
)
comprobar(
  TINYASR.baseModelos.startsWith('https://huggingface.co/TelegramMessenger/TinyASR/resolve/'),
  'la URL base del modelo es la oficial fijada por commit',
)

const entornoBase = {
  navegador: true,
  webAssembly: true,
  audioWorklet: true,
  audioContext: true,
  cacheStorage: true,
  cryptoSubtle: true,
  decompressionStream: true,
  webWorker: true,
  getUserMedia: true,
  fetch: true,
}
comprobar(
  esTinyAsrCompatible(entornoBase) &&
    !esTinyAsrCompatible({ ...entornoBase, webAssembly: false }) &&
    !esTinyAsrCompatible({ ...entornoBase, decompressionStream: false }),
  'sin alguna capacidad del navegador se activa el flujo de respaldo',
)

describir('Detector de silencio con condiciones reales de grabacion')

const piezaVoz = new Float32Array(640).fill(0.3)
const piezaSilencio = new Float32Array(640)
const detector = crearDetectorSilencio({ silencioMs: 1000 })
let alerta = null

for (let i = 0; i < 10; i += 1) detector.procesar(piezaSilencio)
for (let i = 0; i < 30; i += 1) detector.procesar(piezaVoz)

for (let i = 0; i < 60 && !alerta; i += 1) {
  const lectura = detector.procesar(piezaSilencio)
  if (lectura.silencio) alerta = lectura
}

comprobar(alerta?.silencio === true, 'el silencio de 1 s en llamada cierra la grabacion')
comprobar(alerta?.hablo === true, 'el detector confirma habla antes del cierre')

describir('Audio de revision a partir de dos grabaciones')

const clipA = new Float32Array(1600).fill(0.25)
const clipB = new Float32Array(1600).fill(-0.25)
const blob = crearBlobWavRevision([clipA, clipB])
const muestras = await leerMuestrasWav(blob)
const esperadoLargo = 1600 + Math.round(0.35 * 16000) + 1600

comprobarIgual(
  muestras.length,
  esperadoLargo,
  'el WAV de revision une las dos grabaciones con pausa',
)
comprobar(Math.abs(muestras[0] - 0.25) < 0.001, 'la primera grabacion abre el WAV')
comprobar(muestras[1700] === 0, 'entre grabaciones hay silencio')
comprobar(Math.abs(muestras[esperadoLargo - 1] + 0.25) < 0.001, 'la ultima grabacion cierra el WAV')
comprobarIgual(
  nombreArchivoRevision('supervivencia-1'),
  'mi-audio-supervivencia-1.wav',
  'el archivo se descarga con un nombre legible',
)
