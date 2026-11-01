'use client'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { Button } from '@lingua/ui/components/button'
import { Input } from '@lingua/ui/components/input'
import { Label } from '@lingua/ui/components/label'
import { toast } from '@lingua/ui/components/toast'
import { UserIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { z } from 'zod'

import { MensajeError } from '@/components/formularios/mensaje-error'
import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { actualizarPerfil } from '@/lib/cuenta-cliente'
import { erroresPorCampo, limpiarCampo, type ErroresCampo } from '@/lib/errores-formulario'

const esquema = z.object({
  nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
})

interface PropsPerfil {
  nombre: string
  correo: string
}

export function Perfil({ nombre, correo }: PropsPerfil) {
  const enrutador = useRouter()
  const [valor, setValor] = useState(nombre)
  const [errores, setErrores] = useState<ErroresCampo>({})

  const { ejecutar, cargando, error } = useAccionAsincrona(async () => {
    const validacion = esquema.safeParse({ nombre: valor })

    if (!validacion.success) {
      setErrores(erroresPorCampo(validacion.error, ['nombre']))
      return
    }

    setErrores({})

    await actualizarPerfil(validacion.data.nombre)

    toast.add({ title: 'Perfil actualizado', type: 'success' })
    enrutador.refresh()
  })

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    await ejecutar()
  }

  return (
    <Card id="perfil" variant="glass" className="scroll-mt-6 ring-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserIcon className="size-4 text-primary" aria-hidden="true" />
          Perfil
        </CardTitle>
        <CardDescription>Tu nombre y el correo de la cuenta</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={manejarEnvio} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="perfil-nombre">Nombre</Label>
            <Input
              id="perfil-nombre"
              autoComplete="name"
              value={valor}
              onChange={(evento) => {
                setValor(evento.target.value)
                setErrores((actuales) => limpiarCampo(actuales, 'nombre'))
              }}
              disabled={cargando}
              aria-invalid={Boolean(errores.nombre)}
              aria-describedby={errores.nombre ? 'perfil-nombre-error' : undefined}
              className={errores.nombre ? 'border-destructive' : undefined}
            />
            <MensajeError id="perfil-nombre-error">{errores.nombre}</MensajeError>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="perfil-correo">Correo</Label>
            <Input id="perfil-correo" value={correo} disabled readOnly />
            <p className="text-xs text-muted-foreground">El correo no se puede cambiar todavía.</p>
          </div>
          {error ? <MensajeError>{error.message}</MensajeError> : null}
          <Button
            type="submit"
            size="sm"
            className="w-fit rounded-full"
            disabled={cargando || valor.trim() === nombre}
          >
            {cargando ? 'Guardando...' : 'Guardar nombre'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
