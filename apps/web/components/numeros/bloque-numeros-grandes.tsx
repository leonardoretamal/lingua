'use client'

import { Revelar } from '@lingua/ui/components/revelar'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'

import { EJEMPLOS_GRANDES, POTENCIAS_GRANDES } from '@/lib/numeros-cantidades'

import { BotonAudioNumero } from './boton-audio-numero'
import { EncabezadoNumeros } from './encabezado-numeros'
import { TarjetaNumero } from './tarjeta-numero'

export function BloqueNumerosGrandes() {
  return (
    <section aria-labelledby="numeros-grandes" className="flex flex-col gap-4">
      <Revelar>
        <EncabezadoNumeros
          id="numeros-grandes"
          eyebrow="Números grandes"
          titulo="De cien en adelante, el sistema sino-coreano"
          descripcion="Los nativos llegan a 99. Para cien y más se usa el sino-coreano con 백, 천 y 만. Mil se dice 천, sin 일 delante, y diez mil es 만."
        />
      </Revelar>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {POTENCIAS_GRANDES.map((potencia, indice) => (
          <Revelar key={potencia.valor} retraso={indice * 0.03} className="h-full">
            <TarjetaNumero
              numero={potencia}
              detalle={potencia.digitos}
              etiquetaDetalle="En cifras"
            />
          </Revelar>
        ))}
      </div>

      <Revelar>
        <TarjetaSuperficie className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-base font-semibold tracking-tight">
              Cómo se combinan
            </h3>
            <p className="text-sm text-muted-foreground">
              Las potencias se suman de mayor a menor: 삼천오백 es tres mil quinientos y 만이천 es
              doce mil.
            </p>
          </div>
          <ul className="flex flex-col gap-3">
            {EJEMPLOS_GRANDES.map((ejemplo) => (
              <li
                key={ejemplo.valor}
                className="flex items-start justify-between gap-3 rounded-2xl border border-border/60 bg-card p-3"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-medium">{ejemplo.hangul}</span>
                  <span className="text-xs text-muted-foreground">{ejemplo.romanizacion}</span>
                  <span className="text-sm">{ejemplo.digitos}</span>
                </div>
                <BotonAudioNumero texto={ejemplo.audio} etiqueta={`Escuchar ${ejemplo.hangul}`} />
              </li>
            ))}
          </ul>
        </TarjetaSuperficie>
      </Revelar>
    </section>
  )
}
