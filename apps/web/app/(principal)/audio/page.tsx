import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { HeadphonesIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { ReproductorAudio } from '@/components/audio/reproductor-audio'
import { obtenerFrasesDeLeccion } from '@/lib/audio-frases'
import { isFeatureEnabled } from '@/lib/feature-flags'
import { obtenerMapaCurso } from '@/lib/panel'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Modo audio',
}

interface PropsPaginaAudio {
  searchParams: Promise<{ leccion?: string }>
}

export default async function PaginaAudio({ searchParams }: PropsPaginaAudio) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  if (!(await isFeatureEnabled('modo-audio'))) {
    redirect('/panel')
  }

  const mapa = await obtenerMapaCurso(sesion.user.id)

  if (!mapa) {
    redirect('/iniciar-sesion')
  }

  const disponibles = mapa.unidades
    .flatMap((unidad) => unidad.lecciones)
    .filter((leccion) => !leccion.esPruebaNivel && leccion.estado !== 'bloqueada')

  const parametros = await searchParams
  const slug =
    disponibles.find((leccion) => leccion.slug === parametros.leccion)?.slug ?? disponibles[0]?.slug

  const leccion = slug ? await obtenerFrasesDeLeccion(slug) : null

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Modo audio</h1>
        <p className="text-sm text-muted-foreground">
          Escucha las frases de una lección en bucle, ideal para practicar sin mirar la pantalla.
        </p>
      </div>
      {disponibles.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {disponibles.map((opcion) => (
            <Button
              key={opcion.slug}
              nativeButton={false}
              variant={opcion.slug === slug ? 'default' : 'outline'}
              size="sm"
              render={<Link href={`/audio?leccion=${opcion.slug}`} />}
            >
              {opcion.titulo}
            </Button>
          ))}
        </div>
      ) : null}
      {leccion && slug && leccion.frases.length > 0 ? (
        <ReproductorAudio titulo={leccion.titulo} leccionSlug={slug} frases={leccion.frases} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HeadphonesIcon className="size-4 text-chart-2" aria-hidden="true" />
              Sin frases disponibles
            </CardTitle>
            <CardDescription>
              Completa tus primeras lecciones para escuchar sus frases aquí.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button nativeButton={false} render={<Link href="/panel" />}>
              Volver al panel
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
