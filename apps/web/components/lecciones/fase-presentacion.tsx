'use client'

import type { PayloadPresentacion } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { EtiquetaFormalidad } from '@lingua/ui/components/etiqueta-formalidad'
import { GlassCard } from '@lingua/ui/components/glass-card'
import { Mascota } from '@lingua/ui/components/mascota'
import { Destello } from '@lingua/ui/components/stickers'
import { InfoIcon } from 'lucide-react'

interface PropsFasePresentacion {
  payload: PayloadPresentacion
}

export function FasePresentacion({ payload }: PropsFasePresentacion) {
  return (
    <GlassCard className="mx-auto w-full max-w-lg animate-entrada p-6 text-center sm:p-8">
      <div className="pointer-events-none absolute -top-5 -right-3 opacity-50">
        <Destello className="size-10 text-gold" />
      </div>
      <div className="flex flex-col items-center gap-5">
        <Mascota tamano={72} expresion="feliz" titulo="Escucha y aprende la frase" />
        <div className="flex flex-col items-center gap-2">
          <p className="font-sans text-4xl leading-tight font-semibold tracking-tight text-foreground sm:text-5xl">
            {payload.coreano}
          </p>
          <p className="text-sm text-muted-foreground">{payload.romanizacion}</p>
          <p className="text-lg text-foreground">{payload.traduccion}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <BotonAudio texto={payload.coreano} mostrarMotor />
          {payload.formalidad ? <EtiquetaFormalidad formalidad={payload.formalidad} /> : null}
        </div>
        {payload.nota ? (
          <div className="flex w-full items-start gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 text-left">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm text-foreground">{payload.nota}</p>
          </div>
        ) : null}
      </div>
    </GlassCard>
  )
}
