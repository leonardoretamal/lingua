import { TOTAL_LETRAS_HANGUL } from '@lingua/config'
import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
import { Revelar } from '@lingua/ui/components/revelar'
import { LanguagesIcon } from 'lucide-react'
import type { Metadata } from 'next'

import { ListaAlfabeto } from '@/components/alfabeto/lista-alfabeto'

export const metadata: Metadata = {
  title: 'Alfabeto',
}

export default function PaginaAlfabeto() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Revelar>
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-linear-to-br from-primary/10 via-card to-accent/10 p-6 shadow-flotante">
          <PatronCoreano className="pointer-events-none absolute -top-8 -right-8 size-44 opacity-[0.08]" />
          <div className="relative flex flex-col gap-1">
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
              <LanguagesIcon className="size-4" aria-hidden="true" />
              Introducción
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">Alfabeto coreano (한글)</h1>
            <p className="text-sm text-muted-foreground">
              Las {TOTAL_LETRAS_HANGUL} letras del hangul con su pronunciación y un ejemplo. Toca el
              botón de audio para escucharlas.
            </p>
          </div>
        </div>
      </Revelar>
      <Revelar retraso={0.08}>
        <ListaAlfabeto />
      </Revelar>
    </div>
  )
}
