'use client'

import { Revelar } from '@lingua/ui/components/revelar'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'

import { DIAS_DEL_MES_VISIBLES, DIAS_SEMANA, EJEMPLOS_FECHA, MESES } from '@/lib/numeros-fechas'

import { BotonAudioNumero } from './boton-audio-numero'
import { EncabezadoNumeros } from './encabezado-numeros'
import { TarjetaNumero } from './tarjeta-numero'

export function BloqueFechas() {
  return (
    <section aria-labelledby="fechas" className="flex flex-col gap-4">
      <Revelar>
        <EncabezadoNumeros
          id="fechas"
          eyebrow="Fechas y días"
          titulo="Meses, días de la semana y el día del mes"
          descripcion="Los meses usan el número sino-coreano y 월: 삼월, 시월. El día del mes usa el sino-coreano y 일. El día de la semana se forma con su nombre y 요일."
        />
      </Revelar>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MESES.map((mes, indice) => (
          <Revelar key={mes.mes} retraso={indice * 0.02} className="h-full">
            <TarjetaNumero numero={mes} />
          </Revelar>
        ))}
      </div>

      <Revelar>
        <TarjetaSuperficie className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-base font-semibold tracking-tight">
              Los días de la semana
            </h3>
            <p className="text-sm text-muted-foreground">
              Cada día lleva el nombre del astro o del elemento que le da origen y termina en 요일.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DIAS_SEMANA.map((dia) => (
              <TarjetaNumero key={dia.hangul} numero={dia} />
            ))}
          </div>
        </TarjetaSuperficie>
      </Revelar>

      <Revelar>
        <TarjetaSuperficie className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-base font-semibold tracking-tight">El día del mes</h3>
            <p className="text-sm text-muted-foreground">
              Se dice con el número sino-coreano y 일: 십오일 es el día quince.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {DIAS_DEL_MES_VISIBLES.map((dia) => (
              <TarjetaNumero key={dia.dia} numero={dia} />
            ))}
          </div>
        </TarjetaSuperficie>
      </Revelar>

      <Revelar>
        <TarjetaSuperficie className="flex flex-col gap-3 p-4">
          <h3 className="font-display text-base font-semibold tracking-tight">
            Cómo preguntar y responder
          </h3>
          <ul className="flex flex-col gap-3">
            {EJEMPLOS_FECHA.map((ejemplo) => (
              <li
                key={ejemplo.hangul}
                className="flex items-start justify-between gap-3 rounded-2xl border border-border/60 bg-card p-3"
              >
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-medium">{ejemplo.hangul}</span>
                  <span className="text-xs text-muted-foreground">{ejemplo.romanizacion}</span>
                  <span className="text-sm">{ejemplo.traduccion}</span>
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
