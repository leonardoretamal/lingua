import { TOTAL_NUMEROS } from '@lingua/config'
import { Revelar } from '@lingua/ui/components/revelar'
import type { Metadata } from 'next'

import { ListaNumeros } from '@/components/numeros/lista-numeros'

export const metadata: Metadata = {
  title: 'Números',
}

export default function PaginaNumeros() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Revelar>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            Introducción
          </span>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Números coreanos (숫자)</h1>
          <p className="text-sm text-muted-foreground">
            Los {TOTAL_NUMEROS} números de cada sistema, con romanización, traducción y audio, más
            los contadores, las duraciones, la hora, las fechas, los números grandes y los precios.
          </p>
        </div>
      </Revelar>
      <Revelar retraso={0.08}>
        <ListaNumeros />
      </Revelar>
    </div>
  )
}
