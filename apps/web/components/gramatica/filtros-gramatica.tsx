'use client'

import { NIVELES_CEFR } from '@lingua/config'
import { GlassCard } from '@lingua/ui/components/glass-card'
import { Input } from '@lingua/ui/components/input'
import { PillTabs } from '@lingua/ui/components/pill-tabs'
import { SearchIcon } from 'lucide-react'
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs'

const OPCIONES_NIVEL = ['todos', ...NIVELES_CEFR] as const

type NivelFiltro = (typeof OPCIONES_NIVEL)[number]

const ITEMS_NIVEL = OPCIONES_NIVEL.map((opcion) => ({
  valor: opcion,
  etiqueta: opcion === 'todos' ? 'Todos' : opcion,
}))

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
    <GlassCard className="flex flex-col gap-3 p-3 sm:p-4">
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
      <PillTabs<NivelFiltro>
        items={ITEMS_NIVEL}
        valor={filtros.nivel}
        onCambio={(valor) => void setFiltros({ nivel: valor, pagina: 1 })}
        etiquetaAccesible="Filtrar por nivel"
        className="flex-wrap"
      />
    </GlassCard>
  )
}
