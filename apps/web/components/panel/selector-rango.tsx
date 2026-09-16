'use client'

import { cn } from '@lingua/ui/lib/utils'
import { parseAsStringLiteral, useQueryState } from 'nuqs'

const RANGOS = ['7', '30'] as const

export function SelectorRango() {
  const [rango, setRango] = useQueryState('rango', parseAsStringLiteral(RANGOS).withDefault('7'))

  return (
    <div className="flex items-center gap-0.5 rounded-lg border p-0.5">
      {RANGOS.map((opcion) => (
        <button
          key={opcion}
          type="button"
          aria-pressed={rango === opcion}
          onClick={() => void setRango(opcion, { shallow: false, scroll: false })}
          className={cn(
            'rounded-md px-2 py-1 text-xs font-medium transition-colors',
            rango === opcion
              ? 'bg-secondary text-secondary-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {opcion} días
        </button>
      ))}
    </div>
  )
}
