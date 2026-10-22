import type { ProveedorIA } from '@lingua/types'
import { NoObjectGeneratedError } from 'ai'
import { NextResponse } from 'next/server'

import { ejecutarCascada } from '@/lib/ia/cascada'
import {
  esquemaResultadoCorreccionIa,
  esquemaResultadoTestIa,
  esquemaSolicitudCorreccion,
} from '@/lib/ia/esquemas'
import { generarCorreccion, generarCorreccionTest } from '@/lib/ia/generar'
import { consumirLimite } from '@/lib/ia/limite'
import { normalizarResultadoCorreccion } from '@/lib/ia/normalizacion'
import { obtenerSesion } from '@/lib/sesion'
import { withErrorHandler } from '@/lib/with-error-handler'

const LIMITE_POR_MINUTO = 30

// Groq responde rapido pero puede devolver el objeto con otro nombre de campo.
// Gemini tarda mas y necesita margen. NVIDIA devuelve 404 casi al instante y
// Ling responde 400, asi que no tiene sentido esperarlos.
const TIMEOUTS_CORRECCION: Partial<Record<ProveedorIA, number>> = {
  groq: 8000,
  gemini: 20000,
  nvidia: 6000,
  ling: 10000,
}

const PROVEEDORES_CORRECCION: ProveedorIA[] = ['groq', 'gemini', 'nvidia', 'ling']

// generateObject valida con el esquema antes de devolver el objeto. Cuando el
// proveedor entrega JSON valido pero con claves o tipos distintos (por ejemplo
// "correct" en vez de "isCorrect"), lanza NoObjectGeneratedError y conserva el
// texto crudo. Recuperarlo permite que la normalizacion tolerante lo corrija.
function textoDeObjetoNoGenerado(excepcion: unknown): string | null {
  if (
    NoObjectGeneratedError.isInstance(excepcion) &&
    typeof excepcion.text === 'string' &&
    excepcion.text.trim() !== ''
  ) {
    return excepcion.text
  }

  return null
}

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
      validar: (valorBruto) =>
        esquemaResultadoCorreccionIa.parse(normalizarResultadoCorreccion(valorBruto)),
      // Groq responde en cerca de un segundo y NVIDIA devuelve 404 en este
      // endpoint; Gemini queda de respaldo con mas margen por su latencia.
      proveedores: PROVEEDORES_CORRECCION,
      timeoutPorProveedor: TIMEOUTS_CORRECCION,
      timeoutMs: 15000,
      ejecutar: async (modelo, signal) => {
        try {
          return await generarCorreccion(modelo, solicitud, signal)
        } catch (excepcion) {
          const textoCrudo = textoDeObjetoNoGenerado(excepcion)

          if (textoCrudo !== null) {
            return textoCrudo
          }

          throw excepcion
        }
      },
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
    proveedores: PROVEEDORES_CORRECCION,
    timeoutPorProveedor: TIMEOUTS_CORRECCION,
    timeoutMs: 15000,
    ejecutar: (modelo, signal) => generarCorreccionTest(modelo, solicitud, signal),
  })

  return NextResponse.json({ resultado: valor, metadata })
})
