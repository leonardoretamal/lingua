// Audio de revision: WAV mono de 16 kHz a partir de fragmentos en memoria.

import {
  PAUSA_ENTRE_FRAGMENTOS_MS,
  TASA_REVISION_HZ,
  codificarWavMono,
  concatenarFragmentos,
  crearBlobWavRevision,
  duracionMs,
  leerMuestrasWav,
  muestrasDeSilencio,
  nombreArchivoRevision,
} from '../../../lib/voz/revision-audio.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Nombre del archivo de descarga')

comprobarIgual(
  nombreArchivoRevision('supervivencia-1'),
  'mi-audio-supervivencia-1.wav',
  'slug simple',
)
comprobarIgual(
  nombreArchivoRevision('Lección_1 / Audio!'),
  'mi-audio-leccion-1-audio.wav',
  'normaliza acentos, mayusculas y simbolos',
)
comprobarIgual(nombreArchivoRevision('   '), 'mi-audio-leccion.wav', 'slug vacio usa leccion')

describir('Concatenacion de fragmentos')

comprobarIgual(muestrasDeSilencio(100).length, 1600, '100 ms son 1600 muestras a 16 kHz')
comprobarIgual(concatenarFragmentos([]).length, 0, 'sin fragmentos devuelve vacio')
comprobarIgual(concatenarFragmentos([new Float32Array(0)]).length, 0, 'ignora fragmentos vacios')

const fragmentoA = Float32Array.from([0.5, 0.25, 0.75])
const fragmentoB = Float32Array.from([-0.5, -0.25])
const unido = concatenarFragmentos([fragmentoA, fragmentoB], { pausaMs: 100 })
const pausa = Math.round((100 / 1000) * TASA_REVISION_HZ)
comprobarIgual(
  unido.length,
  fragmentoA.length + pausa + fragmentoB.length,
  'intercala pausa entre fragmentos',
)
comprobarIgual(unido[0], 0.5, 'empieza con el primer fragmento')
comprobarIgual(unido[fragmentoA.length + 10], 0, 'la pausa queda en silencio')
comprobarIgual(unido[fragmentoA.length + pausa], -0.5, 'continua con el segundo fragmento')
comprobar(PAUSA_ENTRE_FRAGMENTOS_MS === 350, 'la pausa por defecto entre grabaciones es de 350 ms')
comprobarIgual(duracionMs(new Float32Array(1600)), 100, 'duracion de 1600 muestras es 100 ms')

describir('WAV mono de 16 kHz')

const muestras = Float32Array.from([0, 0.5, -0.5, 1, -1])
const wav = codificarWavMono(muestras)
const vista = new DataView(wav)
const texto = (inicio) =>
  String.fromCharCode(
    vista.getUint8(inicio),
    vista.getUint8(inicio + 1),
    vista.getUint8(inicio + 2),
    vista.getUint8(inicio + 3),
  )

comprobarIgual(texto(0), 'RIFF', 'cabecera RIFF')
comprobarIgual(texto(8), 'WAVE', 'formato WAVE')
comprobarIgual(texto(12), 'fmt ', 'bloque fmt')
comprobarIgual(texto(36), 'data', 'bloque data')
comprobarIgual(vista.getUint16(22, true), 1, 'un solo canal')
comprobarIgual(vista.getUint32(24, true), 16000, 'frecuencia de 16 kHz')
comprobarIgual(vista.getUint16(34, true), 16, 'muestras de 16 bits')
comprobarIgual(vista.getUint32(40, true), muestras.length * 2, 'tamano de datos correcto')
comprobarIgual(wav.byteLength, 44 + muestras.length * 2, 'tamano total del WAV')
comprobarIgual(vista.getInt16(44, true), 0, 'silencio en cero')
comprobar(vista.getInt16(46, true) > 16000, 'valor positivo cuantizado')
comprobar(vista.getInt16(48, true) < -16000, 'valor negativo cuantizado')
comprobarIgual(vista.getInt16(50, true), 32767, 'uno positivo al maximo')
comprobarIgual(vista.getInt16(52, true), -32768, 'menos uno al minimo')

describir('Blob de revision y lectura de WAV')

comprobarIgual(crearBlobWavRevision([]), null, 'sin audio no hay blob')
const blob = crearBlobWavRevision([muestras])
comprobar(blob instanceof Blob, 'con audio devuelve un Blob')
comprobarIgual(blob?.type, 'audio/wav', 'el Blob es audio/wav')
comprobarIgual(blob?.size, wav.byteLength, 'el Blob pesa el WAV codificado')

const leido = await leerMuestrasWav(blob)
comprobarIgual(leido.length, muestras.length, 'leerMuestrasWav recupera todas las muestras')
comprobar(Math.abs(leido[1] - 0.5) < 0.001, 'el valor 0.5 sobrevive al viaje')
comprobar(Math.abs(leido[3] - 1) < 0.001, 'el valor 1 sobrevive al viaje')

let fallo = false

try {
  await leerMuestrasWav(new Blob(['no es audio']))
} catch {
  fallo = true
}

comprobar(fallo, 'leerMuestrasWav rechaza un Blob que no es WAV')

let falloRiff = false

try {
  await leerMuestrasWav(new Blob([new Uint8Array(60)]))
} catch {
  falloRiff = true
}

comprobar(falloRiff, 'leerMuestrasWav rechaza cabeceras RIFF invalidas')
