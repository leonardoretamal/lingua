import { encolarEnvio, huellaDeCuerpo, olvidarHuella, obtenerClaveParaHuella } from './cola-offline'
import { leerCuerpo, mensajeDeError, peticionJson } from './peticion-json'
import {
  esquemaRespuestaPreferenciasAmpliada,
  type SolicitudPreferenciasAmpliada,
  type RespuestaPreferenciasAmpliada,
} from './preferencias-esquemas'
import {
  esquemaRespuestaProgreso,
  type ResultadoEjercicioProgreso,
  type ResumenProgreso,
} from './progreso-esquemas'

interface CuerpoProgreso {
  modo: 'leccion' | 'repaso' | 'chat' | 'llamada'
  leccionSlug?: string
  resultados?: ResultadoEjercicioProgreso[]
  verificacionId?: string
}

class ErrorProgreso extends Error {
  readonly reintentable: boolean

  constructor(mensaje: string, reintentable: boolean) {
    super(mensaje)
    this.name = 'ErrorProgreso'
    this.reintentable = reintentable
  }
}

async function peticionProgreso(cuerpo: Record<string, unknown>): Promise<unknown> {
  let respuesta: Response

  try {
    respuesta = await fetch('/api/progreso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    })
  } catch {
    throw new ErrorProgreso('Sin conexión. Tu progreso quedó en la cola local.', true)
  }

  const datos = await leerCuerpo(respuesta)

  if (!respuesta.ok) {
    throw new ErrorProgreso(
      mensajeDeError(datos) ?? 'No se pudo completar la solicitud',
      respuesta.status === 409 || respuesta.status === 429 || respuesta.status >= 500,
    )
  }

  return datos
}

// Envia el progreso con una clave estable por cuerpo. Si la red falla, el
// envio se guarda en la cola local con esa misma clave: reintentarlo no
// duplica XP ni tarjetas.
async function enviarProgreso(cuerpo: CuerpoProgreso): Promise<ResumenProgreso> {
  const base = cuerpo as unknown as Record<string, unknown>
  const huella = huellaDeCuerpo(base)
  const claveIdempotencia = obtenerClaveParaHuella(huella)
  const solicitud = { ...base, claveIdempotencia }

  try {
    const datos = await peticionProgreso(solicitud)
    const resultado = esquemaRespuestaProgreso.safeParse(datos)

    if (!resultado.success) {
      throw new Error('El progreso no tuvo el formato esperado')
    }

    olvidarHuella(huella)
    return resultado.data.resumen
  } catch (excepcion) {
    if (excepcion instanceof ErrorProgreso && excepcion.reintentable) {
      encolarEnvio(solicitud)
      throw new Error(`${excepcion.message} Lo reintentaremos automáticamente.`)
    }

    olvidarHuella(huella)
    throw excepcion
  }
}

export async function guardarProgresoLeccion(
  leccionSlug: string,
  resultados: ResultadoEjercicioProgreso[],
): Promise<ResumenProgreso> {
  return enviarProgreso({ modo: 'leccion', leccionSlug, resultados })
}

export async function guardarProgresoRepaso(
  resultados: ResultadoEjercicioProgreso[],
): Promise<ResumenProgreso> {
  return enviarProgreso({ modo: 'repaso', resultados })
}

export async function guardarProgresoChat(
  leccionSlug: string,
  verificacionId: string,
): Promise<ResumenProgreso> {
  return enviarProgreso({ modo: 'chat', leccionSlug, verificacionId })
}

export async function guardarProgresoLlamada(
  leccionSlug: string,
  verificacionId: string,
): Promise<ResumenProgreso> {
  return enviarProgreso({ modo: 'llamada', leccionSlug, verificacionId })
}

export async function guardarPreferencias(
  datos: SolicitudPreferenciasAmpliada,
): Promise<RespuestaPreferenciasAmpliada> {
  const respuesta = await peticionJson('/api/preferencias', datos)
  const resultado = esquemaRespuestaPreferenciasAmpliada.safeParse(respuesta)

  if (!resultado.success) {
    throw new Error('Las preferencias no tuvieron el formato esperado')
  }

  return resultado.data
}

// Reprograma una tarjeta que se respondio como interludio dentro de una
// leccion. No modifica el progreso ni el XP de la leccion. Es un ajuste
// secundario: si falla, la tarjeta sigue vencida y el cierre de la sesion no se
// bloquea, que es lo importante cuando no hay conexion.
export async function guardarRespuestaRepaso(
  ejercicioId: string,
  puntaje: number,
): Promise<boolean> {
  try {
    const datos = await peticionJson('/api/repaso/responder', { ejercicioId, puntaje })
    return Boolean(
      datos && typeof datos === 'object' && 'actualizada' in datos && datos.actualizada,
    )
  } catch {
    return false
  }
}
