'use client'

import type { NumeroCoreano } from '@lingua/config'
import { Card, CardContent } from '@lingua/ui/components/card'

import { BotonAudioNumero } from './boton-audio-numero'

interface PropsTarjetaNumero {
  numero: Pick<NumeroCoreano, 'hangul' | 'romanizacion' | 'traduccion' | 'audio'>
  detalle?: string
  etiquetaDetalle?: string
}

export function TarjetaNumero({
  numero,
  detalle,
  etiquetaDetalle = 'Ante un contador',
}: PropsTarjetaNumero) {
  return (
    <Card variant="glass" className="h-full ring-0">
      <CardContent className="flex h-full flex-col gap-3 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="font-sans text-4xl leading-none font-semibold tracking-tight break-keep">
              {numero.hangul}
            </span>
            <span className="text-sm text-muted-foreground">{numero.romanizacion}</span>
          </div>
          <BotonAudioNumero texto={numero.audio} etiqueta={`Escuchar ${numero.hangul}`} />
        </div>
        <p className="text-sm">{numero.traduccion}</p>
        {detalle ? (
          <div className="mt-auto flex flex-col gap-0.5 border-t border-border/60 pt-3">
            <span className="text-xs tracking-wide text-muted-foreground uppercase">
              {etiquetaDetalle}
            </span>
            <span className="text-lg font-medium">{detalle}</span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
