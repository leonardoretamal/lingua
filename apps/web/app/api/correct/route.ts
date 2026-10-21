import { NextResponse } from 'next/server'

import { ejecutarCascada } from '@/lib/ia/cascada'
import {
  esquemaResultadoCorreccionIa,
  esquemaResultadoTestIa,
  esquemaSolicitudCorreccion,
} from '@/lib/ia/esquemas'
import { generarCorreccion, generarCorreccionTest } from '@/lib/ia/generar'
import { consumirLimite } from '@/lib/ia/limite'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 30

export const POST = withErrorHandler(async (peticion: Request) => {
  const sesion = await obtenerSesion()

  if (!sesion) {
    return NextResponse.json({ error: 'Necesitas iniciar sesión' }, { status: 401 })
  }

  if (!consumirLimite(`correct:${sesion.user.id}`, LIMITE_POR_MINUTO)) {
    return NextResponse.json(
      { error: 'Demasiadas solicitudes seguidas. Espera un momento.' },
      { status: 429 },
    )
  }

  const solicitud = esquemaSolicitudCorreccion.parse(await peticion.json())

  if (solicitud.modo === 'respuesta') {
    const { valor, metadata } = await ejecutarCascada({
      endpoint: '/api/correct',
      userId: sesion.user.id,
      entrada: solicitud,
      resumen: {
        modo: solicitud.modo,
        tipo: solicitud.tipo,
        caracteres: solicitud.respuesta.length,
      },
      validar: (valorBruto) => esquemaResultadoCorreccionIa.parse(valorBruto),
      // Groq responde en cerca de un segundo y NVIDIA devuelve 404 en este
      // endpoint; Gemini queda de respaldo con mas margen por su latencia.
      proveedores: ['groq', 'gemini', 'nvidia', 'ling'],
      timeoutMs: 15000,
      ejecutar: (modelo, signal) => generarCorreccion(modelo, solicitud, signal),
    })

    return NextResponse.json({ resultado: valor, metadata })
  }

  const { valor, metadata } = await ejecutarCascada({
    endpoint: '/api/correct',
    userId: sesion.user.id,
    entrada: solicitud,
    resumen: {
      modo: solicitud.modo,
      preguntas: solicitud.preguntas.length,
    },
    validar: (valorBruto) => esquemaResultadoTestIa.parse(valorBruto),
    proveedores: ['groq', 'gemini', 'nvidia', 'ling'],
    timeoutMs: 15000,
    ejecutar: (modelo, signal) => generarCorreccionTest(modelo, solicitud, signal),
  })

  return NextResponse.json({ resultado: valor, metadata })
})
