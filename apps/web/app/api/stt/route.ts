import { NextResponse } from 'next/server'
import { z } from 'zod'

import { obtenerVariableIaRequerida, variableIaDisponible } from '@/lib/entorno'
import { ErrorProveedoresIa } from '@/lib/ia/errores'
import { consumirLimite } from '@/lib/ia/limite'
import { registrar } from '@/lib/registro'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 20
const TAMANO_MAXIMO_BYTES = 25 * 1024 * 1024
// Dos proveedores con 20 s cada uno caben dentro del timeout de 45 s del
// cliente, asi el respaldo de Cohere no se corta cuando Groq se cuelga.
const TIEMPO_MAXIMO_MS = 20000

const EXTENSIONES_PERMITIDAS: Record<string, string> = {
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
  'audio/mpeg': 'mp3',
  'audio/mpga': 'mpga',
  'audio/flac': 'flac',
}

const esquemaRespuestaTranscripcion = z.object({ text: z.string() })

type ProveedorTranscripcion = 'groq' | 'cohere'

function describirExcepcion(excepcion: unknown): string {
  return excepcion instanceof Error ? (excepcion.message.split('\n')[0] ?? '') : 'error desconocido'
}

async function transcribirConGroq(
  archivo: File,
  extension: string,
  clave: string,
): Promise<string> {
  const datos = new FormData()
  datos.append('model', 'whisper-large-v3-turbo')
  datos.append('language', 'ko')
  datos.append('response_format', 'json')
  datos.append('temperature', '0')
  datos.append('file', archivo, `audio.${extension}`)

  const respuesta = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${clave}` },
    body: datos,
    signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
  })

  if (!respuesta.ok) {
    const detalle = await respuesta.text()
    throw new Error(`Groq respondió ${respuesta.status}: ${detalle.slice(0, 200)}`)
  }

  const resultado = esquemaRespuestaTranscripcion.safeParse(await respuesta.json())

  if (!resultado.success) {
    throw new Error('Groq devolvió un formato inesperado')
  }

  return resultado.data.text
}

async function transcribirConCohere(
  archivo: File,
  extension: string,
  clave: string,
): Promise<string> {
  const datos = new FormData()
  datos.append('model', 'cohere-transcribe-03-2026')
  datos.append('language', 'ko')
  datos.append('file', archivo, `audio.${extension}`)

  const respuesta = await fetch('https://api.cohere.com/v2/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${clave}` },
    body: datos,
    signal: AbortSignal.timeout(TIEMPO_MAXIMO_MS),
  })

  if (!respuesta.ok) {
    const detalle = await respuesta.text()
    throw new Error(`Cohere respondió ${respuesta.status}: ${detalle.slice(0, 200)}`)
  }

  const resultado = esquemaRespuestaTranscripcion.safeParse(await respuesta.json())

  if (!resultado.success) {
    throw new Error('Cohere devolvió un formato inesperado')
  }

  return resultado.data.text
}

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`stt:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const formulario = await peticion.formData()
  const archivo = formulario.get('audio')

  if (!(archivo instanceof File)) {
    return NextResponse.json({ error: 'Falta el archivo de audio' }, { status: 400 })
  }

  const tipo = archivo.type.split(';')[0]?.trim() ?? ''
  const extension = EXTENSIONES_PERMITIDAS[tipo]

  if (!extension) {
    return NextResponse.json({ error: 'Formato de audio no admitido' }, { status: 400 })
  }

  if (archivo.size === 0 || archivo.size > TAMANO_MAXIMO_BYTES) {
    return NextResponse.json({ error: 'El audio debe pesar menos de 25 MB' }, { status: 400 })
  }

  const intentos: Array<{
    proveedor: ProveedorTranscripcion
    ejecutar: () => Promise<string>
  }> = []

  if (variableIaDisponible('GROQ_API_KEY')) {
    const clave = obtenerVariableIaRequerida('GROQ_API_KEY')
    intentos.push({
      proveedor: 'groq',
      ejecutar: () => transcribirConGroq(archivo, extension, clave),
    })
  }

  if (variableIaDisponible('COHERE_API_KEY')) {
    const clave = obtenerVariableIaRequerida('COHERE_API_KEY')
    intentos.push({
      proveedor: 'cohere',
      ejecutar: () => transcribirConCohere(archivo, extension, clave),
    })
  }

  for (const intento of intentos) {
    const inicio = Date.now()

    try {
      const texto = (await intento.ejecutar()).trim()

      return NextResponse.json({
        texto,
        latenciaMs: Date.now() - inicio,
        proveedor: intento.proveedor,
      })
    } catch (excepcion) {
      registrar('error', {
        evento: 'error_stt',
        datos: {
          proveedor: intento.proveedor,
          mensaje: describirExcepcion(excepcion),
        },
      })
    }
  }

  throw new ErrorProveedoresIa('Los servicios de transcripción no respondieron')
})
