'use client'

import { Card, CardContent } from '@lingua/ui/components/card'

import { formaDeCantidad, type ContadorDeCantidad } from '@/lib/numeros-cantidades'

import { BotonAudioNumero } from './boton-audio-numero'

interface PropsTarjetaCantidad {
  contador: ContadorDeCantidad
}

const SISTEMA_EN_PALABRAS = {
  nativo: 'números nativos',
  sino: 'números sino-coreanos',
} as const

export function TarjetaCantidad({ contador }: PropsTarjetaCantidad) {
  const forma = formaDeCantidad(contador.valorEjemplo, contador)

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
          <BotonAudioNumero texto={forma.audio} etiqueta={`Escuchar ${forma.hangul}`} />
        </div>
        <p className="text-sm">{contador.traduccion}</p>
        <div className="mt-auto flex flex-col gap-0.5 border-t border-border/60 pt-3">
          <span className="text-xs tracking-wide text-muted-foreground uppercase">Ejemplo</span>
          <span className="text-lg font-medium">{forma.hangul}</span>
          <span className="text-xs text-muted-foreground">{forma.romanizacion}</span>
          <span className="text-sm">{contador.traduccionEjemplo}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-xs tracking-wide text-muted-foreground uppercase">Numera con</span>
          <span className="text-sm">{SISTEMA_EN_PALABRAS[contador.sistema]}</span>
        </div>
      </CardContent>
    </Card>
  )
}
