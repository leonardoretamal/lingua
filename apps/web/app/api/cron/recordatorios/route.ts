import { timingSafeEqual } from 'node:crypto'

import { NextResponse } from 'next/server'

import { enviarRecordatoriosDelDia, pushDisponible } from '@/lib/push'
import { withErrorHandler } from '@/lib/with-error-handler'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function autorizado(peticion: Request): boolean {
  const secreto = process.env.CRON_SECRET

  if (!secreto) {
    return false
  }

  const cabecera = peticion.headers.get('authorization') ?? ''
  const prefijo = 'Bearer '

  if (!cabecera.startsWith(prefijo)) {
    return false
  }

  const recibido = Buffer.from(cabecera.slice(prefijo.length))
  const esperado = Buffer.from(secreto)

  if (recibido.length !== esperado.length) {
    return false
  }

  return timingSafeEqual(recibido, esperado)
}

export const GET = withErrorHandler(async (peticion: Request) => {
  if (!process.env.CRON_SECRET) {
    return NextResponse.json(
      { error: 'El recordatorio todavía no está configurado' },
      { status: 503 },
    )
  }

  if (!autorizado(peticion)) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
  }

  if (!pushDisponible()) {
    return NextResponse.json(
      { error: 'El envío de notificaciones todavía no está configurado' },
      { status: 503 },
    )
  }

  const resultado = await enviarRecordatoriosDelDia()
  return NextResponse.json(resultado)
})
