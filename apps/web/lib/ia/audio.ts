'use client'

const TIPOS_GRABACION = ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/webm']
const DURACION_MAXIMA_GRABACION_MS = 15000
const DURACION_RECONOCIMIENTO_MS = 8000
export const SILENCIO_AUTODETENCION_MS = 2500
export const MAX_ESPERA_SIN_HABLA_MS = 7000
const HABLA_MINIMA_MS = 400
const CALIBRACION_RUIDO_MS = 400
const UMBRAL_RUIDO = 0.02
const FACTOR_UMBRAL_RUIDO = 2.5
const INTERVALO_SONDEO_MS = 150
const TASA_MUESTREO_WAV = 16000

const RESTRICCIONES_AUDIO: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  channelCount: 1,
}

export interface GrabacionEnCurso {
  detener: () => Promise<Blob>
  cancelar: () => void
}

export interface OpcionesGrabacion {
  onSilencio?: () => void
  onSinHabla?: () => void
  silencioMs?: number
}

function valorNoNegativo(valor: number): number {
  return Number.isFinite(valor) && valor > 0 ? valor : 0
}

// El piso de ruido evita que el umbral fijo quede sordo en ambientes ruidosos
// o demasiado sensible en una habitación silenciosa.
export function calcularUmbralAdaptativo(piso: number, rmsBase: number): number {
  const referencia = Math.max(valorNoNegativo(piso), valorNoNegativo(rmsBase))
  return Math.max(UMBRAL_RUIDO, referencia * FACTOR_UMBRAL_RUIDO)
}

export function normalizarTranscripcion(texto: string | null | undefined): string {
  if (typeof texto !== 'string') {
    return ''
  }

  return texto.replace(/\s+/g, ' ').trim()
}

export function debeCortarPorSinHabla(
  transcurridoMs: number,
  hablo: boolean,
  maxMs: number,
): boolean {
  return !hablo && transcurridoMs >= maxMs
}

export async function iniciarGrabacion(
  opciones: OpcionesGrabacion = {},
): Promise<GrabacionEnCurso> {
  if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Tu navegador no permite grabar audio')
  }

  let flujo: MediaStream

  try {
    flujo = await navigator.mediaDevices.getUserMedia({ audio: RESTRICCIONES_AUDIO })
  } catch (excepcion) {
    if (!(excepcion instanceof Error) || excepcion.name !== 'OverconstrainedError') {
      throw excepcion
    }

    flujo = await navigator.mediaDevices.getUserMedia({ audio: true })
  }

  const tipo = TIPOS_GRABACION.find((candidato) => MediaRecorder.isTypeSupported(candidato))
  const grabadora = new MediaRecorder(flujo, tipo ? { mimeType: tipo } : undefined)
  const fragmentos: BlobPart[] = []

  let resolverDetencion: ((blob: Blob) => void) | null = null
  let rechazarDetencion: ((error: Error) => void) | null = null

  const promesaDetencion = new Promise<Blob>((resolver, rechazar) => {
    resolverDetencion = resolver
    rechazarDetencion = rechazar
  })

  let temporizadorMaximo: ReturnType<typeof setTimeout> | null = null
  let temporizadorSinHabla: ReturnType<typeof setTimeout> | null = null

  const necesitaMonitor = Boolean(opciones.onSilencio || opciones.onSinHabla)
  const monitor = necesitaMonitor
    ? monitorearSilencio(flujo, {
        onSilencio: opciones.onSilencio,
        silencioMs: opciones.silencioMs,
      })
    : null

  function limpiar() {
    if (temporizadorMaximo !== null) {
      clearTimeout(temporizadorMaximo)
      temporizadorMaximo = null
    }

    if (temporizadorSinHabla !== null) {
      clearTimeout(temporizadorSinHabla)
      temporizadorSinHabla = null
    }

    monitor?.detener()
  }

  grabadora.ondataavailable = (evento) => {
    if (evento.data.size > 0) {
      fragmentos.push(evento.data)
    }
  }

  grabadora.onerror = () => {
    rechazarDetencion?.(new Error('No se pudo grabar el audio'))
  }

  grabadora.onstop = () => {
    limpiar()

    for (const pista of flujo.getTracks()) {
      pista.stop()
    }

    resolverDetencion?.(new Blob(fragmentos, tipo ? { type: tipo.split(';')[0] } : undefined))
  }

  try {
    grabadora.start(250)
  } catch {
    limpiar()

    for (const pista of flujo.getTracks()) {
      pista.stop()
    }

    throw new Error('No se pudo iniciar la grabación')
  }

  temporizadorMaximo = setTimeout(() => {
    if (grabadora.state !== 'inactive') {
      grabadora.stop()
    }
  }, DURACION_MAXIMA_GRABACION_MS)

  if (monitor && opciones.onSinHabla) {
    const inicio = Date.now()
    const alVencer = opciones.onSinHabla

    temporizadorSinHabla = setTimeout(() => {
      if (!debeCortarPorSinHabla(Date.now() - inicio, monitor.hablo(), MAX_ESPERA_SIN_HABLA_MS)) {
        return
      }

      if (grabadora.state !== 'inactive') {
        grabadora.stop()
      }

      alVencer()
    }, MAX_ESPERA_SIN_HABLA_MS)
  }

  return {
    detener: async () => {
      limpiar()

      if (grabadora.state !== 'inactive') {
        grabadora.stop()
      }

      return promesaDetencion
    },
    cancelar: () => {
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

interface OpcionesMonitorSilencio {
  onSilencio?: () => void
  silencioMs?: number
}

interface MonitorSilencio {
  detener: () => void
  hablo: () => boolean
}

function monitorearSilencio(
  flujo: MediaStream,
  opciones: OpcionesMonitorSilencio,
): MonitorSilencio {
  const contexto = new AudioContext()
  const analizador = contexto.createAnalyser()
  analizador.fftSize = 2048
  const fuente = contexto.createMediaStreamSource(flujo)
  fuente.connect(analizador)
  const datos = new Float32Array(analizador.fftSize)
  const silencioMs = opciones.silencioMs ?? SILENCIO_AUTODETENCION_MS

  const inicio = Date.now()
  let piso = 0
  let pisoBase = 0
  let sumaCalibracion = 0
  let muestrasCalibracion = 0
  let calibrando = true
  let inicioHabla: number | null = null
  let ultimoSonido = Date.now()
  let disparado = false
  let detenido = false

  const reanudar = () => {
    void contexto.resume().catch(() => undefined)
  }

  reanudar()

  if (contexto.state === 'suspended') {
    // En móvil el AudioContext puede arrancar suspendido y devolver ceros
    // hasta que hay un gesto del usuario.
    window.addEventListener('pointerdown', reanudar)
    window.addEventListener('touchstart', reanudar)
  }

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

    if (calibrando) {
      sumaCalibracion += rms
      muestrasCalibracion += 1
      piso = sumaCalibracion / muestrasCalibracion
      pisoBase = piso

      if (ahora - inicio < CALIBRACION_RUIDO_MS) {
        return
      }

      calibrando = false
      ultimoSonido = ahora
    }

    if (rms > calcularUmbralAdaptativo(piso, pisoBase)) {
      inicioHabla = inicioHabla ?? ahora
      ultimoSonido = ahora
      return
    }

    piso = piso * 0.95 + rms * 0.05

    const hablo = inicioHabla !== null && ahora - inicioHabla >= HABLA_MINIMA_MS

    if (opciones.onSilencio && hablo && ahora - ultimoSonido >= silencioMs) {
      disparado = true
      opciones.onSilencio()
    }
  }, INTERVALO_SONDEO_MS)

  return {
    hablo: () => inicioHabla !== null,
    detener: () => {
      if (detenido) {
        return
      }

      detenido = true
      window.clearInterval(identificador)
      window.removeEventListener('pointerdown', reanudar)
      window.removeEventListener('touchstart', reanudar)
      fuente.disconnect()
      void contexto.close().catch(() => undefined)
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
  let audio: AudioBuffer | null = null

  try {
    const datos = await archivo.arrayBuffer()
    audio = await contexto.decodeAudioData(datos)
  } catch {
    return archivo
  } finally {
    await contexto.close().catch(() => undefined)
  }

  if (!audio || audio.length === 0 || audio.duration <= 0) {
    throw new Error('El audio grabado está vacío')
  }

  const muestras = Math.max(1, Math.ceil(audio.duration * TASA_MUESTREO_WAV))
  const offline = new OfflineAudioContext(1, muestras, TASA_MUESTREO_WAV)
  const fuente = offline.createBufferSource()
  fuente.buffer = audio
  fuente.connect(offline.destination)
  fuente.start()

  const renderizado = await offline.startRendering()

  if (renderizado.length === 0) {
    throw new Error('El audio grabado está vacío')
  }

  return new Blob([codificarWav(renderizado)], { type: 'audio/wav' })
}

export interface AlternativaVoz {
  transcript: string
}

interface ResultadoVoz {
  length: number
  [indice: number]: AlternativaVoz
}

interface ListaResultadosVoz {
  length: number
  [indice: number]: ResultadoVoz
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
  onnomatch: (() => void) | null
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

function primeraTranscripcion(resultado: ResultadoVoz | undefined): string {
  if (!resultado) {
    return ''
  }

  for (let indice = 0; indice < resultado.length; indice += 1) {
    const texto = normalizarTranscripcion(resultado[indice]?.transcript)

    if (texto.length > 0) {
      return texto
    }
  }

  return ''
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
    actual.maxAlternatives = 3
    actual.continuous = false

    actual.onresult = (evento) => {
      finalizado = true
      clearTimeout(temporizador)
      const texto = primeraTranscripcion(evento.results[0])

      if (texto.length > 0) {
        resolver(texto)
        return
      }

      rechazar(new Error('No se escuchó ninguna frase'))
    }

    actual.onnomatch = () => {
      finalizado = true
      clearTimeout(temporizador)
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
