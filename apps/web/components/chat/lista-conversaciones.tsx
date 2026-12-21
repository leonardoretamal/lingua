'use client'

import type { EsfuerzoChatLibre, ProveedorChatLibre } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import { DialogoConfirmacion } from '@lingua/ui/components/dialogo-confirmacion'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { toast } from '@lingua/ui/components/toast'
import { MessageSquareIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import {
  ETIQUETAS_ESFUERZO_CHAT_LIBRE,
  ETIQUETAS_PROVEEDOR_CHAT_LIBRE,
  ajustarEsfuerzoChatLibre,
} from '@/lib/chat-libre/catalogo'
import {
  crearConversacionChat,
  eliminarConversacionChat,
  listarConversacionesChat,
} from '@/lib/chat-libre/cliente'
import type {
  ContextoAprendizajeChatLibre,
  ConversacionChatLibre,
  CuotaChatLibre,
  PreferenciasChatLibre,
} from '@/lib/chat-libre/esquemas'

import { IndicadorCuota } from './indicador-cuota'
import { SelectorProveedorEsfuerzo } from './selector-proveedor-esfuerzo'

interface PropsListaConversaciones {
  conversacionesIniciales: ConversacionChatLibre[]
  siguienteCursorInicial: string | null
  totalInicial: number
  cuotaInicial: CuotaChatLibre
  preferenciasIniciales: PreferenciasChatLibre
  proveedoresDisponibles: ProveedorChatLibre[]
  contextoAprendizaje: ContextoAprendizajeChatLibre
}

function formatearFecha(iso: string): string {
  return new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  )
}

function ItemConversacion({
  conversacion,
  onEliminada,
}: {
  conversacion: ConversacionChatLibre
  onEliminada: (id: string) => void
}) {
  const borrar = useAccionAsincrona(async () => {
    try {
      await eliminarConversacionChat(conversacion.id)
      onEliminada(conversacion.id)
      toast.add({ title: 'Conversación borrada', type: 'success' })
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo borrar la conversación',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  return (
    <li className="flex items-start gap-2 rounded-2xl border border-border bg-card p-3">
      <Link
        href={`/chat/${conversacion.id}`}
        className="flex min-h-11 min-w-0 flex-1 flex-col gap-1.5 rounded-xl px-1 py-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <span className="text-sm font-medium break-words text-foreground">
          {conversacion.titulo}
        </span>
        <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{conversacion.nivelCefr}</Badge>
          {conversacion.proveedor ? (
            <span>{ETIQUETAS_PROVEEDOR_CHAT_LIBRE[conversacion.proveedor]}</span>
          ) : null}
          {conversacion.esfuerzo ? (
            <span>{ETIQUETAS_ESFUERZO_CHAT_LIBRE[conversacion.esfuerzo]}</span>
          ) : null}
          <span>{formatearFecha(conversacion.ultimoMensajeEn)}</span>
        </span>
      </Link>
      <DialogoConfirmacion
        disparador={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="min-h-11 min-w-11 shrink-0 rounded-xl text-muted-foreground"
            aria-label={`Borrar conversación ${conversacion.titulo}`}
            disabled={borrar.cargando}
          >
            <Trash2Icon aria-hidden="true" />
          </Button>
        }
        titulo="Borrar conversación"
        descripcion={`Se borrará "${conversacion.titulo}" de tu lista. El historial dejará de mostrarse en Lingua.`}
        textoConfirmar="Borrar"
        textoCancelar="Cancelar"
        onConfirmar={() => void borrar.ejecutar()}
        cargando={borrar.cargando}
      />
    </li>
  )
}

export function ListaConversaciones({
  conversacionesIniciales,
  siguienteCursorInicial,
  totalInicial,
  cuotaInicial,
  preferenciasIniciales,
  proveedoresDisponibles,
  contextoAprendizaje,
}: PropsListaConversaciones) {
  const router = useRouter()
  const [conversaciones, setConversaciones] = useState(conversacionesIniciales)
  const [cursor, setCursor] = useState(siguienteCursorInicial)
  const [total, setTotal] = useState(totalInicial)
  const proveedorInicial =
    preferenciasIniciales.proveedor &&
    proveedoresDisponibles.includes(preferenciasIniciales.proveedor)
      ? preferenciasIniciales.proveedor
      : (proveedoresDisponibles[0] ?? 'nvidia')
  const [proveedor, setProveedor] = useState<ProveedorChatLibre>(proveedorInicial)
  const [esfuerzo, setEsfuerzo] = useState<EsfuerzoChatLibre>(
    ajustarEsfuerzoChatLibre(proveedorInicial, preferenciasIniciales.esfuerzo),
  )

  const crear = useAccionAsincrona(async () => {
    try {
      const respuesta = await crearConversacionChat({ proveedor, esfuerzo })
      router.push(`/chat/${respuesta.conversacion.id}`)
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo crear la conversación',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  const cargarMas = useAccionAsincrona(async () => {
    if (!cursor) {
      return
    }

    try {
      const pagina = await listarConversacionesChat(cursor)
      setConversaciones((actuales) => {
        const ids = new Set(actuales.map((item) => item.id))
        return [...actuales, ...pagina.conversaciones.filter((item) => !ids.has(item.id))]
      })
      setCursor(pagina.siguienteCursor)
      setTotal(pagina.total)
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo cargar más',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  function eliminarDeLista(id: string) {
    setConversaciones((actuales) => actuales.filter((item) => item.id !== id))
    setTotal((actual) => Math.max(0, actual - 1))
  }

  return (
    <div className="flex flex-col gap-5">
      <IndicadorCuota cuota={cuotaInicial} />

      <section
        aria-label="Nueva conversación"
        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4"
      >
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display text-lg font-semibold tracking-tight">Nueva conversación</h2>
          <p className="text-sm text-muted-foreground">
            Pregunta sobre coreano o sobre Lingua. La IA adapta la explicación a tu nivel y a lo que
            ya viste, y no adelanta contenido futuro.
          </p>
          <p className="text-xs text-muted-foreground">
            Contexto actual: {contextoAprendizaje.nivelCefr} · {contextoAprendizaje.unidadTitulo} ·{' '}
            {contextoAprendizaje.leccionTitulo}
          </p>
        </div>

        <SelectorProveedorEsfuerzo
          proveedoresDisponibles={proveedoresDisponibles}
          proveedor={proveedor}
          esfuerzo={esfuerzo}
          onCambiar={(nuevoProveedor, nuevoEsfuerzo) => {
            setProveedor(nuevoProveedor)
            setEsfuerzo(nuevoEsfuerzo)
          }}
          deshabilitado={crear.cargando}
          idPrefijo="chat-nueva"
        />

        <Button
          type="button"
          size="lg"
          className="min-h-11 w-full rounded-xl sm:w-fit"
          disabled={crear.cargando || proveedoresDisponibles.length === 0}
          onClick={() => void crear.ejecutar()}
        >
          <PlusIcon aria-hidden="true" />
          {crear.cargando ? 'Creando conversación...' : 'Nueva conversación'}
        </Button>
        {proveedoresDisponibles.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No hay proveedores de IA configurados en este momento. Puedes leer conversaciones
            anteriores, pero no iniciar una nueva.
          </p>
        ) : null}
      </section>

      <section aria-label="Historial de conversaciones" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold tracking-tight">Tus conversaciones</h2>
          {total > 0 ? (
            <p className="text-xs text-muted-foreground">
              Mostrando 1 a {conversaciones.length} de {total}
            </p>
          ) : null}
        </div>

        {conversaciones.length === 0 && total === 0 ? (
          <div className="rounded-2xl border border-border bg-card">
            <EstadoVacio
              titulo="Todavía no tienes conversaciones"
              descripcion="Cuando empieces una, aparecerá aquí para que puedas volver cuando quieras."
              icono={<MessageSquareIcon aria-hidden="true" />}
            />
          </div>
        ) : null}

        {conversaciones.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {conversaciones.map((conversacion) => (
              <ItemConversacion
                key={conversacion.id}
                conversacion={conversacion}
                onEliminada={eliminarDeLista}
              />
            ))}
          </ul>
        ) : null}

        {cargarMas.error ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-foreground"
          >
            <p>No se pudo cargar más conversaciones. Intenta de nuevo.</p>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 rounded-xl"
              onClick={() => void cargarMas.ejecutar()}
            >
              Reintentar
            </Button>
          </div>
        ) : null}

        {cursor ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 self-center rounded-xl"
            disabled={cargarMas.cargando}
            onClick={() => void cargarMas.ejecutar()}
          >
            {cargarMas.cargando ? 'Cargando...' : 'Cargar más'}
          </Button>
        ) : null}
      </section>
    </div>
  )
}
