'use client'

import type { ReglaGramatical } from '@lingua/types'
import { BotonAudio } from '@lingua/ui/components/boton-audio'

import { sintetizarAudio } from '@/lib/ia/cliente'

interface PropsPanelGramatica {
  regla: ReglaGramatical
  profundo?: boolean
}

export function PanelGramatica({ regla, profundo = false }: PropsPanelGramatica) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Fórmula</h3>
        <p className="rounded-lg bg-secondary px-3 py-2 font-mono text-sm">{regla.formula}</p>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Ejemplos</h3>
        <ul className="flex flex-col gap-2">
          {regla.ejemplos.map((ejemplo) => (
            <li
              key={ejemplo.coreano}
              className="flex items-start justify-between gap-3 rounded-lg border p-3"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium">{ejemplo.coreano}</span>
                <span className="text-xs text-muted-foreground">{ejemplo.romanizacion}</span>
                <span className="text-sm">{ejemplo.traduccion}</span>
              </div>
              <BotonAudio
                texto={ejemplo.coreano}
                urlAudio={ejemplo.audioUrl}
                obtenerAudio={sintetizarAudio}
              />
            </li>
          ))}
        </ul>
      </div>
      {regla.excepciones.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Excepciones</h3>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
            {regla.excepciones.map((excepcion) => (
              <li key={excepcion}>{excepcion}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {regla.comparacionEs ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Comparación con el español</h3>
          <p className="text-sm text-muted-foreground">{regla.comparacionEs}</p>
        </div>
      ) : null}
      {profundo && regla.etimologia ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Origen</h3>
          <p className="text-sm text-muted-foreground">{regla.etimologia}</p>
        </div>
      ) : null}
    </div>
  )
}
