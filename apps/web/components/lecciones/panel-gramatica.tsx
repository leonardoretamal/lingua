'use client'

import type { EjemploGramatica, ReglaGramatical } from '@lingua/types'
import { Badge } from '@lingua/ui/components/badge'
import { BotonAudio } from '@lingua/ui/components/boton-audio'
import { Button } from '@lingua/ui/components/button'
import { SparklesIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

interface PropsPanelGramatica {
  regla: ReglaGramatical
  profundo?: boolean
  slug?: string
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

export function PanelGramatica({ regla, profundo = false, slug }: PropsPanelGramatica) {
  const tieneEjemplosAvanzados =
    profundo && Boolean(regla.ejemplosAvanzados && regla.ejemplosAvanzados.length > 0)
  const puedePracticar = tieneEjemplosAvanzados && Boolean(slug)
  const tieneComparacionesProfundas = Boolean(regla.comparacionEn || regla.comparacionZh)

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
      {profundo && (tieneEjemplosAvanzados || tieneComparacionesProfundas || regla.etimologia) ? (
        <section
          aria-label="Contenido de gramática profunda"
          className="flex flex-col gap-5 rounded-2xl border border-periwinkle/30 bg-periwinkle/5 p-4"
        >
          {tieneEjemplosAvanzados && regla.ejemplosAvanzados ? (
            <div className="flex flex-col gap-2.5">
              <TituloSeccion>Ejemplos avanzados</TituloSeccion>
              <ListaEjemplos ejemplos={regla.ejemplosAvanzados} />
            </div>
          ) : null}
          {tieneComparacionesProfundas ? (
            <div className="flex flex-col gap-2">
              <TituloSeccion>Comparación con el inglés y el chino</TituloSeccion>
              {regla.comparacionEn ? (
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium text-muted-foreground">Inglés</span>
                  <p className="text-sm text-muted-foreground">{regla.comparacionEn}</p>
                </div>
              ) : null}
              {regla.comparacionZh ? (
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium text-muted-foreground">Chino</span>
                  <p className="text-sm text-muted-foreground">{regla.comparacionZh}</p>
                </div>
              ) : null}
            </div>
          ) : null}
          {regla.etimologia ? (
            <div className="flex flex-col gap-2">
              <TituloSeccion>Origen</TituloSeccion>
              <p className="text-sm text-muted-foreground">{regla.etimologia}</p>
            </div>
          ) : null}
          {puedePracticar && slug ? (
            <Button
              variant="secondary"
              className="min-h-11 w-full rounded-xl"
              nativeButton={false}
              render={<Link href={`/gramatica/${slug}/profundizar`} />}
            >
              <SparklesIcon aria-hidden="true" />
              Practicar en profundidad
            </Button>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
