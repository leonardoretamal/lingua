import { TOTAL_LETRAS_HANGUL } from '@lingua/config'
import { LanguagesIcon } from 'lucide-react'
import type { Metadata } from 'next'

import { ListaAlfabeto } from '@/components/alfabeto/lista-alfabeto'

export const metadata: Metadata = {
  title: 'Alfabeto',
}

export default function PaginaAlfabeto() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <LanguagesIcon className="size-5 text-chart-2" aria-hidden="true" />
          Alfabeto coreano (한글)
        </h1>
        <p className="text-sm text-muted-foreground">
          Las {TOTAL_LETRAS_HANGUL} letras del hangul con su pronunciación y un ejemplo. Toca el
          botón de audio para escucharlas.
        </p>
      </div>
      <ListaAlfabeto />
    </div>
  )
}
