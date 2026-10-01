'use client'

import { GRUPOS_ALFABETO } from '@lingua/config'
import { Revelar } from '@lingua/ui/components/revelar'

import { TarjetaLetra } from './tarjeta-letra'

export function ListaAlfabeto() {
  return (
    <div className="flex flex-col gap-10">
      {GRUPOS_ALFABETO.map((grupo) => (
        <section key={grupo.slug} className="flex flex-col gap-4">
          <Revelar>
            <div className="rounded-2xl border border-border/70 bg-card/90 p-4 shadow-flotante backdrop-blur-sm">
              <h2 className="text-base font-medium">{grupo.titulo}</h2>
              <p className="text-sm text-muted-foreground">{grupo.descripcion}</p>
            </div>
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
