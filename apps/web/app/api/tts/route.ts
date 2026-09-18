import { NextResponse } from 'next/server'
import { z } from 'zod'

import { obtenerVariableIaRequerida } from '@/lib/entorno'
import { ErrorProveedoresIa } from '@/lib/ia/errores'
import { consumirLimite } from '@/lib/ia/limite'
import { registrar } from '@/lib/registro'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 60
const MODELO_TTS = 'gemini-3.1-flash-tts-preview'
const FRECUENCIA_POR_DEFECTO = 24000
const CANALES_POR_DEFECTO = 1

const VOCES_POR_IDIOMA = {
  ko: 'Kore',
} as const

const esquemaSolicitudTts = z.object({
  texto: z.string().min(1).max(500),
  idioma: z.literal('ko').default('ko'),
})

const esquemaRespuestaTts = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z.array(
            z.object({
              inlineData: z
                .object({
                  mimeType: z.string(),
                  data: z.string().min(1),
                })
                .optional(),
            }),
          ),
        }),
      }),
    )
    .min(1),
})

function interpretarFormatoAudio(mimeType: string): { frecuencia: number; canales: number } {
  const frecuencia = Number(/rate=(\d+)/.exec(mimeType)?.[1] ?? FRECUENCIA_POR_DEFECTO)
  const canales = Number(/channels=(\d+)/.exec(mimeType)?.[1] ?? CANALES_POR_DEFECTO)

  return {
    frecuencia: Number.isFinite(frecuencia) && frecuencia > 0 ? frecuencia : FRECUENCIA_POR_DEFECTO,
    canales: Number.isFinite(canales) && canales > 0 ? canales : CANALES_POR_DEFECTO,
  }
}

function convertirPcmAWav(pcm: Buffer, frecuencia: number, canales: number): Buffer {
  const tamanoBloque = canales * 2
  const cabecera = Buffer.alloc(44)

  cabecera.write('RIFF', 0)
  cabecera.writeUInt32LE(36 + pcm.length, 4)
  cabecera.write('WAVE', 8)
  cabecera.write('fmt ', 12)
  cabecera.writeUInt32LE(16, 16)
  cabecera.writeUInt16LE(1, 20)
  cabecera.writeUInt16LE(canales, 22)
  cabecera.writeUInt32LE(frecuencia, 24)
  cabecera.writeUInt32LE(frecuencia * tamanoBloque, 28)
  cabecera.writeUInt16LE(tamanoBloque, 32)
  cabecera.writeUInt16LE(16, 34)
  cabecera.write('data', 36)
  cabecera.writeUInt32LE(pcm.length, 40)

  return Buffer.concat([cabecera, pcm])
}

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
  const claveGoogle = obtenerVariableIaRequerida('GOOGLE_AI_API_KEY')

  let respuesta: Response

  try {
    respuesta = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODELO_TTS}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': claveGoogle,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: solicitud.texto }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: VOCES_POR_IDIOMA[solicitud.idioma] },
              },
            },
          },
        }),
        signal: AbortSignal.timeout(40000),
      },
    )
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

  const resultado = esquemaRespuestaTts.safeParse(await respuesta.json())
  const parte = resultado.success ? resultado.data.candidates[0]?.content.parts[0] : undefined

  if (!parte?.inlineData) {
    registrar('error', { evento: 'error_tts', datos: { mensaje: 'respuesta sin audio' } })
    throw new ErrorProveedoresIa('El servicio de voz no devolvió audio')
  }

  const { frecuencia, canales } = interpretarFormatoAudio(parte.inlineData.mimeType)
  const audio = convertirPcmAWav(Buffer.from(parte.inlineData.data, 'base64'), frecuencia, canales)

  return new Response(new Uint8Array(audio), {
    status: 200,
    headers: {
      'Content-Type': 'audio/wav',
      'Cache-Control': 'private, max-age=3600',
      'X-Proveedor-Tts': 'gemini',
    },
  })
})
