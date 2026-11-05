'use client'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { Badge } from '@lingua/ui/components/badge'
import { Button } from '@lingua/ui/components/button'
import { toast } from '@lingua/ui/components/toast'
import { LaptopIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { clienteAutenticacion } from '@/lib/auth-cliente'

export interface SesionListada {
  creada: string | null
  dispositivo: string
  actual: boolean
}

interface PropsSesiones {
  sesiones: SesionListada[]
}

const FORMATO_FECHA = new Intl.DateTimeFormat('es', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

function formatearFecha(creada: string | null): string {
  if (!creada) {
    return 'Fecha desconocida'
  }

  const fecha = new Date(creada)
  return Number.isNaN(fecha.getTime()) ? 'Fecha desconocida' : FORMATO_FECHA.format(fecha)
}

export function Sesiones({ sesiones }: PropsSesiones) {
  const enrutador = useRouter()
  const otras = sesiones.filter((sesion) => !sesion.actual)

  const { ejecutar, cargando } = useAccionAsincrona(async () => {
    const { error } = await clienteAutenticacion.revokeOtherSessions()

    if (error) {
      toast.add({
        title: 'No se pudieron cerrar las sesiones',
        description: error.message ?? 'Intenta de nuevo en un momento.',
        type: 'error',
      })
      return
    }

    toast.add({ title: 'Sesiones cerradas', type: 'success' })
    enrutador.refresh()
  })

  return (
    <Card id="sesiones" variant="glass" className="scroll-mt-6 ring-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LaptopIcon className="size-4 text-primary" aria-hidden="true" />
          Sesiones
        </CardTitle>
        <CardDescription>Dispositivos con la sesión abierta</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <ul className="flex flex-col divide-y divide-border/60">
          {sesiones.map((sesion) => (
            <li
              key={`${sesion.creada ?? 'sin-fecha'}-${sesion.dispositivo}`}
              className="flex items-center justify-between gap-3 py-2.5"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">
                  {sesion.dispositivo}
                  {sesion.actual ? (
                    <Badge variant="periwinkle" className="ml-2">
                      Esta sesión
                    </Badge>
                  ) : null}
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatearFecha(sesion.creada)}
                </span>
              </div>
            </li>
          ))}
        </ul>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit rounded-full"
          disabled={cargando || otras.length === 0}
          onClick={() => void ejecutar()}
        >
          {cargando ? 'Cerrando...' : 'Cerrar las demás sesiones'}
        </Button>
      </CardContent>
    </Card>
  )
}
