'use client'

import { Button } from '@lingua/ui/components/button'
import { SendIcon } from 'lucide-react'
import type { RefObject } from 'react'

interface PropsCompositorChat {
  valor: string
  onCambiar: (valor: string) => void
  onEnviar: () => void
  enviando: boolean
  deshabilitado: boolean
  placeholder: string
  maxCaracteres: number
  inputRef?: RefObject<HTMLTextAreaElement | null>
  motivoDeshabilitado?: string
}

export function CompositorChat({
  valor,
  onCambiar,
  onEnviar,
  enviando,
  deshabilitado,
  placeholder,
  maxCaracteres,
  inputRef,
  motivoDeshabilitado,
}: PropsCompositorChat) {
  const bloqueado = enviando || deshabilitado

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(evento) => {
        evento.preventDefault()
        onEnviar()
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="chat-mensaje" className="text-sm font-medium text-foreground">
          Tu mensaje
        </label>
        <textarea
          id="chat-mensaje"
          ref={inputRef}
          value={valor}
          onChange={(evento) => onCambiar(evento.target.value)}
          placeholder={placeholder}
          maxLength={maxCaracteres}
          rows={2}
          disabled={bloqueado}
          className="min-h-11 w-full resize-y rounded-xl border border-input bg-card px-3 py-2 text-base text-foreground shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            {valor.length} / {maxCaracteres} caracteres
          </span>
          {motivoDeshabilitado ? <span>{motivoDeshabilitado}</span> : null}
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          Los mensajes y el contexto de tu progreso (nivel, unidad, errores pendientes y vocabulario
          débil) se envían al proveedor elegido y quedan guardados en Lingua.
        </p>
        <Button
          type="submit"
          size="lg"
          className="min-h-11 shrink-0 rounded-xl"
          disabled={bloqueado || valor.trim().length === 0}
        >
          {enviando ? (
            <>
              <span
                className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                aria-hidden="true"
              />
              Enviando...
            </>
          ) : (
            <>
              <SendIcon aria-hidden="true" />
              Enviar
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
