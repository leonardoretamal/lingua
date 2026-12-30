// Captura del micrófono con AudioWorklet: remuestrea al vuelo a 16 kHz y
// entrega piezas de 40 ms (640 muestras), el mismo formato que usa TinyASR.

import { TINYASR } from './modelos'

const RESTRICCIONES_AUDIO: MediaTrackConstraints = {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true,
  channelCount: 1,
}

const CODIGO_WORKLET = `
class CapturaLingua extends AudioWorkletProcessor {
  constructor() {
    super()
    this.r = sampleRate / 16000
    this.t = 0
    this.p = 0
    this.q = 0
    this.o = []
  }

  process(entrada) {
    const c = entrada[0][0]
    if (!c) return true
    const r = this.r
    const n = c.length
    const x = new Float32Array(n)
    for (let j = 0; j < n; j++) {
      const a = j > 0 ? c[j - 1] : this.p
      const b = c[j]
      const d = j + 1 < n ? c[j + 1] : c[j]
      x[j] = r >= 2 ? (a + b + d) / 3 : b
    }
    let t = this.t
    while (t < n - 1) {
      const k = Math.floor(t)
      const f = t - k
      const a = k < 0 ? this.q : x[k]
      this.o.push(a + (x[k + 1] - a) * f)
      t += r
    }
    this.t = t - n
    this.p = c[n - 1]
    this.q = x[n - 1]
    if (this.o.length >= ${TINYASR.muestrasPorPieza}) {
      const pieza = Float32Array.from(this.o)
      this.o = []
      this.port.postMessage(pieza, [pieza.buffer])
    }
    return true
  }
}

registerProcessor('captura-lingua', CapturaLingua)
`

export interface OpcionesCaptura {
  onPieza: (muestras: Float32Array) => void
}

export interface CapturaMicrofono {
  detener: () => Promise<void>
}

export async function iniciarCapturaMicrofono(
  opciones: OpcionesCaptura,
): Promise<CapturaMicrofono> {
  if (!navigator.mediaDevices?.getUserMedia) {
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

  const contexto = new AudioContext()
  const urlModulo = URL.createObjectURL(new Blob([CODIGO_WORKLET], { type: 'text/javascript' }))
  let nodo: AudioWorkletNode | null = null
  let fuente: MediaStreamAudioSourceNode | null = null
  let detenida = false

  const reanudar = () => {
    void contexto.resume().catch(() => undefined)
  }

  async function soltar() {
    if (detenida) {
      return
    }

    detenida = true
    window.removeEventListener('pointerdown', reanudar)
    window.removeEventListener('touchstart', reanudar)

    if (nodo) {
      nodo.port.onmessage = null
      nodo.disconnect()
      nodo = null
    }

    if (fuente) {
      fuente.disconnect()
      fuente = null
    }

    for (const pista of flujo.getTracks()) {
      pista.stop()
    }

    await contexto.close().catch(() => undefined)
  }

  try {
    await contexto.audioWorklet.addModule(urlModulo)
    URL.revokeObjectURL(urlModulo)
    fuente = contexto.createMediaStreamSource(flujo)
    nodo = new AudioWorkletNode(contexto, 'captura-lingua')
    nodo.port.onmessage = (evento: MessageEvent<Float32Array>) => {
      if (!detenida && evento.data instanceof Float32Array) {
        opciones.onPieza(evento.data)
      }
    }
    fuente.connect(nodo)

    if (contexto.state === 'suspended') {
      reanudar()
      window.addEventListener('pointerdown', reanudar)
      window.addEventListener('touchstart', reanudar)
    }
  } catch (excepcion) {
    await soltar()
    URL.revokeObjectURL(urlModulo)
    throw excepcion
  }

  return { detener: soltar }
}
