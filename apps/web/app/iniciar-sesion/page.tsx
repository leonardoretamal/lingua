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
import { Logo } from '@lingua/ui/components/logo'

import { FormularioIniciarSesion } from '@/components/formulario-iniciar-sesion'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Iniciar sesión',
}

interface PropsPaginaIniciarSesion {
  searchParams: Promise<{ destino?: string }>
}

function resolverDestino(valor: string | undefined): string {
  if (!valor) {
    return '/panel'
  }

  try {
    const base = new URL('https://lingua.local')
    const candidato = new URL(valor, base)

    if (candidato.origin !== base.origin) {
      return '/panel'
    }

    return `${candidato.pathname}${candidato.search}`
  } catch {
    return '/panel'
  }
}

export default async function PaginaIniciarSesion({ searchParams }: PropsPaginaIniciarSesion) {
  const [sesion, { destino }] = await Promise.all([obtenerSesion(), searchParams])

  if (sesion) {
    redirect('/panel')
  }

  const destinoSeguro = resolverDestino(destino)

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 py-10">
      <Link
        href="/"
        aria-label="Lingua, ir al inicio"
        className="rounded-2xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <Logo />
      </Link>

      <Card className="w-full max-w-sm rounded-xl border-border shadow-sm ring-0">
        <CardHeader className="items-center gap-3 text-center">
          <CardTitle className="text-2xl">Iniciar sesión</CardTitle>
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
