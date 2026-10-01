'use client'

import { NIVELES_CEFR } from '@lingua/config'
import { Input } from '@lingua/ui/components/input'
import { cn } from '@lingua/ui/lib/utils'
import { SearchIcon } from 'lucide-react'
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs'

const OPCIONES_NIVEL = ['todos', ...NIVELES_CEFR] as const

export function FiltrosGramatica() {
  const [filtros, setFiltros] = useQueryStates(
    {
      q: parseAsString.withDefault(''),
      nivel: parseAsStringLiteral(OPCIONES_NIVEL).withDefault('todos'),
      pagina: parseAsInteger.withDefault(1),
    },
    { shallow: false, scroll: false },
  )

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/70 bg-card/90 p-3 shadow-flotante backdrop-blur-sm sm:p-4">
      <div className="relative">
        <SearchIcon
          className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={filtros.q}
          onChange={(evento) => void setFiltros({ q: evento.target.value, pagina: 1 })}
          placeholder="Buscar regla o fórmula"
          aria-label="Buscar regla"
          className="h-10 rounded-xl pl-9 transition-all duration-200 hover:border-ring/40"
        />
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por nivel">
        {OPCIONES_NIVEL.map((opcion) => {
          const activo = filtros.nivel === opcion

          return (
            <button
              key={opcion}
              type="button"
              aria-pressed={activo}
              onClick={() => void setFiltros({ nivel: opcion, pagina: 1 })}
              className={cn(
                'rounded-xl border px-3 py-1.5 text-xs font-medium outline-none transition-all duration-200 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-[0.98]',
                activo
                  ? 'border-primary bg-primary/10 font-semibold text-foreground'
                  : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {opcion === 'todos' ? 'Todos' : opcion}
            </button>
          )
        })}
      </div>
    </div>
  )
}
