'use client'

import { OPCIONES_MINUTOS_SESION } from '@lingua/config'
import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { Revelar } from '@lingua/ui/components/revelar'
import { toast } from '@lingua/ui/components/toast'
import { CalendarDaysIcon, ClockIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { guardarPreferencias } from '@/lib/progreso-cliente'

const DIAS = [
  { valor: 1, etiqueta: 'L', nombre: 'lunes' },
  { valor: 2, etiqueta: 'M', nombre: 'martes' },
  { valor: 3, etiqueta: 'X', nombre: 'miércoles' },
  { valor: 4, etiqueta: 'J', nombre: 'jueves' },
  { valor: 5, etiqueta: 'V', nombre: 'viernes' },
  { valor: 6, etiqueta: 'S', nombre: 'sábado' },
  { valor: 7, etiqueta: 'D', nombre: 'domingo' },
] as const

type MinutosSesion = (typeof OPCIONES_MINUTOS_SESION)[number]

interface PropsPlanEstudio {
  diasEstudio: number[]
  minutosSesion: number
}

export function PlanEstudio({ diasEstudio, minutosSesion }: PropsPlanEstudio) {
  const router = useRouter()
  const minutosIniciales = OPCIONES_MINUTOS_SESION.find((opcion) => opcion === minutosSesion) ?? 10
  const [dias, setDias] = useState<number[]>(diasEstudio)
  const [minutos, setMinutos] = useState<MinutosSesion>(minutosIniciales)
  const planRef = useRef({ dias: diasEstudio, minutos: minutosIniciales })
  planRef.current = { dias, minutos }

  const { ejecutar, cargando } = useAccionAsincrona(async () => {
    try {
      const guardadas = await guardarPreferencias({
        diasEstudio: planRef.current.dias,
        minutosSesion: planRef.current.minutos,
      })
      setDias(guardadas.diasEstudio)
      setMinutos(guardadas.minutosSesion)
      router.refresh()
      toast.add({ title: 'Plan de estudio guardado', type: 'success' })
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo guardar el plan',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  function alternarDia(dia: number) {
    const actuales = planRef.current.dias
    const yaEsta = actuales.includes(dia)

    if (yaEsta && actuales.length === 1) {
      toast.add({
        title: 'Elige al menos un día',
        description: 'El plan necesita un día de estudio para sugerirte una sesión.',
        type: 'error',
      })
      return
    }

    const siguientes = yaEsta
      ? actuales.filter((valor) => valor !== dia)
      : [...actuales, dia].sort((a, b) => a - b)

    planRef.current = { ...planRef.current, dias: siguientes }
    setDias(siguientes)
    void ejecutar()
  }

  function elegirMinutos(opcion: MinutosSesion) {
    planRef.current = { ...planRef.current, minutos: opcion }
    setMinutos(opcion)
    void ejecutar()
  }

  return (
    <Revelar retraso={0.04}>
      <Card variant="glass" className="ring-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarDaysIcon className="size-4 text-primary" aria-hidden="true" />
            Plan de estudio
          </CardTitle>
          <CardDescription>Elige qué días practicas y cuánto dura cada sesión</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">Días de estudio</span>
            <div className="flex flex-wrap gap-2">
              {DIAS.map((dia) => {
                const activo = dias.includes(dia.valor)

                return (
                  <Button
                    key={dia.valor}
                    type="button"
                    variant={activo ? 'default' : 'outline'}
                    size="sm"
                    className="size-9 rounded-full p-0"
                    disabled={cargando}
                    aria-pressed={activo}
                    aria-label={dia.nombre}
                    title={dia.nombre}
                    onClick={() => alternarDia(dia.valor)}
                  >
                    {dia.etiqueta}
                  </Button>
                )
              })}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <span className="flex items-center gap-2 text-sm font-medium">
              <ClockIcon className="size-4 text-periwinkle" aria-hidden="true" />
              Minutos por sesión
            </span>
            <div className="flex flex-wrap gap-2">
              {OPCIONES_MINUTOS_SESION.map((opcion) => (
                <Button
                  key={opcion}
                  type="button"
                  variant={minutos === opcion ? 'default' : 'outline'}
                  size="sm"
                  className="rounded-full active:scale-[0.98]"
                  disabled={cargando}
                  aria-pressed={minutos === opcion}
                  onClick={() => elegirMinutos(opcion)}
                >
                  {opcion} min
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              El panel te propondrá la próxima lección según estos días y esta duración.
            </p>
          </div>
        </CardContent>
      </Card>
    </Revelar>
  )
}
