import { TOTAL_LETRAS_HANGUL } from '@lingua/config'
import { Revelar } from '@lingua/ui/components/revelar'
import type { Metadata } from 'next'

import { ListaAlfabeto } from '@/components/alfabeto/lista-alfabeto'

export const metadata: Metadata = {
  title: 'Alfabeto',
}

export default function PaginaAlfabeto() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Revelar>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            Introducción
          </span>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Alfabeto coreano (한글)</h1>
          <p className="text-sm text-muted-foreground">
            Las {TOTAL_LETRAS_HANGUL} letras del hangul con su pronunciación y un ejemplo. Toca el
            botón de audio para escucharlas.
          </p>
        </div>
      </Revelar>
      <Revelar retraso={0.08}>
        <ListaAlfabeto />
      </Revelar>
    </div>
  )
}
