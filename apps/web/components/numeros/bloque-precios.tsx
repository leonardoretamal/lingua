'use client'

import { PRECIOS } from '@lingua/config'
import { Revelar } from '@lingua/ui/components/revelar'

import { EncabezadoNumeros } from './encabezado-numeros'
import { TarjetaNumero } from './tarjeta-numero'

export function BloquePrecios() {
  return (
    <section aria-labelledby="precios" className="flex flex-col gap-4">
      <Revelar>
        <EncabezadoNumeros
          id="precios"
          eyebrow="Precios"
          titulo="Cuánto cuesta con números sino-coreanos"
          descripcion="Los precios usan el sistema sino-coreano y terminan en 원 (won). Mil se dice 천, sin decir 일 delante, y diez mil es 만."
        />
      </Revelar>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PRECIOS.map((precio, indice) => (
          <Revelar key={precio.valor} retraso={indice * 0.03} className="h-full">
            <TarjetaNumero numero={precio} />
          </Revelar>
        ))}
      </div>
    </section>
  )
}
