'use client'

import { EJEMPLOS_HORA, HORAS, MEDIA_HORA, MINUTOS } from '@lingua/config'
import { Revelar } from '@lingua/ui/components/revelar'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'

import { BotonAudioNumero } from './boton-audio-numero'
import { EncabezadoNumeros } from './encabezado-numeros'
import { TarjetaNumero } from './tarjeta-numero'

const MINUTOS_VISIBLES = MINUTOS.filter((minuto) => [5, 10, 15, 45].includes(minuto.minuto))

export function BloqueHora() {
  return (
    <section aria-labelledby="la-hora" className="flex flex-col gap-4">
      <Revelar>
        <EncabezadoNumeros
          id="la-hora"
          eyebrow="La hora"
          titulo="Horas nativas y minutos sino-coreanos"
          descripcion="Para la hora se usan los números nativos (한 시, 두 시) y para los minutos los sino-coreanos (십오 분). La media hora se dice 반."
        />
      </Revelar>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {HORAS.map((hora, indice) => (
          <Revelar key={hora.hora} retraso={indice * 0.03} className="h-full">
            <TarjetaNumero numero={hora} />
          </Revelar>
        ))}
      </div>

      <Revelar>
        <TarjetaSuperficie className="flex flex-col gap-3 p-4">
          <div className="flex flex-col gap-1">
            <h3 className="font-display text-base font-semibold tracking-tight">Los minutos</h3>
            <p className="text-sm text-muted-foreground">
              Se forman con el número sino-coreano y 분. A los treinta minutos también se llega con
              반.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MINUTOS_VISIBLES.map((minuto) => (
              <TarjetaNumero key={minuto.minuto} numero={minuto} />
            ))}
            <TarjetaNumero numero={MEDIA_HORA} />
          </div>
        </TarjetaSuperficie>
      </Revelar>

      <Revelar>
        <TarjetaSuperficie className="flex flex-col gap-3 p-4">
          <h3 className="font-display text-base font-semibold tracking-tight">
            Cómo preguntar y responder
          </h3>
          <ul className="flex flex-col gap-3">
            {EJEMPLOS_HORA.map((ejemplo) => (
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
