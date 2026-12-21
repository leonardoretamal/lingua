'use client'

import type { NivelCEFR, ReglaGramatical } from '@lingua/types'
import { NIVELES_CEFR } from '@lingua/config'
import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@lingua/ui/components/dialog'
import { Revelar } from '@lingua/ui/components/revelar'
import { cn } from '@lingua/ui/lib/utils'
import { BookOpenIcon, LockIcon, RepeatIcon, SparklesIcon } from 'lucide-react'
import Link from 'next/link'

import { PanelGramatica } from '@/components/lecciones/panel-gramatica'
import type { ProgresoRegla } from '@/lib/progreso-gramatica'

export interface ReglaListada {
  id: string
  slug: string
  nivelCefr: NivelCEFR
  regla: ReglaGramatical
}

interface PropsListaReglas {
  reglas: ReglaListada[]
  modoProfundo: boolean
  nivelAlcanzado: NivelCEFR
  progresoPorRegla: Record<string, ProgresoRegla>
}

export function ListaReglas({
  reglas,
  modoProfundo,
  nivelAlcanzado,
  progresoPorRegla,
}: PropsListaReglas) {
  const indiceAlcanzado = NIVELES_CEFR.indexOf(nivelAlcanzado)

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {reglas.map((item, indice) => {
        const indiceRegla = NIVELES_CEFR.indexOf(item.nivelCefr)
        const bloqueada = indiceRegla > indiceAlcanzado
        const aviso =
          indiceRegla === indiceAlcanzado + 1
            ? `Completa el nivel ${nivelAlcanzado} para desbloquear esta gramática.`
            : `Se desbloquea al alcanzar el nivel ${item.nivelCefr}.`
        const progreso = progresoPorRegla[item.id]
        const porcentajeLecciones =
          progreso && progreso.leccionesTotales > 0
            ? Math.round((progreso.leccionesCompletadas * 100) / progreso.leccionesTotales)
            : 0

        return (
          <Revelar key={item.id} retraso={indice * 0.05} className="h-full">
            <Card
              className={cn(
                'h-full rounded-xl border bg-card shadow-sm ring-0 transition-colors duration-200',
                bloqueada
                  ? 'border-dashed border-border/70 bg-muted/40 opacity-80'
                  : 'border-border',
              )}
            >
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={bloqueada ? 'outline' : 'periwinkle'}>{item.nivelCefr}</Badge>
                  {bloqueada ? (
                    <span className="flex size-6 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <LockIcon className="size-3.5" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>
                <CardTitle>{item.regla.nombre}</CardTitle>
                <CardDescription className="mt-1 w-fit rounded-lg bg-muted/60 px-2 py-1 font-mono text-xs">
                  {item.regla.formula}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {bloqueada ? (
                  <div className="flex flex-col gap-1">
                    <p className="text-sm text-foreground">{aviso}</p>
                    <p className="text-xs text-muted-foreground">
                      La gramática se desbloquea con tu avance en el curso.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {progreso ? (
                      <div className="flex flex-col gap-2.5 rounded-xl border border-border/60 bg-muted/30 p-3">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-muted-foreground">Lecciones completadas</span>
                          <span className="font-medium tabular-nums">
                            {progreso.leccionesCompletadas} de {progreso.leccionesTotales}
                          </span>
                        </div>
                        <div
                          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                          role="progressbar"
                          aria-label="Lecciones completadas de esta regla"
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={porcentajeLecciones}
                        >
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${porcentajeLecciones}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-muted-foreground">Ejercicios practicados</span>
                          <span className="font-medium tabular-nums">
                            {progreso.ejerciciosPracticados} de {progreso.ejerciciosTotales}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-muted-foreground">Acierto</span>
                          <span className="font-medium tabular-nums">
                            {progreso.porcentajeAcierto === null
                              ? 'Sin datos'
                              : `${progreso.porcentajeAcierto}%`}
                          </span>
                        </div>
                      </div>
                    ) : null}
                    <Dialog>
                      <DialogTrigger
                        render={
                          <Button
                            variant="outline"
                            size="sm"
                            className="min-h-11 w-full rounded-xl"
                          />
                        }
                      >
                        <BookOpenIcon aria-hidden="true" />
                        Ver regla
                      </DialogTrigger>
                      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
                        <DialogHeader>
                          <DialogTitle>{item.regla.nombre}</DialogTitle>
                          <DialogDescription>Nivel {item.nivelCefr}</DialogDescription>
                        </DialogHeader>
                        <PanelGramatica
                          regla={item.regla}
                          profundo={modoProfundo}
                          slug={item.slug}
                        />
                      </DialogContent>
                    </Dialog>
                    {modoProfundo &&
                    item.regla.ejemplosAvanzados &&
                    item.regla.ejemplosAvanzados.length > 0 ? (
                      <Button
                        size="sm"
                        className="min-h-11 w-full rounded-xl"
                        nativeButton={false}
                        render={<Link href={`/gramatica/${item.slug}/profundizar`} />}
                      >
                        <SparklesIcon aria-hidden="true" />
                        Practicar en profundidad
                      </Button>
                    ) : null}
                    {progreso && progreso.ejerciciosTotales > 0 ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="min-h-11 w-full rounded-xl"
                        nativeButton={false}
                        render={<Link href={`/gramatica/${item.slug}/repaso`} />}
                      >
                        <RepeatIcon aria-hidden="true" />
                        Repasar esta regla
                      </Button>
                    ) : (
                      <p className="text-center text-xs text-muted-foreground">
                        Todavía no hay ejercicios para repasar esta regla.
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </Revelar>
        )
      })}
    </div>
  )
}
