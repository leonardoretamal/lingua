'use client'

import type { ReglaGramatical } from '@lingua/types'
import { Button } from '@lingua/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@lingua/ui/components/dialog'
import { cn } from '@lingua/ui/lib/utils'
import { BookOpenIcon, TriangleAlertIcon } from 'lucide-react'

import { PanelGramatica } from './panel-gramatica'

interface PropsTipGramatica {
  regla: ReglaGramatical
  // Explicación concreta que devuelve la IA cuando reconoce la regla fallada.
  notaError?: string
  profundo?: boolean
  className?: string
}

export function TipGramatica({ regla, notaError, profundo = false, className }: PropsTipGramatica) {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className={cn('min-h-11 min-w-11 rounded-full', className)}
            aria-label={
              notaError
                ? 'Abrir la gramática y la explicación de tu error'
                : 'Abrir la gramática de la lección'
            }
          />
        }
      >
        <BookOpenIcon aria-hidden="true" />
        <span className="hidden sm:inline">{notaError ? 'Ver error' : 'Gramática'}</span>
        {notaError ? (
          <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />
        ) : null}
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto rounded-xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{regla.nombre}</DialogTitle>
          <DialogDescription>Regla de esta lección</DialogDescription>
        </DialogHeader>
        {notaError ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-warning/40 bg-warning/10 p-3">
            <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <p className="text-xs font-semibold tracking-wide text-warning uppercase">
                Explicación de tu error
              </p>
              <p className="text-sm text-foreground">{notaError}</p>
            </div>
          </div>
        ) : null}
        <PanelGramatica regla={regla} profundo={profundo} />
      </DialogContent>
    </Dialog>
  )
}
