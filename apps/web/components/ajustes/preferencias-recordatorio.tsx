'use client'

import { BellIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { Label } from '@lingua/ui/components/label'
import { Revelar } from '@lingua/ui/components/revelar'
import { toast } from '@lingua/ui/components/toast'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import {
  desuscribirDispositivo,
  eliminarSuscripcionEnServidor,
  guardarPreferenciasRecordatorio,
  haySoportePush,
  registrarSuscripcionEnServidor,
  serializarSuscripcion,
  suscribirDispositivo,
  zonaHorariaActual,
} from '@/lib/push-cliente'

const HORAS = Array.from({ length: 24 }, (_, indice) => indice)

function formatearHora(hora: number): string {
  return `${String(hora).padStart(2, '0')}:00`
}

interface PropsPreferenciasRecordatorio {
  clavePublica: string
  habilitadoInicial: boolean
  horaInicial: number
  zonaInicial: string
}

export function PreferenciasRecordatorio({
  clavePublica,
  habilitadoInicial,
  horaInicial,
  zonaInicial,
}: PropsPreferenciasRecordatorio) {
  const [soportado, setSoportado] = useState(false)
  const [habilitado, setHabilitado] = useState(habilitadoInicial)
  const [hora, setHora] = useState(horaInicial)
  const horaPendiente = useRef(horaInicial)

  useEffect(() => {
    setSoportado(haySoportePush() && clavePublica.length > 0)
  }, [clavePublica])

  const activar = useAccionAsincrona(async () => {
    try {
      const permiso = await Notification.requestPermission()

      if (permiso !== 'granted') {
        toast.add({
          title: 'Notificaciones bloqueadas',
          description:
            'Habilita las notificaciones de Lingua en tu navegador para recibir el recordatorio.',
          type: 'error',
        })
        return
      }

      const suscripcion = await suscribirDispositivo(clavePublica)
      await registrarSuscripcionEnServidor(
        serializarSuscripcion(suscripcion),
        horaPendiente.current,
        zonaHorariaActual(),
      )
      setHabilitado(true)
      toast.add({ title: 'Recordatorio activado', type: 'success' })
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo activar el recordatorio',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  const desactivar = useAccionAsincrona(async () => {
    try {
      const endpoint = await desuscribirDispositivo()

      if (endpoint) {
        await eliminarSuscripcionEnServidor(endpoint)
      } else {
        await guardarPreferenciasRecordatorio({
          habilitado: false,
          hora: horaPendiente.current,
          zonaHoraria: zonaHorariaActual(),
        })
      }

      setHabilitado(false)
      toast.add({ title: 'Recordatorio desactivado', type: 'success' })
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo desactivar el recordatorio',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  const cambiarHora = useAccionAsincrona(async () => {
    try {
      await guardarPreferenciasRecordatorio({
        habilitado,
        hora: horaPendiente.current,
        zonaHoraria: zonaHorariaActual(),
      })
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo guardar la hora',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  const cargando = activar.cargando || desactivar.cargando || cambiarHora.cargando

  function alCambiarHora(valor: number) {
    horaPendiente.current = valor
    setHora(valor)
    void cambiarHora.ejecutar()
  }

  function alternar() {
    if (habilitado) {
      void desactivar.ejecutar()
    } else {
      void activar.ejecutar()
    }
  }

  return (
    <Revelar>
      <Card className="rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellIcon className="size-4 text-chart-1" aria-hidden="true" />
            Recordatorio diario
          </CardTitle>
          <CardDescription>Te enviamos una notificación a la hora que elijas</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">
              {habilitado ? 'Activado' : 'Desactivado'}
            </span>
            <Button
              type="button"
              variant={habilitado ? 'default' : 'outline'}
              size="sm"
              className="rounded-full active:scale-[0.98]"
              disabled={!soportado || cargando}
              aria-pressed={habilitado}
              onClick={alternar}
            >
              {habilitado ? 'Desactivar' : 'Activar'}
            </Button>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="hora-recordatorio">Hora del recordatorio</Label>
            <select
              id="hora-recordatorio"
              value={hora}
              disabled={!soportado || cargando}
              onChange={(evento) => alCambiarHora(Number(evento.target.value))}
              className="h-9 w-32 rounded-xl border border-input bg-background px-3 text-sm text-foreground transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              {HORAS.map((opcion) => (
                <option key={opcion} value={opcion}>
                  {formatearHora(opcion)}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">Zona horaria: {zonaInicial}</p>
          </div>
          {!soportado ? (
            <p className="text-xs text-muted-foreground">
              Este navegador no permite notificaciones push. En el celular, instala Lingua como app
              desde el menú del navegador y vuelve a intentarlo.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </Revelar>
  )
}
