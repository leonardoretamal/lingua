'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { z } from 'zod'

import { Button } from '@lingua/ui/components/button'
import { CampoContrasena } from '@lingua/ui/components/campo-contrasena'
import { Input } from '@lingua/ui/components/input'
import { Label } from '@lingua/ui/components/label'
import { toast } from '@lingua/ui/components/toast'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { clienteAutenticacion } from '@/lib/auth-cliente'
import { traducirErrorAutenticacion } from '@/lib/errores-autenticacion'

const esquemaFormulario = z
  .object({
    nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
    correo: z.email('Ingresa un correo válido'),
    contrasena: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
    confirmacion: z.string(),
  })
  .refine((datos) => datos.contrasena === datos.confirmacion, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmacion'],
  })

export function FormularioRegistro() {
  const enrutador = useRouter()
  const [nombre, setNombre] = useState('')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmacion, setConfirmacion] = useState('')

  const { ejecutar, cargando, error } = useAccionAsincrona(async () => {
    const validacion = esquemaFormulario.safeParse({ nombre, correo, contrasena, confirmacion })

    if (!validacion.success) {
      throw new Error(validacion.error.issues[0]?.message ?? 'Revisa los datos ingresados')
    }

    const { error: errorAutenticacion } = await clienteAutenticacion.signUp.email({
      name: nombre,
      email: correo,
      password: contrasena,
    })

    if (errorAutenticacion) {
      throw new Error(traducirErrorAutenticacion(errorAutenticacion.message ?? ''))
    }

    enrutador.push('/panel')
    enrutador.refresh()
  })

  useEffect(() => {
    if (error) {
      toast.add({
        title: 'No se pudo crear la cuenta',
        description: error.message,
        type: 'error',
      })
    }
  }, [error])

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    await ejecutar()
  }

  return (
    <form onSubmit={manejarEnvio} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="nombre">Nombre</Label>
        <Input
          id="nombre"
          autoComplete="name"
          placeholder="Tu nombre"
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          disabled={cargando}
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="correo">Correo</Label>
        <Input
          id="correo"
          type="email"
          autoComplete="email"
          placeholder="tu@correo.com"
          value={correo}
          onChange={(evento) => setCorreo(evento.target.value)}
          disabled={cargando}
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="contrasena">Contraseña</Label>
        <CampoContrasena
          id="contrasena"
          autoComplete="new-password"
          value={contrasena}
          onChange={(evento) => setContrasena(evento.target.value)}
          disabled={cargando}
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirmacion">Confirmar contraseña</Label>
        <CampoContrasena
          id="confirmacion"
          autoComplete="new-password"
          value={confirmacion}
          onChange={(evento) => setConfirmacion(evento.target.value)}
          disabled={cargando}
          required
        />
      </div>
      <Button
        type="submit"
        size="lg"
        className="mt-1 w-full rounded-full shadow-flotante hover:shadow-glow"
        disabled={cargando}
      >
        {cargando ? 'Creando cuenta...' : 'Crear cuenta'}
      </Button>
    </form>
  )
}
