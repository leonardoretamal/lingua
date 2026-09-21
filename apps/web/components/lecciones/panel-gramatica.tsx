'use client'

import type { EjemploGramatica, ReglaGramatical } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { SparklesIcon } from 'lucide-react'

import { sintetizarAudio } from '@/lib/ia/cliente'

interface PropsPanelGramatica {
  regla: ReglaGramatical
  profundo?: boolean
}

function ListaEjemplos({ ejemplos }: { ejemplos: EjemploGramatica[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {ejemplos.map((ejemplo) => (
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
  )
}

export function PanelGramatica({ regla, profundo = false }: PropsPanelGramatica) {
  return (
    <div className="flex flex-col gap-5">
      {profundo ? (
        <Badge variant="secondary" className="self-start">
          <SparklesIcon className="size-3" aria-hidden="true" />
          Modo profundo activo
        </Badge>
      ) : null}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Fórmula</h3>
        <p className="rounded-lg bg-secondary px-3 py-2 font-mono text-sm">{regla.formula}</p>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">Ejemplos</h3>
        <ListaEjemplos ejemplos={regla.ejemplos} />
      </div>
      {profundo && regla.ejemplosAvanzados && regla.ejemplosAvanzados.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Ejemplos avanzados</h3>
          <ListaEjemplos ejemplos={regla.ejemplosAvanzados} />
        </div>
      ) : null}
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
      {profundo && regla.comparacionEn ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Comparación con el inglés</h3>
          <p className="text-sm text-muted-foreground">{regla.comparacionEn}</p>
        </div>
      ) : null}
      {profundo && regla.comparacionZh ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Comparación con el chino</h3>
          <p className="text-sm text-muted-foreground">{regla.comparacionZh}</p>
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
