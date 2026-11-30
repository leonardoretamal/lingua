'use client'

import { Revelar } from '@lingua/ui/components/revelar'

import { CONTADORES_DE_CANTIDAD } from '@/lib/numeros-cantidades'

import { EncabezadoNumeros } from './encabezado-numeros'
import { TarjetaCantidad } from './tarjeta-cantidad'

export function BloqueCantidades() {
  return (
    <section aria-labelledby="duraciones" className="flex flex-col gap-4">
      <Revelar>
        <EncabezadoNumeros
          id="duraciones"
          eyebrow="Duraciones y frecuencia"
          titulo="Cuánto dura y cuántas veces"
          descripcion="Los periodos del habla diaria usan números nativos: 두 시간, 두 달, 한 번, 세 가지. Los años y los meses formales usan sino-coreanos: 이 년, 삼 개월. 시 cuenta la hora del reloj; 시간 cuenta lo que dura algo."
        />
      </Revelar>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CONTADORES_DE_CANTIDAD.map((contador, indice) => (
          <Revelar key={contador.hangul} retraso={indice * 0.03} className="h-full">
            <TarjetaCantidad contador={contador} />
          </Revelar>
        ))}
      </div>
    </section>
  )
}
