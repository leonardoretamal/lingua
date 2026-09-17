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
    <nav className="flex items-center justify-center gap-3" aria-label="Paginación de reglas">
      <Button
        variant="outline"
        size="sm"
        disabled={pagina <= 1}
        onClick={() => void setPagina(pagina - 1, { shallow: false, scroll: false })}
      >
        <ChevronLeftIcon />
        Anterior
      </Button>
      <span className="text-sm text-muted-foreground">
        Página {pagina} de {totalPaginas}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={pagina >= totalPaginas}
        onClick={() => void setPagina(pagina + 1, { shallow: false, scroll: false })}
      >
        Siguiente
        <ChevronRightIcon />
      </Button>
    </nav>
  )
}
