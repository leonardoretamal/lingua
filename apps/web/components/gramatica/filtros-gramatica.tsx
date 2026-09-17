'use client'

import { NIVELES_CEFR, NIVELES_GRAMATICA_LIBRES } from '@lingua/config'
import { Input } from '@lingua/ui/components/input'
import { cn } from '@lingua/ui/lib/utils'
import { SearchIcon } from 'lucide-react'
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs'

const OPCIONES_NIVEL = ['todos', ...NIVELES_CEFR] as const

interface PropsFiltrosGramatica {
  modoProfundo: boolean
}

export function FiltrosGramatica({ modoProfundo }: PropsFiltrosGramatica) {
  const [filtros, setFiltros] = useQueryStates(
    {
      q: parseAsString.withDefault(''),
      nivel: parseAsStringLiteral(OPCIONES_NIVEL).withDefault('todos'),
      pagina: parseAsInteger.withDefault(1),
    },
    { shallow: false, scroll: false },
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <SearchIcon
          className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          value={filtros.q}
          onChange={(evento) => void setFiltros({ q: evento.target.value, pagina: 1 })}
          placeholder="Buscar regla o fórmula"
          aria-label="Buscar regla"
          className="pl-8"
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {OPCIONES_NIVEL.map((opcion) => {
          const avanzado = opcion !== 'todos' && !NIVELES_GRAMATICA_LIBRES.includes(opcion)
          const bloqueado = avanzado && !modoProfundo

          return (
            <button
              key={opcion}
              type="button"
              disabled={bloqueado}
              aria-pressed={filtros.nivel === opcion}
              title={bloqueado ? 'Activa la gramática profunda en Ajustes' : undefined}
              onClick={() => void setFiltros({ nivel: opcion, pagina: 1 })}
              className={cn(
                'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                filtros.nivel === opcion
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border text-muted-foreground hover:text-foreground',
                bloqueado && 'cursor-not-allowed opacity-50',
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
