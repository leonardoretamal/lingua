// Cliente del motor TinyASR en el navegador: carga el Wasm y el modelo una vez,
// abre y cierra sesiones de reconocimiento y reenvía los eventos al hook.

import { fraccionGlobal, obtenerArchivoModelo } from './almacen'
import { TINYASR, esTinyAsrCompatible, type ClaveArchivoModelo } from './modelos'
import { normalizarEventos, type EventoReconocimiento } from './protocolo'

export interface OpcionesMotor {
  onProgreso?: (fraccion: number) => void
}

export interface OpcionesSesion {
  idioma?: string
  onEventos: (eventos: EventoReconocimiento[]) => void
}

export interface MotorTinyAsr {
  iniciarSesion: (opciones: OpcionesSesion) => Promise<void>
  empujarAudio: (muestras: Float32Array) => void
  detenerSesion: () => Promise<void>
  cancelarSesion: () => Promise<void>
  cerrar: () => void
}

interface Espera {
  resolver: () => void
  rechazar: (error: Error) => void
  temporizador: ReturnType<typeof setTimeout>
}

interface MensajeWorker {
  tipo: string
  eventos?: unknown
  final?: boolean
  mensaje?: string
}

function esMensajeWorker(valor: unknown): valor is MensajeWorker {
  return (
    typeof valor === 'object' && valor !== null && 'tipo' in valor && typeof valor.tipo === 'string'
  )
}

export function esTinyAsrSoportado(): boolean {
  if (typeof window === 'undefined') {
    return false
  }

  return esTinyAsrCompatible({
    navegador: true,
    webAssembly: typeof WebAssembly === 'object' && typeof WebAssembly.validate === 'function',
    audioWorklet: typeof AudioWorkletNode !== 'undefined',
    audioContext: typeof AudioContext !== 'undefined',
    cacheStorage: typeof caches !== 'undefined',
    cryptoSubtle: typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined',
    decompressionStream: typeof DecompressionStream !== 'undefined',
    webWorker: typeof Worker !== 'undefined',
    getUserMedia:
      typeof navigator !== 'undefined' &&
      typeof navigator.mediaDevices?.getUserMedia === 'function',
    fetch: typeof fetch === 'function',
  })
}

async function cargarWasm(): Promise<ArrayBuffer> {
  for (const ruta of [TINYASR.wasm.relajado, TINYASR.wasm.base]) {
    try {
      const respuesta = await fetch(ruta)

      if (!respuesta.ok) {
        continue
      }

      const bytes = await respuesta.arrayBuffer()

      if (WebAssembly.validate(bytes)) {
        return bytes
      }
    } catch {
      // Se intenta la siguiente variante del Wasm.
    }
  }

  throw new Error('El motor de reconocimiento no esta disponible en este navegador')
}

let motorPromesa: Promise<MotorTinyAsr> | null = null
let motorActivo: MotorTinyAsr | null = null
let progresoGuardado = 0
const suscriptoresProgreso = new Set<(fraccion: number) => void>()

function notificarProgreso(fraccion: number) {
  progresoGuardado = Math.max(progresoGuardado, fraccion)

  for (const suscriptor of suscriptoresProgreso) {
    suscriptor(progresoGuardado)
  }
}

function invalidarMotor() {
  motorPromesa = null
  progresoGuardado = 0

  if (motorActivo) {
    const actual = motorActivo
    motorActivo = null
    actual.cerrar()
  }
}

async function crearMotor(): Promise<MotorTinyAsr> {
  const wasm = await cargarWasm()
  const vad = await obtenerArchivoModelo('vad', ({ recibido }) => {
    notificarProgreso(fraccionGlobal(recibido, []))
  })
  const coreano = await obtenerArchivoModelo('coreano', ({ recibido }) => {
    const completados: ClaveArchivoModelo[] = ['vad']
    notificarProgreso(fraccionGlobal(recibido, completados))
  })

  notificarProgreso(1)

  const worker = new Worker(TINYASR.worker)
  const esperas = new Map<string, Espera[]>()
  let callbackEventos: ((eventos: EventoReconocimiento[]) => void) | null = null
  let cerrado = false

  function resolverTipo(tipo: string) {
    const lista = esperas.get(tipo)

    if (!lista || lista.length === 0) {
      return
    }

    const siguiente = lista.shift()

    if (siguiente) {
      clearTimeout(siguiente.temporizador)
      siguiente.resolver()
    }
  }

  function rechazarTodo(mensaje: string) {
    for (const lista of esperas.values()) {
      for (const espera of lista) {
        clearTimeout(espera.temporizador)
        espera.rechazar(new Error(mensaje))
      }
    }

    esperas.clear()
  }

  function romper(mensaje: string) {
    if (cerrado) {
      return
    }

    cerrado = true
    rechazarTodo(mensaje)
    worker.terminate()
    invalidarMotor()
  }

  worker.onerror = () => {
    romper('El motor de reconocimiento se detuvo')
  }

  worker.onmessageerror = () => {
    romper('El motor de reconocimiento devolvio un mensaje ilegible')
  }

  worker.onmessage = (evento: MessageEvent) => {
    if (!esMensajeWorker(evento.data)) {
      return
    }

    const mensaje = evento.data

    if (mensaje.tipo === 'eventos') {
      const eventos = normalizarEventos(mensaje.eventos)
      callbackEventos?.(eventos)
      return
    }

    if (mensaje.tipo === 'error') {
      romper(mensaje.mensaje ?? 'El motor de reconocimiento fallo')
      return
    }

    resolverTipo(mensaje.tipo)
  }

  function esperar(tipo: string, tiempoMaximoMs: number): Promise<void> {
    return new Promise<void>((resolver, rechazar) => {
      const temporizador = setTimeout(() => {
        const lista = esperas.get(tipo)
        const filtrada = lista?.filter((espera) => espera.temporizador !== temporizador) ?? []
        esperas.set(tipo, filtrada)
        rechazar(new Error('El motor de reconocimiento tardo demasiado'))
        romper('Tiempo de espera agotado')
      }, tiempoMaximoMs)

      const lista = esperas.get(tipo) ?? []
      lista.push({ resolver, rechazar: rechazar, temporizador })
      esperas.set(tipo, lista)
    })
  }

  function publicar(
    tipo: string,
    datos: Record<string, unknown>,
    transferibles: Transferable[] = [],
  ) {
    if (cerrado) {
      return
    }

    worker.postMessage({ tipo, ...datos }, transferibles)
  }

  function exigirAbierto() {
    if (cerrado) {
      throw new Error('El motor de reconocimiento no esta disponible')
    }
  }

  const motor: MotorTinyAsr = {
    iniciarSesion: async ({ idioma = TINYASR.idioma, onEventos }) => {
      exigirAbierto()
      callbackEventos = onEventos
      const espera = esperar('sesion-iniciada', 15000)
      publicar('iniciar-sesion', { idioma })
      await espera
    },
    empujarAudio: (muestras) => {
      if (cerrado || muestras.length === 0) {
        return
      }

      publicar('audio', { muestras })
    },
    detenerSesion: async () => {
      exigirAbierto()
      const espera = esperar('sesion-detenida', 60000)
      publicar('detener-sesion', {})
      await espera
    },
    cancelarSesion: async () => {
      if (cerrado) {
        return
      }

      const espera = esperar('sesion-detenida', 10000)
      publicar('cancelar-sesion', {})
      await espera
    },
    cerrar: () => {
      if (cerrado) {
        return
      }

      cerrado = true
      rechazarTodo('El motor de reconocimiento se cerro')
      worker.terminate()
    },
  }

  try {
    const listo = esperar('motor-listo', 20000)
    publicar('iniciar-motor', { wasm, vad }, [wasm, vad])
    await listo

    const modelo = esperar('modelo-cargado', 90000)
    publicar('cargar-modelo', { datos: coreano }, [coreano])
    await modelo
  } catch (error) {
    romper('El motor de reconocimiento no inicio')
    throw error
  }

  motorActivo = motor
  return motor
}

export function cargarMotorTinyAsr(opciones: OpcionesMotor = {}): Promise<MotorTinyAsr> {
  if (opciones.onProgreso) {
    suscriptoresProgreso.add(opciones.onProgreso)
    opciones.onProgreso(progresoGuardado)

    if (motorPromesa && progresoGuardado >= 1) {
      suscriptoresProgreso.delete(opciones.onProgreso)
    }
  }

  if (!motorPromesa) {
    motorPromesa = crearMotor().catch((error: unknown) => {
      motorPromesa = null
      progresoGuardado = 0
      throw error
    })
  }

  if (motorPromesa) {
    void motorPromesa.then(
      () => {
        if (opciones.onProgreso) {
          suscriptoresProgreso.delete(opciones.onProgreso)
        }
      },
      () => {
        if (opciones.onProgreso) {
          suscriptoresProgreso.delete(opciones.onProgreso)
        }
      },
    )
  }

  return motorPromesa
}
