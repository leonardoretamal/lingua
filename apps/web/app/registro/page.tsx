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
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Crear cuenta</CardTitle>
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
