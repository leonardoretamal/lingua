import { peticionJson } from './peticion-json'

export interface SuscripcionSerializada {
  endpoint: string
  expirationTime: number | null
  keys: {
    p256dh: string
    auth: string
  }
}

export function haySoportePush(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export async function obtenerRegistroPush(): Promise<ServiceWorkerRegistration | null> {
  if (!haySoportePush()) {
    return null
  }

  const registro = await navigator.serviceWorker.getRegistration()
  return registro ?? null
}

function claveBase64AArreglo(base64: string): Uint8Array<ArrayBuffer> {
  const relleno = '='.repeat((4 - (base64.length % 4)) % 4)
  const normalizado = (base64 + relleno).replace(/-/g, '+').replace(/_/g, '/')
  const crudo = atob(normalizado)
  const arreglo = new Uint8Array(new ArrayBuffer(crudo.length))

  for (let indice = 0; indice < crudo.length; indice += 1) {
    arreglo[indice] = crudo.charCodeAt(indice)
  }

  return arreglo
}

export async function suscribirDispositivo(clavePublica: string): Promise<PushSubscription> {
  const registro = await obtenerRegistroPush()

  if (!registro) {
    throw new Error(
      'El modo sin conexión todavía no está listo. Recarga la página e inténtalo de nuevo.',
    )
  }

  const existente = await registro.pushManager.getSubscription()

  if (existente) {
    return existente
  }

  return registro.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: claveBase64AArreglo(clavePublica),
  })
}

export async function desuscribirDispositivo(): Promise<string | null> {
  const registro = await obtenerRegistroPush()

  if (!registro) {
    return null
  }

  const actual = await registro.pushManager.getSubscription()

  if (!actual) {
    return null
  }

  const endpoint = actual.endpoint
  await actual.unsubscribe()
  return endpoint
}

export function serializarSuscripcion(suscripcion: PushSubscription): SuscripcionSerializada {
  const json = suscripcion.toJSON()

  return {
    endpoint: suscripcion.endpoint,
    expirationTime: suscripcion.expirationTime,
    keys: {
      p256dh: json.keys?.p256dh ?? '',
      auth: json.keys?.auth ?? '',
    },
  }
}

export async function registrarSuscripcionEnServidor(
  suscripcion: SuscripcionSerializada,
  hora: number,
  zonaHoraria: string,
): Promise<void> {
  await peticionJson('/api/push/suscribir', { suscripcion, hora, zonaHoraria })
}

export async function eliminarSuscripcionEnServidor(endpoint: string): Promise<void> {
  await peticionJson('/api/push/desuscribir', { endpoint })
}

export async function guardarPreferenciasRecordatorio(datos: {
  habilitado: boolean
  hora: number
  zonaHoraria: string
}): Promise<void> {
  await peticionJson('/api/push/preferencias', datos)
}

export function zonaHorariaActual(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Lima'
  } catch {
    return 'America/Lima'
  }
}
