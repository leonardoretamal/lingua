'use client'

import { Badge } from '@lingua/ui/components/badge'
import { cn } from '@lingua/ui/lib/utils'
import { CloudIcon, LoaderCircleIcon, MonitorIcon, SmartphoneIcon } from 'lucide-react'

import {
  describirMotorTranscripcion,
  type ClaveDescripcionMotor,
  type MotorTranscripcion,
} from '@/lib/voz/motor-transcripcion'

interface PropsEtiquetaMotorTranscripcion {
  motor: MotorTranscripcion | null
  cargando?: boolean
  progreso?: number | null
  className?: string
}

const ESTILOS: Record<ClaveDescripcionMotor, string> = {
  tinyasr: 'border-primary/40 bg-primary/10 text-foreground',
  preparando: 'border-primary/40 bg-primary/10 text-foreground',
  'respaldo-en-linea': 'border-warning/40 bg-warning/10 text-foreground',
  'voz-del-navegador': 'border-border bg-muted text-foreground',
}

export function EtiquetaMotorTranscripcion({
  motor,
  cargando = false,
  progreso = null,
  className,
}: PropsEtiquetaMotorTranscripcion) {
  const descripcion = describirMotorTranscripcion({ motor, cargando, progreso })

  if (!descripcion) {
    return null
  }

  const Icono =
    descripcion.clave === 'preparando'
      ? LoaderCircleIcon
      : descripcion.motor === 'tinyasr'
        ? SmartphoneIcon
        : descripcion.motor === 'respaldo-en-linea'
          ? CloudIcon
          : MonitorIcon

  return (
    <Badge
      variant="outline"
      className={cn(
        'h-auto min-h-6 max-w-full gap-1.5 px-2.5 py-1 text-xs leading-tight font-medium whitespace-normal',
        ESTILOS[descripcion.clave],
        className,
      )}
      aria-label={descripcion.etiquetaAccesible}
      title={descripcion.etiquetaAccesible}
    >
      <Icono
        className={cn(
          descripcion.clave === 'preparando' &&
            'motion-safe:animate-spin motion-reduce:animate-none',
        )}
        aria-hidden="true"
      />
      <span>{descripcion.texto}</span>
    </Badge>
  )
}
