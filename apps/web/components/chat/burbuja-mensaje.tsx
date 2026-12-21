'use client'

import type { MetadataProveedorIa } from '@lingua/types'
import { Button } from '@lingua/ui/components/button'
import { Loader2Icon, TriangleAlertIcon } from 'lucide-react'

import { EtiquetaProveedorIa } from '@/components/ia/etiqueta-proveedor-ia'
import { ETIQUETAS_ESFUERZO_CHAT_LIBRE, esEsfuerzoChatLibre } from '@/lib/chat-libre/catalogo'
import type { MensajeChatLibre } from '@/lib/chat-libre/esquemas'

interface PropsBurbujaMensaje {
  mensaje: MensajeChatLibre
  pendiente?: boolean
  error?: string
  onReintentar?: () => void
  onDescartar?: () => void
  deshabilitadoReintento?: boolean
}

function metadataDeMensaje(mensaje: MensajeChatLibre): MetadataProveedorIa | null {
  if (mensaje.metadata) {
    return mensaje.metadata
  }

  if (!mensaje.proveedor) {
    return null
  }

  return {
    provider: mensaje.proveedor,
    isFallback: false,
    latencyMs: mensaje.latenciaMs ?? 0,
    model: mensaje.modelo ?? undefined,
    effort: mensaje.esfuerzo ?? undefined,
    inputTokens: mensaje.tokensEntrada ?? undefined,
    outputTokens: mensaje.tokensSalida ?? undefined,
  }
}

function BloquesCoreano({ mensaje }: { mensaje: MensajeChatLibre }) {
  if (mensaje.bloques.length === 0) {
    return null
  }

  return (
    <ul className="flex flex-col gap-2" aria-label="Bloques de coreano">
      {mensaje.bloques.map((bloque, indice) => (
        <li
          key={`${bloque.coreano}-${indice}`}
          className="flex flex-col gap-1 rounded-xl border border-border bg-muted/50 p-3"
        >
          <p lang="ko" className="text-base leading-snug font-medium break-words">
            {bloque.coreano}
          </p>
          <p className="text-sm text-muted-foreground break-words">{bloque.romanizacion}</p>
          <p className="text-sm text-foreground break-words">{bloque.traduccion}</p>
        </li>
      ))}
    </ul>
  )
}

export function BurbujaMensaje({
  mensaje,
  pendiente = false,
  error,
  onReintentar,
  onDescartar,
  deshabilitadoReintento = false,
}: PropsBurbujaMensaje) {
  const esUsuario = mensaje.rol === 'usuario'
  const metadata = metadataDeMensaje(mensaje)

  if (esUsuario) {
    return (
      <div className="flex flex-col items-end gap-2">
        <article
          aria-label="Tu mensaje"
          className="max-w-[88%] rounded-2xl rounded-br-md bg-primary px-4 py-3 text-primary-foreground"
        >
          <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
            {mensaje.contenido}
          </p>
          {pendiente ? (
            <p className="mt-2 flex items-center gap-1.5 text-xs opacity-90" aria-live="polite">
              <Loader2Icon className="size-3.5 animate-spin" aria-hidden="true" />
              Enviando...
            </p>
          ) : null}
        </article>
        {error ? (
          <div
            role="alert"
            className="flex max-w-[88%] flex-col gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-foreground"
          >
            <p className="flex items-start gap-2">
              <TriangleAlertIcon
                className="mt-0.5 size-4 shrink-0 text-destructive"
                aria-hidden="true"
              />
              <span>{error}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {onReintentar ? (
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 rounded-xl"
                  disabled={deshabilitadoReintento}
                  onClick={onReintentar}
                >
                  Reintentar
                </Button>
              ) : null}
              {onDescartar ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 rounded-xl"
                  disabled={deshabilitadoReintento}
                  onClick={onDescartar}
                >
                  Descartar
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <article
      aria-label="Respuesta del tutor"
      className="flex max-w-[92%] flex-col gap-3 rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3 text-card-foreground"
    >
      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{mensaje.contenido}</p>
      <BloquesCoreano mensaje={mensaje} />
      {metadata || mensaje.esfuerzo ? (
        <footer className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {metadata ? <EtiquetaProveedorIa metadata={metadata} /> : null}
          {mensaje.esfuerzo && esEsfuerzoChatLibre(mensaje.esfuerzo) ? (
            <span>{ETIQUETAS_ESFUERZO_CHAT_LIBRE[mensaje.esfuerzo]}</span>
          ) : null}
          {mensaje.tokensEntrada !== null && mensaje.tokensSalida !== null ? (
            <span>{mensaje.tokensEntrada + mensaje.tokensSalida} tokens</span>
          ) : null}
        </footer>
      ) : null}
    </article>
  )
}
