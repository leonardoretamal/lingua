'use client'

import type { Contador } from '@lingua/config'
import { Card, CardContent } from '@lingua/ui/components/card'

import { BotonAudioNumero } from './boton-audio-numero'

interface PropsTarjetaContador {
  contador: Contador
}

export function TarjetaContador({ contador }: PropsTarjetaContador) {
  return (
    <Card variant="glass" className="h-full ring-0">
      <CardContent className="flex h-full flex-col gap-3 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-sans text-4xl leading-none font-semibold tracking-tight">
              {contador.hangul}
            </span>
            <span className="text-sm text-muted-foreground">{contador.romanizacion}</span>
          </div>
          <BotonAudioNumero
            texto={contador.audio}
            etiqueta={`Escuchar el contador ${contador.hangul}`}
          />
        </div>
        <p className="text-sm">{contador.traduccion}</p>
        <div className="mt-auto flex flex-col gap-0.5 border-t border-border/60 pt-3">
          <span className="text-xs tracking-wide text-muted-foreground uppercase">Ejemplo</span>
          <span className="text-lg font-medium">{contador.ejemplo.hangul}</span>
          <span className="text-xs text-muted-foreground">{contador.ejemplo.romanizacion}</span>
          <span className="text-sm">{contador.ejemplo.traduccion}</span>
        </div>
      </CardContent>
    </Card>
  )
}
