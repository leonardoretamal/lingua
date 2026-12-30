// Ficha fijada de TinyASR: Wasm vendido en el repositorio y modelos oficiales
// descargados del repositorio de HuggingFace con versión y SHA-256 verificados.

export const TINYASR = {
  version: '1',
  repositorio: 'https://github.com/dkaraush/tinyasr',
  commitWasm: 'c2e03f26442ab2e4b9e14c3919a85eede2f86d84',
  licencia: 'Apache-2.0',
  idioma: 'ko',
  commitModelos: '0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239',
  baseModelos:
    'https://huggingface.co/TelegramMessenger/TinyASR/resolve/0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239/models/',
  cache: 'lingua-tinyasr-v1',
  archivos: {
    coreano: {
      nombre: 'ko.tzf.gz',
      tamano: 37771646,
      sha256: '90628502ceb88b0d06f7d47a0d01f2a2c5be7ff5df940050c8a58837396a24f0',
    },
    vad: {
      nombre: 'silero_vad.onnx.gz',
      tamano: 1936861,
      sha256: '4f4fd094f7d05a852d037c5c190c91fd2c0b87047f4f788da63ad7322e7fbc13',
    },
  },
  wasm: {
    relajado: '/tinyasr/tinyasr-relaxed.wasm',
    base: '/tinyasr/tinyasr.wasm',
  },
  worker: '/tinyasr/tinyasr-worker.js',
  tamanoMuestraMs: 40,
  muestrasPorPieza: 640,
} as const

export type ClaveArchivoModelo = keyof typeof TINYASR.archivos

export function urlArchivoModelo(clave: ClaveArchivoModelo): string {
  return `${TINYASR.baseModelos}${TINYASR.archivos[clave].nombre}`
}

export function rutaCacheModelo(clave: ClaveArchivoModelo): string {
  return `/tinyasr-cache/${TINYASR.cache}/${TINYASR.archivos[clave].nombre}`
}

export function esSha256Hex(valor: string): boolean {
  return /^[a-f0-9]{64}$/.test(valor)
}

export function pesoTotalModelos(): number {
  return Object.values(TINYASR.archivos).reduce((suma, archivo) => suma + archivo.tamano, 0)
}

export interface EntornoVoz {
  navegador: boolean
  webAssembly: boolean
  audioWorklet: boolean
  audioContext: boolean
  cacheStorage: boolean
  cryptoSubtle: boolean
  decompressionStream: boolean
  webWorker: boolean
  getUserMedia: boolean
  fetch: boolean
}

export function esTinyAsrCompatible(entorno: EntornoVoz): boolean {
  return Object.values(entorno).every((valor) => valor === true)
}
