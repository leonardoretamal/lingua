import { NextResponse } from 'next/server'
import { z } from 'zod'

import { obtenerVariableIaRequerida } from '@/lib/entorno'
import { ErrorProveedoresIa } from '@/lib/ia/errores'
import { consumirLimite } from '@/lib/ia/limite'
import { registrar } from '@/lib/registro'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 20
const TAMANO_MAXIMO_BYTES = 25 * 1024 * 1024

const EXTENSIONES_PERMITIDAS: Record<string, string> = {
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
  'audio/mpeg': 'mp3',
  'audio/mpga': 'mpga',
  'audio/flac': 'flac',
}

const esquemaRespuestaCohere = z.object({ text: z.string() })

function describirExcepcion(excepcion: unknown): string {
  return excepcion instanceof Error ? (excepcion.message.split('\n')[0] ?? '') : 'error desconocido'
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

  const clave = obtenerVariableIaRequerida('COHERE_API_KEY')
  const datos = new FormData()
  datos.append('model', 'cohere-transcribe-03-2026')
  datos.append('language', 'ko')
  datos.append('file', archivo, `audio.${extension}`)

  const inicio = Date.now()
  let respuesta: Response

  try {
    respuesta = await fetch('https://api.cohere.com/v2/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clave}` },
      body: datos,
      signal: AbortSignal.timeout(30000),
    })
  } catch (excepcion) {
    registrar('error', {
      evento: 'error_stt',
      datos: { mensaje: describirExcepcion(excepcion) },
    })
    throw new ErrorProveedoresIa('No se pudo contactar al servicio de transcripción')
  }

  if (!respuesta.ok) {
    const detalle = await respuesta.text()
    registrar('error', {
      evento: 'error_stt',
      datos: { estado: respuesta.status, detalle: detalle.slice(0, 200) },
    })
    throw new ErrorProveedoresIa('El servicio de transcripción rechazó el audio')
  }

  const datosCrudos: unknown = await respuesta.json()
  const resultado = esquemaRespuestaCohere.safeParse(datosCrudos)

  if (!resultado.success) {
    registrar('error', { evento: 'error_stt', datos: { mensaje: 'respuesta inesperada' } })
    throw new ErrorProveedoresIa('La transcripción no tuvo el formato esperado')
  }

  return NextResponse.json({
    texto: resultado.data.text,
    latenciaMs: Date.now() - inicio,
  })
})
