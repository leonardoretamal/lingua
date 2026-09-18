'use client'

import { GRUPOS_ALFABETO } from '@lingua/config'
import { Card, CardDescription, CardHeader, CardTitle } from '@lingua/ui/components/card'

import { TarjetaLetra } from './tarjeta-letra'

export function ListaAlfabeto() {
  return (
    <div className="flex flex-col gap-8">
      {GRUPOS_ALFABETO.map((grupo) => (
        <section key={grupo.slug} className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle>{grupo.titulo}</CardTitle>
              <CardDescription>{grupo.descripcion}</CardDescription>
            </CardHeader>
          </Card>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {grupo.letras.map((letra) => (
              <TarjetaLetra key={`${grupo.slug}-${letra.caracter}`} letra={letra} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
