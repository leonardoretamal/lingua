'use client'

import type { PayloadPresentacion } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Card, CardContent } from '@lingua/ui/components/card'
import { EtiquetaFormalidad } from '@lingua/ui/components/etiqueta-formalidad'
import { InfoIcon } from 'lucide-react'

import { sintetizarAudio } from '@/lib/ia/cliente'

interface PropsFasePresentacion {
  payload: PayloadPresentacion
}

export function FasePresentacion({ payload }: PropsFasePresentacion) {
  return (
    <Card className="mx-auto w-full max-w-lg">
      <CardContent className="flex flex-col items-center gap-5 pt-6 text-center">
        <div className="flex flex-col items-center gap-2">
          <p className="text-4xl font-semibold tracking-tight">{payload.coreano}</p>
          <p className="text-sm text-muted-foreground">{payload.romanizacion}</p>
          <p className="text-lg">{payload.traduccion}</p>
        </div>
        <div className="flex items-center gap-2">
          <BotonAudio
            texto={payload.coreano}
            urlAudio={payload.audioUrl}
            obtenerAudio={sintetizarAudio}
            mostrarMotor
          />
          {payload.formalidad ? <EtiquetaFormalidad formalidad={payload.formalidad} /> : null}
        </div>
        {payload.nota ? (
          <div className="flex w-full items-start gap-3 rounded-lg border border-border bg-muted/60 px-4 py-3 text-left">
            <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p className="text-sm text-foreground">{payload.nota}</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
