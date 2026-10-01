'use client'

import { Button } from '@lingua/ui/components/button'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { parseAsInteger, useQueryState } from 'nuqs'

interface PropsPaginacionGramatica {
  pagina: number
  totalPaginas: number
}

export function PaginacionGramatica({ pagina, totalPaginas }: PropsPaginacionGramatica) {
  const [, setPagina] = useQueryState('pagina', parseAsInteger.withDefault(1))

  if (totalPaginas <= 1) {
    return null
  }

  return (
    <div className="rounded-2xl border border-border/70 bg-card/90 px-4 py-3 shadow-flotante backdrop-blur-sm">
      <nav className="flex items-center justify-center gap-3" aria-label="Paginación de reglas">
        <Button
          variant="outline"
          size="sm"
          disabled={pagina <= 1}
          onClick={() => void setPagina(pagina - 1, { shallow: false, scroll: false })}
          className="rounded-xl transition-all duration-200 active:scale-[0.98]"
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
          onClick={() => void setPagina(pagina + 1, { shallow: false, scroll: false })}
          className="rounded-xl transition-all duration-200 active:scale-[0.98]"
        >
          Siguiente
          <ChevronRightIcon />
        </Button>
      </nav>
    </div>
  )
}
