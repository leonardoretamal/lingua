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
import { LockIcon } from 'lucide-react'

import { PanelGramatica } from '@/components/lecciones/panel-gramatica'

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
}

export function ListaReglas({ reglas, modoProfundo, nivelAlcanzado }: PropsListaReglas) {
  const indiceAlcanzado = NIVELES_CEFR.indexOf(nivelAlcanzado)

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {reglas.map((item) => {
        const indiceRegla = NIVELES_CEFR.indexOf(item.nivelCefr)
        const bloqueada = indiceRegla > indiceAlcanzado
        const aviso =
          indiceRegla === indiceAlcanzado + 1
            ? `Completa el nivel ${nivelAlcanzado} para desbloquear esta gramática.`
            : `Se desbloquea al alcanzar el nivel ${item.nivelCefr}.`

        return (
          <Card key={item.id} className={bloqueada ? 'opacity-70' : undefined}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline">{item.nivelCefr}</Badge>
                {bloqueada ? (
                  <LockIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                ) : null}
              </div>
              <CardTitle>{item.regla.nombre}</CardTitle>
              <CardDescription className="font-mono text-xs">{item.regla.formula}</CardDescription>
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
                <Dialog>
                  <DialogTrigger render={<Button variant="outline" size="sm" />}>
                    Ver regla
                  </DialogTrigger>
                  <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle>{item.regla.nombre}</DialogTitle>
                      <DialogDescription>Nivel {item.nivelCefr}</DialogDescription>
                    </DialogHeader>
                    <PanelGramatica regla={item.regla} profundo={modoProfundo} />
                  </DialogContent>
                </Dialog>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
