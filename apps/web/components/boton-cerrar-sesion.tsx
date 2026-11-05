'use client'

import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

import { Button } from '@lingua/ui/components/button'
import { toast } from '@lingua/ui/components/toast'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { clienteAutenticacion } from '@/lib/auth-cliente'

export function BotonCerrarSesion() {
  const enrutador = useRouter()

  const { ejecutar, cargando, error } = useAccionAsincrona(async () => {
    const { error: errorAutenticacion } = await clienteAutenticacion.signOut()

    if (errorAutenticacion) {
      throw new Error('No se pudo cerrar la sesión')
    }

    enrutador.push('/')
    enrutador.refresh()
  })

  useEffect(() => {
    if (error) {
      toast.add({
        title: 'No se pudo cerrar la sesión',
        description: error.message,
        type: 'error',
      })
    }
  }, [error])

  async function manejarCierre() {
    await ejecutar()
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className="min-h-11 min-w-11 rounded-full text-muted-foreground hover:text-foreground"
      aria-label="Cerrar sesión"
      disabled={cargando}
      onClick={manejarCierre}
    >
      <LogOut className="size-4 sm:hidden" aria-hidden="true" />
      <span className="hidden sm:inline">{cargando ? 'Saliendo...' : 'Cerrar sesión'}</span>
    </Button>
  )
}
