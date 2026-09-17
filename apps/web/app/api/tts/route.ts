import { NextResponse } from 'next/server'
import { z } from 'zod'

import { obtenerEntornoServidor } from '@/lib/entorno'
import { ErrorConfiguracionIa, ErrorProveedoresIa } from '@/lib/ia/errores'
import { consumirLimite } from '@/lib/ia/limite'
import { registrar } from '@/lib/registro'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 60

const esquemaSolicitudTts = z.object({
  texto: z.string().min(1).max(500),
  idioma: z.literal('ko').default('ko'),
})

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`tts:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudTts.parse(await peticion.json())
  const { VOICECAFE_TTS_URL } = obtenerEntornoServidor()

  if (!VOICECAFE_TTS_URL) {
    throw new ErrorConfiguracionIa(['VOICECAFE_TTS_URL'])
  }

  let respuesta: Response

  try {
    respuesta = await fetch(VOICECAFE_TTS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto: solicitud.texto, idioma: solicitud.idioma }),
      signal: AbortSignal.timeout(15000),
    })
  } catch (excepcion) {
    registrar('error', {
      evento: 'error_tts',
      datos: {
        mensaje:
          excepcion instanceof Error
            ? (excepcion.message.split('\n')[0] ?? '')
            : 'error desconocido',
      },
    })
    throw new ErrorProveedoresIa('No se pudo contactar al servicio de voz')
  }

  if (!respuesta.ok) {
    registrar('error', { evento: 'error_tts', datos: { estado: respuesta.status } })
    throw new ErrorProveedoresIa('El servicio de voz rechazó la solicitud')
  }

  const tipoContenido = respuesta.headers.get('content-type') ?? ''

  if (!tipoContenido.startsWith('audio/')) {
    registrar('error', { evento: 'error_tts', datos: { mensaje: 'respuesta sin audio' } })
    throw new ErrorProveedoresIa('El servicio de voz no devolvió audio')
  }

  return new Response(respuesta.body, {
    status: 200,
    headers: {
      'Content-Type': tipoContenido,
      'Cache-Control': 'private, max-age=3600',
    },
  })
})
