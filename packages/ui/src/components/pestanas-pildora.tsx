'use client'

import type { KeyboardEvent, ReactNode } from 'react'
import { cn } from 'cn'

interface ItemPill<T extends string> {
  valor: T
  etiqueta: string
  icono?: ReactNode
  deshabilitado?: boolean
}

interface PropsPestanasPildora<T extends string> {
  items: ItemPill<T>[]
  valor: T
  onCambio: (valor: T) => void
  etiquetaAccesible?: string
  className?: string
}

export function PestanasPildora<T extends string>({
  items,
  valor,
  onCambio,
  etiquetaAccesible,
  className,
}: PropsPestanasPildora<T>) {
  function manejarTeclado(event: KeyboardEvent<HTMLButtonElement>, indice: number) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return
    }

    event.preventDefault()
    const paso = event.key === 'ArrowRight' ? 1 : -1
    const siguiente = (indice + paso + items.length) % items.length
    const item = items[siguiente]

    if (!item || item.deshabilitado) {
      return
    }

    onCambio(item.valor)
    const botones =
      event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    botones?.[siguiente]?.focus()
  }

  return (
    <div
      data-slot="pestanas-pildora"
      role="tablist"
      aria-label={etiquetaAccesible}
      className={cn(
        'inline-flex items-center gap-1 rounded-full border border-border/60 bg-muted/60 p-1',
        className,
      )}
    >
      {items.map((item, indice) => {
        const activo = item.valor === valor

        return (
          <button
            key={item.valor}
            type="button"
            role="tab"
            aria-selected={activo}
            disabled={item.deshabilitado}
            tabIndex={activo ? 0 : -1}
            onClick={() => onCambio(item.valor)}
            onKeyDown={(event) => manejarTeclado(event, indice)}
            className={cn(
              'inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-all duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50',
              activo
                ? 'bg-primary text-primary-foreground shadow-flotante'
                : 'text-muted-foreground hover:bg-card hover:text-foreground',
            )}
          >
            {item.icono ? (
              <span className="[&_svg]:size-4" aria-hidden="true">
                {item.icono}
              </span>
            ) : null}
            {item.etiqueta}
          </button>
        )
      })}
    </div>
  )
}
