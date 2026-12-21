import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ListaConversaciones } from '@/components/chat/lista-conversaciones'
import { obtenerPreferenciasChat } from '@/lib/chat-libre/conversaciones'
import { obtenerContextoChatLibre } from '@/lib/chat-libre/contexto'
import { obtenerCuotaChatLibre } from '@/lib/chat-libre/cuota'
import {
  listarConversacionesServicioChat,
  proveedoresDisponiblesChatLibre,
} from '@/lib/chat-libre/servicio'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Chat con IA',
}

export default async function PaginaChat() {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const [lista, cuota, preferencias, contexto, proveedoresDisponibles] = await Promise.all([
    listarConversacionesServicioChat(sesion.user.id, { cursor: null, limite: 20 }),
    obtenerCuotaChatLibre(sesion.user.id),
    obtenerPreferenciasChat(sesion.user.id),
    obtenerContextoChatLibre(sesion.user.id),
    Promise.resolve(proveedoresDisponiblesChatLibre()),
  ])

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold tracking-wide text-primary uppercase">
          Tutor de coreano
        </span>
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Chat con IA</h1>
        <p className="text-sm text-muted-foreground">
          Pregunta sobre coreano o sobre Lingua. La IA usa tu nivel, tu unidad actual, tus errores
          pendientes y tu vocabulario débil, sin adelantar contenido futuro.
        </p>
      </div>
      <ListaConversaciones
        conversacionesIniciales={lista.conversaciones}
        siguienteCursorInicial={lista.siguienteCursor}
        totalInicial={lista.total}
        cuotaInicial={cuota}
        preferenciasIniciales={preferencias}
        proveedoresDisponibles={proveedoresDisponibles}
        contextoAprendizaje={{
          nivelCefr: contexto.nivelCefr,
          cursoTitulo: contexto.cursoTitulo,
          unidadTitulo: contexto.unidadTitulo,
          leccionTitulo: contexto.leccionTitulo,
        }}
      />
    </div>
  )
}
