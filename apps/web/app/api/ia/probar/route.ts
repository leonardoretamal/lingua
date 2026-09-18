import { NextResponse } from 'next/server'
import { generateText } from 'ai'
import { z } from 'zod'

import { TIMEOUT_PROVEEDOR_MS } from '@/lib/ia/cascada'
import { ErrorProveedoresIa } from '@/lib/ia/errores'
import { consumirLimite } from '@/lib/ia/limite'
import { crearModeloIa } from '@/lib/ia/proveedores'
import { registrar } from '@/lib/registro'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 10

const esquemaSolicitudProbar = z.object({
  proveedor: z.enum(['nvidia', 'gemini', 'groq', 'ling']),
})

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`probar-ia:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudProbar.parse(await peticion.json())
  const modelo = crearModeloIa(solicitud.proveedor)
  const inicio = Date.now()
  let texto: string

  try {
    const resultado = await generateText({
      model: modelo,
      prompt: 'Responde solo con: conexión correcta',
      maxOutputTokens: 20,
      abortSignal: AbortSignal.timeout(TIMEOUT_PROVEEDOR_MS),
    })
    texto = resultado.text
  } catch (excepcion) {
    registrar('error', {
      evento: 'error_probar_proveedor',
      datos: {
        proveedor: solicitud.proveedor,
        mensaje:
          excepcion instanceof Error
            ? (excepcion.message.split('\n')[0] ?? '')
            : 'error desconocido',
      },
    })
    throw new ErrorProveedoresIa('No se pudo conectar con el proveedor')
  }

  return NextResponse.json({
    ok: true,
    proveedor: solicitud.proveedor,
    latenciaMs: Date.now() - inicio,
    respuesta: texto.trim(),
  })
})
