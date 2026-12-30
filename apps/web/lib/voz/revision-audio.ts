// Audio temporal de revisión: une los fragmentos de voz de la persona en un WAV
// mono de 16 kHz que solo vive en memoria del navegador.

export const TASA_REVISION_HZ = 16000
export const PAUSA_ENTRE_FRAGMENTOS_MS = 350

export function nombreArchivoRevision(slug: string): string {
  const limpio = slug
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

  return `mi-audio-${limpio.length > 0 ? limpio : 'leccion'}.wav`
}

export function muestrasDeSilencio(duracionMs: number, tasa = TASA_REVISION_HZ): Float32Array {
  const total = Math.max(0, Math.round((duracionMs / 1000) * tasa))
  return new Float32Array(total)
}

export function concatenarFragmentos(
  fragmentos: Float32Array[],
  opciones: { pausaMs?: number; tasa?: number } = {},
): Float32Array {
  const validos = fragmentos.filter((fragmento) => fragmento.length > 0)

  if (validos.length === 0) {
    return new Float32Array(0)
  }

  const pausaMs = opciones.pausaMs ?? PAUSA_ENTRE_FRAGMENTOS_MS
  const tasa = opciones.tasa ?? TASA_REVISION_HZ
  const pausa = muestrasDeSilencio(pausaMs, tasa)
  const total =
    validos.reduce((suma, fragmento) => suma + fragmento.length, 0) +
    pausa.length * Math.max(0, validos.length - 1)
  const resultado = new Float32Array(total)
  let desplazamiento = 0

  validos.forEach((fragmento, indice) => {
    if (indice > 0 && pausa.length > 0) {
      resultado.set(pausa, desplazamiento)
      desplazamiento += pausa.length
    }

    resultado.set(fragmento, desplazamiento)
    desplazamiento += fragmento.length
  })

  return resultado
}

export function duracionMs(muestras: Float32Array, tasa = TASA_REVISION_HZ): number {
  return Math.round((muestras.length / tasa) * 1000)
}

function escribirTexto(vista: DataView, desplazamiento: number, texto: string) {
  for (let indice = 0; indice < texto.length; indice += 1) {
    vista.setUint8(desplazamiento + indice, texto.charCodeAt(indice))
  }
}

export function codificarWavMono(muestras: Float32Array, tasa = TASA_REVISION_HZ): ArrayBuffer {
  const tamanoDatos = muestras.length * 2
  const buffer = new ArrayBuffer(44 + tamanoDatos)
  const vista = new DataView(buffer)

  escribirTexto(vista, 0, 'RIFF')
  vista.setUint32(4, 36 + tamanoDatos, true)
  escribirTexto(vista, 8, 'WAVE')
  escribirTexto(vista, 12, 'fmt ')
  vista.setUint32(16, 16, true)
  vista.setUint16(20, 1, true)
  vista.setUint16(22, 1, true)
  vista.setUint32(24, tasa, true)
  vista.setUint32(28, tasa * 2, true)
  vista.setUint16(32, 2, true)
  vista.setUint16(34, 16, true)
  escribirTexto(vista, 36, 'data')
  vista.setUint32(40, tamanoDatos, true)

  let desplazamiento = 44

  for (let posicion = 0; posicion < muestras.length; posicion += 1) {
    const valor = Math.max(-1, Math.min(1, muestras[posicion] ?? 0))
    vista.setInt16(desplazamiento, valor < 0 ? valor * 0x8000 : valor * 0x7fff, true)
    desplazamiento += 2
  }

  return buffer
}

export function crearBlobWavRevision(
  fragmentos: Float32Array[],
  opciones: { pausaMs?: number; tasa?: number } = {},
): Blob | null {
  const tasa = opciones.tasa ?? TASA_REVISION_HZ
  const unido = concatenarFragmentos(fragmentos, { ...opciones, tasa })

  if (unido.length === 0) {
    return null
  }

  return new Blob([codificarWavMono(unido, tasa)], { type: 'audio/wav' })
}

export async function leerMuestrasWav(archivo: Blob): Promise<Float32Array> {
  const buffer = await archivo.arrayBuffer()
  const vista = new DataView(buffer)

  if (buffer.byteLength < 44) {
    throw new Error('El audio no tiene un encabezado WAV válido')
  }

  const etiqueta = (desplazamiento: number) => {
    let texto = ''

    for (let indice = 0; indice < 4; indice += 1) {
      texto += String.fromCharCode(vista.getUint8(desplazamiento + indice))
    }

    return texto
  }

  if (etiqueta(0) !== 'RIFF' || etiqueta(8) !== 'WAVE') {
    throw new Error('El audio no es un WAV')
  }

  let canales = 1
  let tamanoMuestra = 16
  let datosInicio = -1
  let datosTamano = 0
  let posicion = 12

  while (posicion + 8 <= buffer.byteLength) {
    const id = etiqueta(posicion)
    const tamano = vista.getUint32(posicion + 4, true)

    if (id === 'fmt ') {
      canales = vista.getUint16(posicion + 10, true)
      tamanoMuestra = vista.getUint16(posicion + 22, true)
    } else if (id === 'data') {
      datosInicio = posicion + 8
      datosTamano = Math.min(tamano, buffer.byteLength - datosInicio)
      break
    }

    posicion += 8 + tamano + (tamano % 2)
  }

  if (datosInicio < 0 || tamanoMuestra !== 16 || canales < 1) {
    throw new Error('Solo se admite audio WAV PCM de 16 bits')
  }

  const bytesPorCuadro = (tamanoMuestra / 8) * canales
  const cuadros = Math.floor(datosTamano / bytesPorCuadro)
  const resultado = new Float32Array(cuadros)

  for (let cuadro = 0; cuadro < cuadros; cuadro += 1) {
    let suma = 0

    for (let canal = 0; canal < canales; canal += 1) {
      const desplazamiento = datosInicio + cuadro * bytesPorCuadro + canal * 2
      suma += vista.getInt16(desplazamiento, true) / 0x8000
    }

    resultado[cuadro] = suma / canales
  }

  return resultado
}
