'use client'

import type { LetraHangul } from '@lingua/config'
import { Badge } from '@lingua/ui/components/badge'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Card, CardContent } from '@lingua/ui/components/card'

interface PropsTarjetaLetra {
  letra: LetraHangul
}

export function TarjetaLetra({ letra }: PropsTarjetaLetra) {
  return (
    <Card className="h-full rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada">
      <CardContent className="flex h-full flex-col gap-4 pt-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-6xl font-semibold leading-none tracking-tight">
              {letra.caracter}
            </span>
            <span className="text-sm text-muted-foreground">{letra.romanizacion}</span>
          </div>
          <BotonAudio texto={letra.audio} etiqueta={`Escuchar ${letra.caracter}`} mostrarMotor />
        </div>
        <p className="text-sm text-muted-foreground">{letra.nota}</p>
        <div className="mt-auto flex flex-col gap-1 border-t border-border/70 pt-3">
          <span className="text-xs uppercase tracking-wide text-muted-foreground">Ejemplo</span>
          <div className="flex items-center gap-2">
            <span className="text-lg font-medium">{letra.ejemplo.palabra}</span>
            <span className="text-xs text-muted-foreground">{letra.ejemplo.romanizacion}</span>
          </div>
          <span className="text-sm">{letra.ejemplo.traduccion}</span>
        </div>
        {letra.categoria === 'consonante-final' ? <Badge variant="secondary">Batchim</Badge> : null}
      </CardContent>
    </Card>
  )
}
