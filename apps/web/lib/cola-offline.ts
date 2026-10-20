// Cola local de envios de progreso que no llegaron al servidor por un fallo de
// red. Cada envio lleva una clave de idempotencia: reenviarlo no duplica XP ni
// tarjetas de repaso. La cola vive en localStorage y se vacia al recuperar la
// conexion.

import { z } from 'zod'

const CLAVE_ALMACEN = 'lingua:progreso-pendiente'
const CLAVE_HUELLAS = 'lingua:progreso-huellas'
const RETENCION_MAXIMA_MS = 7 * 24 * 60 * 60 * 1000

const esquemaEnvio = z.object({
  claveIdempotencia: z.string(),
  huella: z.string().optional(),
  cuerpo: z.record(z.string(), z.unknown()),
  creadoEn: z.number(),
})

const esquemaEnvios = z.array(esquemaEnvio)

const esquemaHuellas = z.record(z.string(), z.object({ clave: z.string(), creadoEn: z.number() }))

export type EnvioProgresoPendiente = z.infer<typeof esquemaEnvio>

let reenviando = false

function disponible(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function leerAlmacen<T>(clave: string, esquema: z.ZodType<T>, respaldo: T): T {
  if (!disponible()) {
    return respaldo
  }

  try {
    const crudo = window.localStorage.getItem(clave)

    if (!crudo) {
      return respaldo
    }

    const resultado = esquema.safeParse(JSON.parse(crudo))

    return resultado.success ? resultado.data : respaldo
  } catch {
    return respaldo
  }
}

function escribirJson(clave: string, valor: unknown): void {
  if (!disponible()) {
    return
  }

  try {
    window.localStorage.setItem(clave, JSON.stringify(valor))
  } catch {
    // Sin espacio o almacenamiento bloqueado: el envio inmediato sigue siendo
    // el camino principal y el error no debe romper la leccion.
  }
}

export function crearClaveIdempotencia(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  const bytes = new Uint8Array(16)

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
  } else {
    for (let indice = 0; indice < bytes.length; indice += 1) {
      bytes[indice] = Math.floor(Math.random() * 256)
    }
  }

  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

// Huella estable del cuerpo, sin la clave, para reutilizar la misma clave en
// un reintento manual del mismo envio.
export function huellaDeCuerpo(cuerpo: Record<string, unknown>): string {
  const copia = { ...cuerpo }
  delete copia.claveIdempotencia
  return JSON.stringify(copia)
}

export function obtenerClaveParaHuella(huella: string): string {
  const huellas = leerAlmacen(CLAVE_HUELLAS, esquemaHuellas, {})
  const existente = huellas[huella]

  if (existente && Date.now() - existente.creadoEn < RETENCION_MAXIMA_MS) {
    return existente.clave
  }

  const clave = crearClaveIdempotencia()
  huellas[huella] = { clave, creadoEn: Date.now() }
  escribirJson(CLAVE_HUELLAS, huellas)

  return clave
}

export function olvidarHuella(huella: string): void {
  const huellas = leerAlmacen(CLAVE_HUELLAS, esquemaHuellas, {})

  if (huella in huellas) {
    delete huellas[huella]
    escribirJson(CLAVE_HUELLAS, huellas)
  }
}

export function leerEnviosPendientes(): EnvioProgresoPendiente[] {
  const envios = leerAlmacen(CLAVE_ALMACEN, esquemaEnvios, [])
  const vigentes = envios.filter((envio) => Date.now() - envio.creadoEn < RETENCION_MAXIMA_MS)

  if (vigentes.length !== envios.length) {
    escribirJson(CLAVE_ALMACEN, vigentes)
  }

  return vigentes
}

export function encolarEnvio(cuerpo: Record<string, unknown>): void {
  const clave = cuerpo.claveIdempotencia

  if (typeof clave !== 'string' || clave.length === 0) {
    return
  }

  const envios = leerEnviosPendientes()

  if (envios.some((envio) => envio.claveIdempotencia === clave)) {
    return
  }

  envios.push({
    claveIdempotencia: clave,
    huella: huellaDeCuerpo(cuerpo),
    cuerpo,
    creadoEn: Date.now(),
  })
  escribirJson(CLAVE_ALMACEN, envios)
}

function quitarEnvio(clave: string): void {
  const envios = leerEnviosPendientes().filter((envio) => envio.claveIdempotencia !== clave)
  escribirJson(CLAVE_ALMACEN, envios)
}

// Reenvia la cola en orden. Un fallo de red detiene el proceso para no perder
// el orden; un error definitivo del servidor descarta el envio para que no
// quede bloqueando la cola para siempre.
export async function reenviarEnviosPendientes(): Promise<number> {
  if (reenviando || !disponible() || navigator.onLine === false) {
    return 0
  }

  reenviando = true
  let enviados = 0

  try {
    for (const envio of leerEnviosPendientes()) {
      let respuesta: Response

      try {
        respuesta = await fetch('/api/progreso', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(envio.cuerpo),
        })
      } catch {
        break
      }

      if (respuesta.ok) {
        quitarEnvio(envio.claveIdempotencia)
        olvidarHuella(envio.huella ?? huellaDeCuerpo(envio.cuerpo))
        enviados += 1
        continue
      }

      // Otro envio con la misma clave se esta procesando, la sesion expiro o
      // el servidor no esta disponible: se conserva para el proximo intento.
      if (
        respuesta.status === 401 ||
        respuesta.status === 409 ||
        respuesta.status === 429 ||
        respuesta.status >= 500
      ) {
        break
      }

      quitarEnvio(envio.claveIdempotencia)
      olvidarHuella(envio.huella ?? huellaDeCuerpo(envio.cuerpo))
    }
  } finally {
    reenviando = false
  }

  return enviados
}

export function iniciarSincronizacionProgreso(): () => void {
  if (!disponible()) {
    return () => undefined
  }

  const alRecuperar = () => {
    void reenviarEnviosPendientes()
  }

  window.addEventListener('online', alRecuperar)
  window.addEventListener('focus', alRecuperar)
  void reenviarEnviosPendientes()

  return () => {
    window.removeEventListener('online', alRecuperar)
    window.removeEventListener('focus', alRecuperar)
  }
}
