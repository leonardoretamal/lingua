import { Button } from '@lingua/ui/components/button'
import { Card } from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { Revelar } from '@lingua/ui/components/revelar'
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
      <Revelar>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            Modo audio
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Escucha y practica
          </h1>
          <p className="text-sm text-muted-foreground">
            Escucha las frases de una lección en bucle, ideal para practicar sin mirar la pantalla.
          </p>
        </div>
      </Revelar>
      {disponibles.length > 0 ? (
        <Revelar retraso={0.06}>
          <Card className="rounded-xl border-border p-4 shadow-sm ring-0">
            <div className="flex flex-wrap gap-2">
              {disponibles.map((opcion) => (
                <Button
                  key={opcion.slug}
                  nativeButton={false}
                  variant={opcion.slug === slug ? 'default' : 'outline'}
                  size="sm"
                  className="min-h-11 rounded-full active:scale-[0.98]"
                  render={<Link href={`/audio?leccion=${opcion.slug}`} />}
                >
                  {opcion.titulo}
                </Button>
              ))}
            </div>
          </Card>
        </Revelar>
      ) : null}
      <Revelar retraso={0.12}>
        {leccion && slug && leccion.frases.length > 0 ? (
          <ReproductorAudio
            key={slug}
            titulo={leccion.titulo}
            leccionSlug={slug}
            frases={leccion.frases}
          />
        ) : (
          <Card className="flex flex-col items-center gap-4 rounded-xl border-border p-5 text-center shadow-sm ring-0">
            <EstadoVacio
              titulo="Sin frases disponibles"
              descripcion="Completa tus primeras lecciones para escuchar sus frases aquí."
              icono={<HeadphonesIcon aria-hidden="true" />}
              accion={
                <Button
                  className="min-h-11 rounded-full active:scale-[0.98]"
                  nativeButton={false}
                  render={<Link href="/panel" />}
                >
                  Volver al panel
                </Button>
              }
            />
          </Card>
        )}
      </Revelar>
    </div>
  )
}
