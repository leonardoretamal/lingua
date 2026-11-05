'use client'

import type { EjemploGramatica, ReglaGramatical } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { SparklesIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface PropsPanelGramatica {
  regla: ReglaGramatical
  profundo?: boolean
}

function TituloSeccion({ children }: { children: ReactNode }) {
  return (
    <h3 className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">{children}</h3>
  )
}

function ListaEjemplos({ ejemplos }: { ejemplos: EjemploGramatica[] }) {
  return (
    <ul className="flex flex-col gap-2.5">
      {ejemplos.map((ejemplo) => (
        <li
          key={ejemplo.coreano}
          className="flex items-start justify-between gap-3 rounded-2xl border border-border/60 bg-card/80 p-3.5 shadow-flotante transition-all duration-200 hover:-translate-y-0.5 hover:shadow-elevada"
        >
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="font-sans leading-relaxed font-medium">{ejemplo.coreano}</span>
            <span className="text-xs text-muted-foreground">{ejemplo.romanizacion}</span>
            <span className="text-sm">{ejemplo.traduccion}</span>
          </div>
          <BotonAudio texto={ejemplo.coreano} className="[&>button]:min-h-11 [&>button]:min-w-11" />
        </li>
      ))}
    </ul>
  )
}

export function PanelGramatica({ regla, profundo = false }: PropsPanelGramatica) {
  return (
    <div className="flex flex-col gap-6">
      {profundo ? (
        <Badge variant="periwinkle" className="self-start">
          <SparklesIcon className="size-3" aria-hidden="true" />
          Modo profundo activo
        </Badge>
      ) : null}
      <div className="flex flex-col gap-2">
        <TituloSeccion>Fórmula</TituloSeccion>
        <p className="rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3 font-mono text-sm text-foreground">
          {regla.formula}
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        <TituloSeccion>Ejemplos</TituloSeccion>
        <ListaEjemplos ejemplos={regla.ejemplos} />
      </div>
      {profundo && regla.ejemplosAvanzados && regla.ejemplosAvanzados.length > 0 ? (
        <div className="flex flex-col gap-2.5">
          <TituloSeccion>Ejemplos avanzados</TituloSeccion>
          <ListaEjemplos ejemplos={regla.ejemplosAvanzados} />
        </div>
      ) : null}
      {regla.excepciones.length > 0 ? (
        <div className="flex flex-col gap-2">
          <TituloSeccion>Excepciones</TituloSeccion>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
            {regla.excepciones.map((excepcion) => (
              <li key={excepcion}>{excepcion}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {regla.comparacionEs ? (
        <div className="flex flex-col gap-2">
          <TituloSeccion>Comparación con el español</TituloSeccion>
          <p className="text-sm text-muted-foreground">{regla.comparacionEs}</p>
        </div>
      ) : null}
      {profundo && regla.comparacionEn ? (
        <div className="flex flex-col gap-2">
          <TituloSeccion>Comparación con el inglés</TituloSeccion>
          <p className="text-sm text-muted-foreground">{regla.comparacionEn}</p>
        </div>
      ) : null}
      {profundo && regla.comparacionZh ? (
        <div className="flex flex-col gap-2">
          <TituloSeccion>Comparación con el chino</TituloSeccion>
          <p className="text-sm text-muted-foreground">{regla.comparacionZh}</p>
        </div>
      ) : null}
      {profundo && regla.etimologia ? (
        <div className="flex flex-col gap-2">
          <TituloSeccion>Origen</TituloSeccion>
          <p className="text-sm text-muted-foreground">{regla.etimologia}</p>
        </div>
      ) : null}
    </div>
  )
}
