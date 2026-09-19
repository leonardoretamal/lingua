import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'

import { FormularioIniciarSesion } from '@/components/formulario-iniciar-sesion'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Iniciar sesión',
}

interface PropsPaginaIniciarSesion {
  searchParams: Promise<{ destino?: string }>
}

export default async function PaginaIniciarSesion({ searchParams }: PropsPaginaIniciarSesion) {
  const [sesion, { destino }] = await Promise.all([obtenerSesion(), searchParams])

  if (sesion) {
    redirect('/panel')
  }

  const destinoSeguro =
    destino && destino.startsWith('/') && !destino.startsWith('//') ? destino : '/panel'

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Iniciar sesión</CardTitle>
          <CardDescription>Ingresa con tu correo y contraseña.</CardDescription>
        </CardHeader>
        <CardContent>
          <FormularioIniciarSesion destino={destinoSeguro} />
        </CardContent>
        <CardFooter className="justify-center text-sm text-muted-foreground">
          <span>
            ¿No tienes cuenta?{' '}
            <Link href="/registro" className="font-medium text-primary hover:underline">
              Crea una
            </Link>
          </span>
        </CardFooter>
      </Card>
    </main>
  )
}
