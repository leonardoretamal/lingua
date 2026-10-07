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
import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { Grano } from '@lingua/ui/components/grano'
import { Logo } from '@lingua/ui/components/logo'
import { Mascota } from '@lingua/ui/components/mascota'

import { FormularioRegistro } from '@/components/formulario-registro'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Crear cuenta',
}

export default async function PaginaRegistro() {
  const sesion = await obtenerSesion()

  if (sesion) {
    redirect('/panel')
  }

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-6 overflow-hidden px-4 py-10">
      <FondoMesh />
      <Grano className="opacity-[0.04]" />

      <Link
        href="/"
        aria-label="Lingua, ir al inicio"
        className="rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <Logo />
      </Link>

      <Card variant="glass" className="w-full max-w-sm rounded-4xl">
        <CardHeader className="items-center gap-3 text-center">
          <Mascota tamano={72} expresion="feliz" titulo="Mascota de Lingua" />
          <CardTitle className="font-display text-2xl">Crear cuenta</CardTitle>
          <CardDescription>Empieza a aprender coreano desde cero.</CardDescription>
        </CardHeader>
        <CardContent>
          <FormularioRegistro />
        </CardContent>
        <CardFooter className="justify-center text-sm text-muted-foreground">
          <span>
            ¿Ya tienes cuenta?{' '}
            <Link href="/iniciar-sesion" className="font-medium text-primary hover:underline">
              Inicia sesión
            </Link>
          </span>
        </CardFooter>
      </Card>
    </main>
  )
}
