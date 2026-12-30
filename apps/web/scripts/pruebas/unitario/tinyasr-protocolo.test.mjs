// Ficha fijada de TinyASR y lectura de sus eventos JSON en vivo.

import {
  TINYASR,
  esSha256Hex,
  esTinyAsrCompatible,
  pesoTotalModelos,
  rutaCacheModelo,
  urlArchivoModelo,
} from '../../../lib/voz/tinyasr/modelos.ts'
import {
  aplicarEventos,
  crearEstadoReconocimiento,
  leerTextoReconocimiento,
  normalizarEventos,
  normalizarPalabras,
  unirPalabras,
} from '../../../lib/voz/tinyasr/protocolo.ts'
import { comprobar, comprobarIgual, describir } from '../apoyo.mjs'

describir('Ficha fijada de TinyASR')

comprobarIgual(TINYASR.idioma, 'ko', 'el idioma de reconocimiento es coreano')
comprobarIgual(
  TINYASR.commitModelos,
  '0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239',
  'los modelos quedan fijados al commit oficial',
)
comprobarIgual(TINYASR.archivos.coreano.nombre, 'ko.tzf.gz', 'el paquete de coreano es ko.tzf.gz')
comprobarIgual(TINYASR.archivos.coreano.tamano, 37771646, 'se fija el tamano exacto del modelo')
comprobarIgual(
  TINYASR.archivos.coreano.sha256,
  '90628502ceb88b0d06f7d47a0d01f2a2c5be7ff5df940050c8a58837396a24f0',
  'se fija el SHA-256 del modelo',
)
comprobarIgual(TINYASR.archivos.vad.nombre, 'silero_vad.onnx.gz', 'el VAD es silero_vad.onnx.gz')
comprobarIgual(TINYASR.archivos.vad.tamano, 1936861, 'se fija el tamano del VAD')
comprobarIgual(
  TINYASR.archivos.vad.sha256,
  '4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13',
  'se fija el SHA-256 del VAD',
)
comprobar(
  esSha256Hex(TINYASR.archivos.coreano.sha256),
  'el SHA-256 del modelo es hexadecimal de 64',
)
comprobar(esSha256Hex(TINYASR.archivos.vad.sha256), 'el SHA-256 del VAD es hexadecimal de 64')
comprobar(!esSha256Hex('no-es-hex'), 'un texto corto no pasa como SHA-256')
comprobarIgual(
  urlArchivoModelo('coreano'),
  `${TINYASR.baseModelos}ko.tzf.gz`,
  'la URL del modelo usa la version fijada de HuggingFace',
)
comprobar(
  urlArchivoModelo('vad').includes(
    'TelegramMessenger/TinyASR/resolve/0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239/',
  ),
  'la URL del VAD usa el commit fijado',
)
comprobar(
  rutaCacheModelo('coreano').includes(TINYASR.cache),
  'la clave de cache incluye el nombre de la version',
)
comprobar(
  rutaCacheModelo('coreano').endsWith('ko.tzf.gz'),
  'la clave de cache conserva el nombre del archivo',
)
comprobarIgual(pesoTotalModelos(), 37771646 + 1936861, 'el peso total suma modelo y VAD')
comprobarIgual(
  TINYASR.wasm.relajado,
  '/tinyasr/tinyasr-relaxed.wasm',
  'el Wasm preferido es el relajado',
)
comprobarIgual(TINYASR.wasm.base, '/tinyasr/tinyasr.wasm', 'el Wasm de respaldo es el estandar')
comprobarIgual(TINYASR.worker, '/tinyasr/tinyasr-worker.js', 'el worker se sirve desde public')
comprobarIgual(TINYASR.muestrasPorPieza, 640, 'cada pieza del worklet trae 640 muestras')

const entornoCompleto = {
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

comprobar(esTinyAsrCompatible(entornoCompleto), 'un navegador completo es compatible con TinyASR')
comprobar(
  !esTinyAsrCompatible({ ...entornoCompleto, audioWorklet: false }),
  'sin AudioWorklet no es compatible y se usa el respaldo',
)
comprobar(
  !esTinyAsrCompatible({ ...entornoCompleto, cacheStorage: false }),
  'sin Cache Storage no es compatible',
)

describir('Eventos JSON de TinyASR')

comprobarIgual(
  normalizarPalabras([
    { text: '안녕', start: 0.1, end: 0.4 },
    { text: 3 },
    { text: '세요', join: true },
  ]),
  [
    { text: '안녕', start: 0.1, end: 0.4 },
    { text: '세요', join: true },
  ],
  'normalizarPalabras descarta textos invalidos y conserva los tiempos',
)
comprobarIgual(normalizarPalabras('no-es-lista'), [], 'palabras no lista devuelve vacio')
comprobarIgual(normalizarEventos(null), [], 'eventos nulos devuelven lista vacia')

const crudos = [
  { type: 'commit', words: [{ text: '안녕', start: 0, end: 0.3 }] },
  {
    type: 'partial',
    open: [{ text: '하세요', start: 0.4, end: 0.9 }],
    tail: [],
  },
]

let estado = aplicarEventos(crearEstadoReconocimiento(), normalizarEventos(crudos))
comprobarIgual(
  leerTextoReconocimiento(estado),
  { final: '안녕', parcial: '하세요', completo: '안녕 하세요' },
  'separa lo confirmado de lo parcial y compone el texto completo',
)

estado = aplicarEventos(
  estado,
  normalizarEventos([
    { type: 'commit', words: [{ text: '하세요', start: 0.4, end: 0.9 }] },
    { type: 'eou', at: 1, p: 0.9 },
  ]),
)
comprobarIgual(
  leerTextoReconocimiento(estado),
  { final: '안녕 하세요', parcial: '', completo: '안녕 하세요' },
  'el commit confirma el parcial y eou se ignora',
)

estado = aplicarEventos(
  estado,
  normalizarEventos([{ type: 'replace', words: [{ text: '좋아요', start: 0, end: 0.8 }] }]),
)
comprobarIgual(
  leerTextoReconocimiento(estado).final,
  '좋아요',
  'replace reemplaza todas las palabras confirmadas',
)

estado = aplicarEventos(
  estado,
  normalizarEventos([
    { type: 'partial', open: [{ text: '진짜' }], tail: [] },
    { type: 'partial', open: [], tail: [{ text: '좋아' }] },
  ]),
)
comprobarIgual(
  leerTextoReconocimiento(estado).parcial,
  '좋아',
  'cada parcial reemplaza al anterior',
)

comprobarIgual(
  unirPalabras([{ text: '안 녕' }, { text: '하세요', join: false }]),
  '안 녕 하세요',
  'une palabras con espacio y colapsa espacios',
)
comprobarIgual(
  unirPalabras([{ text: 'Khmer' }, { text: 'ខ្មែរ', join: true }]),
  'Khmerខ្មែរ',
  'join true escribe la palabra pegada a la anterior',
)
comprobarIgual(
  unirPalabras([{ text: '안녕\n' }, { text: '   ' }, { text: '하세요' }]),
  '안녕 하세요',
  'ignora palabras vacias y convierte saltos en espacio',
)

const sucios = normalizarEventos([1, { type: 4 }, { type: 'commit', words: 'x' }])
comprobarIgual(
  aplicarEventos(crearEstadoReconocimiento(), sucios),
  { finales: [], abiertas: [], cola: [] },
  'eventos raros no rompen el estado',
)
