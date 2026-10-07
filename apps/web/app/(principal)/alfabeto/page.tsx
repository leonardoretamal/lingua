import { TOTAL_LETRAS_HANGUL } from '@lingua/config'
import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { Grano } from '@lingua/ui/components/grano'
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
        <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-linear-to-br from-primary/12 via-card to-accent/40 p-6 shadow-flotante sm:p-7">
          <FondoMesh className="z-0" />
          <Grano />
          <PatronCoreano className="pointer-events-none absolute -top-10 -right-10 z-0 size-48 text-primary opacity-[0.06]" />
          <div className="relative z-10 flex flex-col gap-1.5">
            <span className="flex items-center gap-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              <LanguagesIcon className="size-4" aria-hidden="true" />
              Introducción
            </span>
            <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance">
              Alfabeto coreano (한글)
            </h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              Las {TOTAL_LETRAS_HANGUL} letras del hangul con su pronunciación y un ejemplo. Toca el
              botón de audio para escucharlas.
            </p>
          </div>
        </section>
      </Revelar>
      <Revelar retraso={0.08}>
        <ListaAlfabeto />
      </Revelar>
    </div>
  )
}
