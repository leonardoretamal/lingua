'use client'

import type { ReactElement } from 'react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@lingua/ui/components/alert-dialog'
import { TriangleAlertIcon } from 'lucide-react'

interface PropsDialogoConfirmacion {
  disparador: ReactElement
  titulo: string
  descripcion: string
  textoConfirmar?: string
  textoCancelar?: string
  onConfirmar: () => void
  cargando?: boolean
}

export function DialogoConfirmacion({
  disparador,
  titulo,
  descripcion,
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  onConfirmar,
  cargando = false,
}: PropsDialogoConfirmacion) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={disparador} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="text-destructive">
            <TriangleAlertIcon aria-hidden="true" />
          </AlertDialogMedia>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descripcion}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={cargando}>{textoCancelar}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={cargando} onClick={onConfirmar}>
            {cargando ? 'Procesando...' : textoConfirmar}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
