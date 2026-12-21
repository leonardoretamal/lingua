import { NIVELES_CEFR } from '@lingua/config'
import { Button } from '@lingua/ui/components/button'
import { Card } from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { RepeatIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { ReproductorLeccion } from '@/components/lecciones/reproductor-leccion'
import { isFeatureEnabled } from '@/lib/feature-flags'
import type { LeccionCompleta } from '@/lib/lecciones'
import { obtenerNivelAlcanzado, obtenerUsuarioXp } from '@/lib/panel'
import { obtenerRepasoDeRegla } from '@/lib/progreso-gramatica'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Repaso de gramática',
}

interface PropsPaginaRepasoRegla {
  params: Promise<{ slug: string }>
}

export default async function PaginaRepasoRegla({ params }: PropsPaginaRepasoRegla) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const { slug } = await params

  const [banderaProfunda, preferencias, nivelAlcanzado] = await Promise.all([
    isFeatureEnabled('gramatica-profunda'),
    obtenerUsuarioXp(sesion.user.id),
    obtenerNivelAlcanzado(sesion.user.id),
  ])
  const modoProfundoActivo = banderaProfunda && preferencias.modoGramaticaProfunda
  const repaso = await obtenerRepasoDeRegla(sesion.user.id, slug, modoProfundoActivo)

  if (!repaso) {
    notFound()
  }

  // La misma regla de bloqueo que /gramatica: solo se practica lo que ya se
  // alcanzó en el curso, aunque se llegue por URL directa.
  if (NIVELES_CEFR.indexOf(repaso.nivelCefr) > NIVELES_CEFR.indexOf(nivelAlcanzado)) {
    redirect('/gramatica')
  }

  if (repaso.ejercicios.length === 0) {
    return (
      <div className="flex min-h-dvh items-center justify-center px-6 py-12">
        <Card className="w-full max-w-md rounded-xl border-border p-6 shadow-sm ring-0">
          <EstadoVacio
            titulo="Esta regla todavía no tiene ejercicios"
            descripcion="Cuando sus lecciones tengan ejercicios evaluables, podrás repasarla desde aquí."
            icono={<RepeatIcon aria-hidden="true" />}
            accion={
              <Button
                className="min-h-11 w-full rounded-full"
                nativeButton={false}
                render={<Link href="/gramatica" />}
              >
                Volver a gramática
              </Button>
            }
          />
        </Card>
      </div>
    )
  }

  const leccion: LeccionCompleta = {
    id: `regla-${repaso.slug}`,
    titulo: `Repaso: ${repaso.nombre}`,
    slug: `regla-${repaso.slug}`,
    dificultad: 1,
    tipo: 'estandar',
    intencion: 'gramatica',
    duracionMinutos: 5,
    nivelCefr: repaso.nivelCefr,
    topikLevel: 1,
    cursoTitulo: 'Gramática',
    unidadTitulo: repaso.nombre,
    ejercicios: repaso.ejercicios,
    regla: repaso.regla,
    siguiente: null,
  }

  return (
    <div className="min-h-dvh bg-background">
      <ReproductorLeccion
        key={`regla-${repaso.slug}`}
        leccion={leccion}
        modo="repaso"
        modoProfundo={modoProfundoActivo}
      />
    </div>
  )
}
