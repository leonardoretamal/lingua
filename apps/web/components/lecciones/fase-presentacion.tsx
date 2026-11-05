'use client'

import type { PayloadPresentacion } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { EtiquetaFormalidad } from '@lingua/ui/components/etiqueta-formalidad'
import { InfoIcon, Volume2Icon } from 'lucide-react'

interface PropsFasePresentacion {
  payload: PayloadPresentacion
}

export function FasePresentacion({ payload }: PropsFasePresentacion) {
  return (
    <div className="mx-auto flex w-full max-w-lg animate-entrada flex-col items-center gap-5 rounded-xl border border-border bg-card p-6 text-center sm:p-8">
      <span
        className="grid size-14 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary [&_svg]:size-6"
        aria-hidden="true"
      >
        <Volume2Icon />
      </span>
      <div className="flex flex-col items-center gap-2">
        <p className="font-sans text-4xl leading-tight font-semibold tracking-tight text-foreground sm:text-5xl">
          {payload.coreano}
        </p>
        <p className="text-sm text-muted-foreground">{payload.romanizacion}</p>
        <p className="text-lg text-foreground">{payload.traduccion}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <BotonAudio
          texto={payload.coreano}
          mostrarMotor
          className="[&>button]:min-h-11 [&>button]:min-w-11"
        />
        {payload.formalidad ? <EtiquetaFormalidad formalidad={payload.formalidad} /> : null}
      </div>
      {payload.nota ? (
        <div className="flex w-full items-start gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 text-left">
          <InfoIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm text-foreground">{payload.nota}</p>
        </div>
      ) : null}
    </div>
  )
}
