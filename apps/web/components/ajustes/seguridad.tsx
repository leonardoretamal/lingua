'use client'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { Button } from '@lingua/ui/components/button'
import { CampoContrasena } from '@lingua/ui/components/campo-contrasena'
import { Label } from '@lingua/ui/components/label'
import { toast } from '@lingua/ui/components/toast'
import { KeyRoundIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { z } from 'zod'

import { MensajeError } from '@/components/formularios/mensaje-error'
import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { clienteAutenticacion } from '@/lib/auth-cliente'
import { erroresPorCampo, limpiarCampo, type ErroresCampo } from '@/lib/errores-formulario'

const CAMPOS = ['actual', 'nueva', 'confirmacion'] as const

const esquema = z
  .object({
    actual: z.string().min(1, 'Ingresa tu contraseña actual'),
    nueva: z.string().min(8, 'La contraseña nueva debe tener al menos 8 caracteres'),
    confirmacion: z.string(),
  })
  .refine((datos) => datos.nueva === datos.confirmacion, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmacion'],
  })

export function Seguridad() {
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [errores, setErrores] = useState<ErroresCampo>({})

  const { ejecutar, cargando, error } = useAccionAsincrona(async () => {
    const validacion = esquema.safeParse({ actual, nueva, confirmacion })

    if (!validacion.success) {
      setErrores(erroresPorCampo(validacion.error, CAMPOS))
      return
    }

    setErrores({})

    const { error: errorCambio } = await clienteAutenticacion.changePassword({
      currentPassword: validacion.data.actual,
      newPassword: validacion.data.nueva,
      revokeOtherSessions: true,
    })

    if (errorCambio) {
      throw new Error(errorCambio.message ?? 'No se pudo cambiar la contraseña')
    }

    setActual('')
    setNueva('')
    setConfirmacion('')
    toast.add({
      title: 'Contraseña actualizada',
      description: 'Las otras sesiones se cerraron.',
      type: 'success',
    })
  })

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    await ejecutar()
  }

  return (
    <Card id="seguridad" variant="glass" className="scroll-mt-6 ring-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRoundIcon className="size-4 text-primary" aria-hidden="true" />
          Seguridad
        </CardTitle>
        <CardDescription>Cambia tu contraseña. Se cierran las demás sesiones.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={manejarEnvio} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="clave-actual">Contraseña actual</Label>
            <CampoContrasena
              id="clave-actual"
              autoComplete="current-password"
              value={actual}
              onChange={(evento) => {
                setActual(evento.target.value)
                setErrores((actuales) => limpiarCampo(actuales, 'actual'))
              }}
              disabled={cargando}
              aria-invalid={Boolean(errores.actual)}
              aria-describedby={errores.actual ? 'clave-actual-error' : undefined}
              className={errores.actual ? 'border-destructive' : undefined}
            />
            <MensajeError id="clave-actual-error">{errores.actual}</MensajeError>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="clave-nueva">Contraseña nueva</Label>
            <CampoContrasena
              id="clave-nueva"
              autoComplete="new-password"
              value={nueva}
              onChange={(evento) => {
                setNueva(evento.target.value)
                setErrores((actuales) => limpiarCampo(actuales, 'nueva'))
              }}
              disabled={cargando}
              aria-invalid={Boolean(errores.nueva)}
              aria-describedby={errores.nueva ? 'clave-nueva-error' : undefined}
              className={errores.nueva ? 'border-destructive' : undefined}
            />
            <MensajeError id="clave-nueva-error">{errores.nueva}</MensajeError>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="clave-confirmacion">Confirmar contraseña nueva</Label>
            <CampoContrasena
              id="clave-confirmacion"
              autoComplete="new-password"
              value={confirmacion}
              onChange={(evento) => {
                setConfirmacion(evento.target.value)
                setErrores((actuales) => limpiarCampo(actuales, 'confirmacion'))
              }}
              disabled={cargando}
              aria-invalid={Boolean(errores.confirmacion)}
              aria-describedby={errores.confirmacion ? 'clave-confirmacion-error' : undefined}
              className={errores.confirmacion ? 'border-destructive' : undefined}
            />
            <MensajeError id="clave-confirmacion-error">{errores.confirmacion}</MensajeError>
          </div>
          {error ? <MensajeError>{error.message}</MensajeError> : null}
          <Button type="submit" size="sm" className="w-fit rounded-full" disabled={cargando}>
            {cargando ? 'Guardando...' : 'Cambiar contraseña'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
