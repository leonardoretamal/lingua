// Descarga, verificación y caché en Cache Storage de los modelos oficiales de
// TinyASR. El audio de la persona nunca se guarda aquí.

import {
  TINYASR,
  pesoTotalModelos,
  rutaCacheModelo,
  urlArchivoModelo,
  type ClaveArchivoModelo,
} from './modelos'

export interface ProgresoArchivo {
  recibido: number
  total: number
}

export function aHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let hex = ''

  for (let posicion = 0; posicion < bytes.length; posicion += 1) {
    hex += (bytes[posicion] ?? 0).toString(16).padStart(2, '0')
  }

  return hex
}

export async function calcularSha256(buffer: ArrayBuffer): Promise<string> {
  const resumen = await crypto.subtle.digest('SHA-256', buffer)
  return aHex(resumen)
}

export async function descomprimirGzip(datos: ArrayBuffer): Promise<ArrayBuffer> {
  const flujo = new Blob([datos]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(flujo).arrayBuffer()
}

function mismoTamano(recibido: number, esperado: number): boolean {
  return recibido === esperado
}

async function descargarArchivo(
  clave: ClaveArchivoModelo,
  onProgreso?: (progreso: ProgresoArchivo) => void,
): Promise<ArrayBuffer> {
  const archivo = TINYASR.archivos[clave]
  const respuesta = await fetch(urlArchivoModelo(clave))

  if (!respuesta.ok || !respuesta.body) {
    throw new Error(`La descarga del modelo respondio ${respuesta.status}`)
  }

  const total = archivo.tamano
  const comprimido = new Uint8Array(total)
  const lector = respuesta.body.getReader()
  let recibido = 0

  for (;;) {
    const { done, value } = await lector.read()

    if (done) {
      break
    }

    if (!value || value.length === 0) {
      continue
    }

    if (recibido + value.length > total) {
      throw new Error('El modelo descargado pesa mas de lo esperado')
    }

    comprimido.set(value, recibido)
    recibido += value.length
    onProgreso?.({ recibido, total })
  }

  if (!mismoTamano(recibido, total)) {
    throw new Error('El modelo descargado esta incompleto')
  }

  const sha = await calcularSha256(comprimido.buffer)

  if (sha !== archivo.sha256) {
    throw new Error('El modelo descargado no coincide con su huella')
  }

  const descomprimido = await descomprimirGzip(comprimido.buffer)
  return descomprimido
}

export async function obtenerArchivoModelo(
  clave: ClaveArchivoModelo,
  onProgreso?: (progreso: ProgresoArchivo) => void,
): Promise<ArrayBuffer> {
  if (typeof caches === 'undefined') {
    throw new Error('El navegador no permite guardar el modelo en cache')
  }

  const cache = await caches.open(TINYASR.cache)
  const urlCache = new URL(rutaCacheModelo(clave), window.location.origin).toString()
  const guardado = await cache.match(urlCache)

  if (guardado) {
    const bytes = await guardado.arrayBuffer()
    const huella = guardado.headers.get('x-lingua-sha256')
    const tamano = Number(guardado.headers.get('x-lingua-tamano'))
    const integro =
      typeof huella === 'string' &&
      huella.length > 0 &&
      tamano === bytes.byteLength &&
      (await calcularSha256(bytes)) === huella

    if (integro) {
      onProgreso?.({
        recibido: TINYASR.archivos[clave].tamano,
        total: TINYASR.archivos[clave].tamano,
      })
      return bytes
    }

    await cache.delete(urlCache)
  }

  const descomprimido = await descargarArchivo(clave, onProgreso)
  const huellaDescomprimida = await calcularSha256(descomprimido)
  await cache.put(
    urlCache,
    new Response(descomprimido, {
      headers: {
        'content-type': 'application/octet-stream',
        'x-lingua-sha256': huellaDescomprimida,
        'x-lingua-tamano': String(descomprimido.byteLength),
      },
    }),
  )

  return descomprimido
}

export function fraccionGlobal(recibido: number, completados: ClaveArchivoModelo[]): number {
  const total = pesoTotalModelos()
  const previo = completados.reduce((suma, clave) => suma + TINYASR.archivos[clave].tamano, 0)

  return Math.min(1, Math.max(0, (previo + recibido) / total))
}
