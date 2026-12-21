'use client'

import { Button } from '@lingua/ui/components/button'
import { PlusIcon } from 'lucide-react'

interface PropsSugerenciasChat {
  sugerencias: string[]
  onElegir: (sugerencia: string) => void
  onMasIdeas: () => void
  cargandoMas: boolean
  puedeMasIdeas: boolean
  motivoSinMasIdeas?: string
  deshabilitado?: boolean
}

export function SugerenciasChat({
  sugerencias,
  onElegir,
  onMasIdeas,
  cargandoMas,
  puedeMasIdeas,
  motivoSinMasIdeas,
  deshabilitado = false,
}: PropsSugerenciasChat) {
  if (sugerencias.length === 0) {
    return null
  }

  return (
    <section aria-label="Sugerencias para tu próximo mensaje" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">Ideas para empezar</p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 rounded-xl"
          disabled={deshabilitado || cargandoMas || !puedeMasIdeas}
          onClick={onMasIdeas}
        >
          <PlusIcon aria-hidden="true" />
          {cargandoMas ? 'Buscando ideas...' : 'Más ideas'}
        </Button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {sugerencias.map((sugerencia) => (
          <li key={sugerencia} className="max-w-full">
            <button
              type="button"
              disabled={deshabilitado}
              onClick={() => onElegir(sugerencia)}
              className="min-h-11 max-w-full rounded-full border border-border bg-card px-4 py-2 text-left text-sm text-foreground transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sugerencia}
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        Más ideas consume 1 mensaje de tu cuota diaria.{' '}
        {!puedeMasIdeas && motivoSinMasIdeas ? motivoSinMasIdeas : null}
      </p>
    </section>
  )
}
