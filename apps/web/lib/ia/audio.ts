'use client'

const TIPOS_GRABACION = ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/webm']
const DURACION_MAXIMA_GRABACION_MS = 15000
const DURACION_RECONOCIMIENTO_MS = 8000
export const SILENCIO_AUTODETENCION_MS = 2500
const HABLA_MINIMA_MS = 400
const UMBRAL_RUIDO = 0.02
const INTERVALO_SONDEO_MS = 150

export interface GrabacionEnCurso {
  detener: () => Promise<Blob>
  cancelar: () => void
}

export interface OpcionesGrabacion {
  onSilencio?: () => void
  silencioMs?: number
}

export async function iniciarGrabacion(
  opciones: OpcionesGrabacion = {},
): Promise<GrabacionEnCurso> {
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Tu navegador no permite grabar audio')
  }

  const flujo = await navigator.mediaDevices.getUserMedia({ audio: true })
  const tipo = TIPOS_GRABACION.find((candidato) => MediaRecorder.isTypeSupported(candidato))
  const grabadora = new MediaRecorder(flujo, tipo ? { mimeType: tipo } : undefined)
  const fragmentos: BlobPart[] = []

  let resolverDetencion: ((blob: Blob) => void) | null = null
  let rechazarDetencion: ((error: Error) => void) | null = null

  const promesaDetencion = new Promise<Blob>((resolver, rechazar) => {
    resolverDetencion = resolver
    rechazarDetencion = rechazar
  })

  grabadora.ondataavailable = (evento) => {
    if (evento.data.size > 0) {
      fragmentos.push(evento.data)
    }
  }

  grabadora.onerror = () => {
    rechazarDetencion?.(new Error('No se pudo grabar el audio'))
  }

  grabadora.onstop = () => {
    for (const pista of flujo.getTracks()) {
      pista.stop()
    }

    resolverDetencion?.(new Blob(fragmentos, tipo ? { type: tipo.split(';')[0] } : undefined))
  }

  const silencio = opciones.onSilencio
    ? monitorearSilencio(flujo, opciones.onSilencio, opciones.silencioMs)
    : null

  function limpiar() {
    silencio?.detener()
  }

  grabadora.start()

  const temporizador = setTimeout(() => {
    if (grabadora.state !== 'inactive') {
      grabadora.stop()
    }
  }, DURACION_MAXIMA_GRABACION_MS)

  return {
    detener: async () => {
      clearTimeout(temporizador)
      limpiar()

      if (grabadora.state !== 'inactive') {
        grabadora.stop()
      }

      return promesaDetencion
    },
    cancelar: () => {
      clearTimeout(temporizador)
      limpiar()
      grabadora.onstop = null

      if (grabadora.state !== 'inactive') {
        grabadora.stop()
      }

      for (const pista of flujo.getTracks()) {
        pista.stop()
      }
    },
  }
}

interface MonitorSilencio {
  detener: () => void
}

function monitorearSilencio(
  flujo: MediaStream,
  onSilencio: () => void,
  silencioMs: number = SILENCIO_AUTODETENCION_MS,
): MonitorSilencio {
  const contexto = new AudioContext()
  const analizador = contexto.createAnalyser()
  analizador.fftSize = 2048
  const fuente = contexto.createMediaStreamSource(flujo)
  fuente.connect(analizador)
  const datos = new Float32Array(analizador.fftSize)

  let inicioHabla: number | null = null
  let ultimoSonido = Date.now()
  let disparado = false
  let detenido = false

  const identificador = window.setInterval(() => {
    if (detenido || disparado) {
      return
    }

    analizador.getFloatTimeDomainData(datos)
    let suma = 0

    for (let indice = 0; indice < datos.length; indice += 1) {
      const muestra = datos[indice] ?? 0
      suma += muestra * muestra
    }

    const rms = Math.sqrt(suma / datos.length)
    const ahora = Date.now()

    if (rms > UMBRAL_RUIDO) {
      inicioHabla = inicioHabla ?? ahora
      ultimoSonido = ahora
      return
    }

    const hablo = inicioHabla !== null && ahora - inicioHabla >= HABLA_MINIMA_MS

    if (hablo && ahora - ultimoSonido >= silencioMs) {
      disparado = true
      onSilencio()
    }
  }, INTERVALO_SONDEO_MS)

  return {
    detener: () => {
      detenido = true
      window.clearInterval(identificador)
      fuente.disconnect()
      void contexto.close()
    },
  }
}

function escribirTexto(vista: DataView, desplazamiento: number, texto: string) {
  for (let indice = 0; indice < texto.length; indice++) {
    vista.setUint8(desplazamiento + indice, texto.charCodeAt(indice))
  }
}

function codificarWav(audio: AudioBuffer): ArrayBuffer {
  const canales = Math.min(audio.numberOfChannels, 2)
  const muestras = audio.length
  const tasa = audio.sampleRate
  const tamanoBloque = canales * 2
  const tamanoDatos = muestras * tamanoBloque
  const buffer = new ArrayBuffer(44 + tamanoDatos)
  const vista = new DataView(buffer)

  escribirTexto(vista, 0, 'RIFF')
  vista.setUint32(4, 36 + tamanoDatos, true)
  escribirTexto(vista, 8, 'WAVE')
  escribirTexto(vista, 12, 'fmt ')
  vista.setUint32(16, 16, true)
  vista.setUint16(20, 1, true)
  vista.setUint16(22, canales, true)
  vista.setUint32(24, tasa, true)
  vista.setUint32(28, tasa * tamanoBloque, true)
  vista.setUint16(32, tamanoBloque, true)
  vista.setUint16(34, 16, true)
  escribirTexto(vista, 36, 'data')
  vista.setUint32(40, tamanoDatos, true)

  const datosPorCanal: Float32Array[] = []

  for (let canal = 0; canal < canales; canal++) {
    datosPorCanal.push(audio.getChannelData(canal))
  }

  let desplazamiento = 44

  for (let muestra = 0; muestra < muestras; muestra++) {
    for (let canal = 0; canal < canales; canal++) {
      const dato = datosPorCanal[canal]?.[muestra] ?? 0
      const limitado = Math.max(-1, Math.min(1, dato))
      vista.setInt16(desplazamiento, limitado < 0 ? limitado * 0x8000 : limitado * 0x7fff, true)
      desplazamiento += 2
    }
  }

  return buffer
}

export async function convertirAWav(archivo: Blob): Promise<Blob> {
  const contexto = new AudioContext()

  try {
    const datos = await archivo.arrayBuffer()
    const audio = await contexto.decodeAudioData(datos)
    return new Blob([codificarWav(audio)], { type: 'audio/wav' })
  } finally {
    await contexto.close()
  }
}

export interface AlternativaVoz {
  transcript: string
}

interface ResultadoVoz {
  0: AlternativaVoz
  length: number
}

interface ListaResultadosVoz {
  0: ResultadoVoz
  length: number
}

interface EventoResultadoVoz {
  results: ListaResultadosVoz
}

interface ReconocimientoVoz {
  lang: string
  interimResults: boolean
  maxAlternatives: number
  continuous: boolean
  onresult: ((evento: EventoResultadoVoz) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type ConstructorReconocimientoVoz = new () => ReconocimientoVoz

declare global {
  interface Window {
    SpeechRecognition?: ConstructorReconocimientoVoz
    webkitSpeechRecognition?: ConstructorReconocimientoVoz
  }
}

export interface ReconocimientoEnCurso {
  promesa: Promise<string>
  detener: () => void
}

export function iniciarReconocimientoNavegador(): ReconocimientoEnCurso {
  const Constructor =
    typeof window === 'undefined'
      ? undefined
      : (window.SpeechRecognition ?? window.webkitSpeechRecognition)

  if (!Constructor) {
    return {
      promesa: Promise.reject(new Error('Tu navegador no permite reconocimiento de voz')),
      detener: () => undefined,
    }
  }

  let reconocimiento: ReconocimientoVoz | null = null
  let finalizado = false

  const promesa = new Promise<string>((resolver, rechazar) => {
    reconocimiento = new Constructor()
    const actual = reconocimiento

    const temporizador = setTimeout(() => {
      actual.stop()
    }, DURACION_RECONOCIMIENTO_MS)

    actual.lang = 'ko-KR'
    actual.interimResults = false
    actual.maxAlternatives = 1
    actual.continuous = false

    actual.onresult = (evento) => {
      finalizado = true
      clearTimeout(temporizador)
      const alternativa = evento.results[0]?.[0]

      if (alternativa?.transcript) {
        resolver(alternativa.transcript)
        return
      }

      rechazar(new Error('No se escuchó ninguna frase'))
    }

    actual.onerror = () => {
      clearTimeout(temporizador)
      rechazar(new Error('No se pudo reconocer la voz'))
    }

    actual.onend = () => {
      clearTimeout(temporizador)

      if (!finalizado) {
        rechazar(new Error('No se escuchó ninguna frase'))
      }
    }

    actual.start()
  })

  return {
    promesa,
    detener: () => {
      reconocimiento?.stop()
    },
  }
}
