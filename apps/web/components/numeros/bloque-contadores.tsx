'use client'

import { CONTADORES } from '@lingua/config'
import { Revelar } from '@lingua/ui/components/revelar'

import { EncabezadoNumeros } from './encabezado-numeros'
import { TarjetaContador } from './tarjeta-contador'

export function BloqueContadores() {
  return (
    <section aria-labelledby="contadores" className="flex flex-col gap-4">
      <Revelar>
        <EncabezadoNumeros
          id="contadores"
          eyebrow="Contadores"
          titulo="La unidad cambia según lo que cuentas"
          descripcion="El número va antes del contador y usa la forma nativa corta: 한 개, 두 명, 세 권. Estos nueve cubren lo cotidiano."
        />
      </Revelar>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CONTADORES.map((contador, indice) => (
          <Revelar key={contador.hangul} retraso={indice * 0.03} className="h-full">
            <TarjetaContador contador={contador} />
          </Revelar>
        ))}
      </div>
    </section>
  )
}
