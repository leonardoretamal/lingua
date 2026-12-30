// Adaptacion del worker oficial de TinyASR (web/index.html) para un solo hilo
// y el idioma coreano. Origen y licencia en ASSETS-LICENCIAS.md.

let motor = null
let vad = null
let modelo = 0
let sesion = 0
const ANCHO_HAZ = 1

function memoria() {
  return new Uint8Array(motor.memory.buffer)
}

function leerTexto(puntero) {
  if (!puntero) return ''
  const datos = memoria()
  let fin = puntero
  while (datos[fin]) fin += 1
  return new TextDecoder().decode(datos.slice(puntero, fin))
}

function reservar(datos) {
  const puntero = motor.tinyasr_alloc(datos.length)
  memoria().set(datos, puntero)
  return [puntero, datos.length]
}

function reservarTexto(texto) {
  return reservar(new TextEncoder().encode(texto + '\0'))
}

function liberar(par) {
  motor.tinyasr_dealloc(par[0], par[1])
}

function conPcm(muestras, funcion) {
  const puntero = motor.tinyasr_alloc(muestras.length * 4)
  new Float32Array(motor.memory.buffer, puntero, muestras.length).set(muestras)
  try {
    return funcion(puntero)
  } finally {
    motor.tinyasr_dealloc(puntero, muestras.length * 4)
  }
}

function cargarModelo(datos) {
  const asr = reservar(new Uint8Array(datos))
  const vadPtr = reservar(vad)
  const error = motor.tinyasr_alloc(256)
  const puntero = motor.tinyasr_load(asr[0], asr[1], vadPtr[0], vadPtr[1], error, 256)
  liberar(asr)
  liberar(vadPtr)
  const mensaje = leerTexto(error)
  motor.tinyasr_dealloc(error, 256)
  if (!puntero) throw new Error(mensaje || 'No se pudo cargar el modelo')
  modelo = puntero
}

function liberarSesion(conEventos) {
  if (!sesion) return []
  let eventos = []
  if (conEventos) {
    eventos = JSON.parse(leerTexto(motor.tinyasr_session_finish(sesion)))
  }
  motor.tinyasr_session_free(sesion)
  sesion = 0
  return eventos
}

function crearSesion(idioma) {
  if (!modelo) throw new Error('El modelo no esta cargado')
  liberarSesion(false)
  const codigo = reservarTexto(idioma || '')
  const error = motor.tinyasr_alloc(512)
  memoria()[error] = 0
  const puntero = motor.tinyasr_session_new(
    modelo,
    codigo[0],
    motor.tinyasr_clock(),
    ANCHO_HAZ,
    0,
    error,
    512,
  )
  const mensaje = leerTexto(error)
  liberar(codigo)
  motor.tinyasr_dealloc(error, 512)
  if (!puntero) throw new Error(mensaje || 'No se pudo iniciar la sesion')
  sesion = puntero
}

onmessage = (evento) => {
  const mensaje = evento.data

  try {
    if (mensaje.tipo === 'iniciar-motor') {
      vad = new Uint8Array(mensaje.vad)
      const modulo = new WebAssembly.Module(mensaje.wasm)
      motor = new WebAssembly.Instance(modulo, {
        env: { now: () => performance.now() / 1000 },
      }).exports
      postMessage({ tipo: 'motor-listo' })
    } else if (mensaje.tipo === 'cargar-modelo') {
      cargarModelo(mensaje.datos)
      postMessage({ tipo: 'modelo-cargado' })
    } else if (mensaje.tipo === 'iniciar-sesion') {
      crearSesion(mensaje.idioma)
      postMessage({ tipo: 'sesion-iniciada' })
    } else if (mensaje.tipo === 'audio') {
      if (!sesion) return
      const eventos = conPcm(mensaje.muestras, (puntero) =>
        JSON.parse(leerTexto(motor.tinyasr_session_push(sesion, puntero, mensaje.muestras.length))),
      )
      postMessage({ tipo: 'eventos', eventos, final: false })
    } else if (mensaje.tipo === 'detener-sesion') {
      const eventos = liberarSesion(true)
      postMessage({ tipo: 'eventos', eventos, final: true })
      postMessage({ tipo: 'sesion-detenida' })
    } else if (mensaje.tipo === 'cancelar-sesion') {
      liberarSesion(false)
      postMessage({ tipo: 'sesion-detenida' })
    }
  } catch (error) {
    postMessage({
      tipo: 'error',
      mensaje: error instanceof Error ? error.message : String(error),
    })
  }
}
