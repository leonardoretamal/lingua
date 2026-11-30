'use client'

import { rangoPaginaNumeros } from '@lingua/config'
import { Button } from '@lingua/ui/components/button'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { cn } from '@lingua/ui/lib/utils'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'

interface PropsPaginacionNumeros {
  pagina: number
  totalPaginas: number
  onCambio: (pagina: number) => void
}

export function PaginacionNumeros({ pagina, totalPaginas, onCambio }: PropsPaginacionNumeros) {
  return (
    <TarjetaSuperficie className="flex flex-col gap-3 p-3">
      <nav className="flex flex-col gap-3" aria-label="Paginación de números">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={pagina <= 1}
            onClick={() => onCambio(pagina - 1)}
            className="min-h-11 rounded-full"
          >
            <ChevronLeftIcon />
            Anterior
          </Button>
          <span className="text-sm font-medium text-muted-foreground" aria-current="page">
            Página {pagina} de {totalPaginas}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={pagina >= totalPaginas}
            onClick={() => onCambio(pagina + 1)}
            className="min-h-11 rounded-full"
          >
            Siguiente
            <ChevronRightIcon />
          </Button>
        </div>
        <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {Array.from({ length: totalPaginas }, (_, indice) => indice + 1).map((numeroPagina) => {
            const rango = rangoPaginaNumeros(numeroPagina)
            const activa = numeroPagina === pagina

            return (
              <Button
                key={numeroPagina}
                variant={activa ? 'default' : 'outline'}
                size="sm"
                aria-label={`${rango.etiqueta} de 99`}
                aria-current={activa ? 'page' : undefined}
                onClick={() => onCambio(numeroPagina)}
                className={cn('min-h-11 w-full rounded-xl', activa && 'font-semibold')}
              >
                {numeroPagina}
              </Button>
            )
          })}
        </div>
      </nav>
    </TarjetaSuperficie>
  )
}
