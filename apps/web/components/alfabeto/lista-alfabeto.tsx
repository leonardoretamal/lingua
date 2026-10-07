'use client'

import { GRUPOS_ALFABETO } from '@lingua/config'
import { TarjetaSuperficie } from '@lingua/ui/components/tarjeta-superficie'
import { Revelar } from '@lingua/ui/components/revelar'

import { TarjetaLetra } from './tarjeta-letra'

export function ListaAlfabeto() {
  return (
    <div className="flex flex-col gap-10">
      {GRUPOS_ALFABETO.map((grupo) => (
        <section key={grupo.slug} className="flex flex-col gap-4">
          <Revelar>
            <TarjetaSuperficie className="flex flex-col gap-1 p-4">
              <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
                Grupo
              </span>
              <h2 className="font-display text-lg leading-snug font-semibold tracking-tight">
                {grupo.titulo}
              </h2>
              <p className="text-sm text-muted-foreground">{grupo.descripcion}</p>
            </TarjetaSuperficie>
          </Revelar>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {grupo.letras.map((letra, indiceLetra) => (
              <Revelar
                key={`${grupo.slug}-${letra.caracter}`}
                retraso={indiceLetra * 0.03}
                className="h-full"
              >
                <TarjetaLetra letra={letra} />
              </Revelar>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
