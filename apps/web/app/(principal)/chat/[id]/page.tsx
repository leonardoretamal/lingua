import { Button } from '@lingua/ui/components/button'
import { EstadoError } from '@lingua/ui/components/estado-error'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { HiloChat } from '@/components/chat/hilo-chat'
import { esquemaParametrosIdConversacionChat } from '@/lib/chat-libre/esquemas'
import {
  obtenerDetalleConversacionChat,
  proveedoresDisponiblesChatLibre,
} from '@/lib/chat-libre/servicio'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Chat con IA',
}

interface PropsPaginaHilo {
  params: Promise<{ id: string }>
}

export default async function PaginaHiloChat({ params }: PropsPaginaHilo) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const parametros = await params
  const validacion = esquemaParametrosIdConversacionChat.safeParse(parametros)

  if (!validacion.success) {
    notFound()
  }

  const resultado = await obtenerDetalleConversacionChat(sesion.user.id, validacion.data.id, {
    cursor: null,
    limite: 30,
  })

  if (!resultado.ok) {
    if (resultado.estado === 404) {
      notFound()
    }

    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <EstadoError titulo="No se pudo abrir la conversación" descripcion={resultado.error} />
        <Button
          className="min-h-11 self-center rounded-xl"
          nativeButton={false}
          render={<Link href="/chat" />}
        >
          Volver a mis conversaciones
        </Button>
      </div>
    )
  }

  const proveedoresDisponibles = proveedoresDisponiblesChatLibre()

  return (
    <HiloChat
      conversacionInicial={resultado.data.conversacion}
      mensajesIniciales={resultado.data.mensajes}
      siguienteCursorInicial={resultado.data.siguienteCursor}
      cuotaInicial={resultado.data.cuota}
      contextoInicial={resultado.data.contexto}
      sugerenciasIniciales={resultado.data.sugerencias}
      preferenciasIniciales={resultado.data.preferencias}
      proveedoresDisponibles={proveedoresDisponibles}
      contextoAprendizaje={resultado.data.contextoAprendizaje}
    />
  )
}
