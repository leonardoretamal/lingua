import { Button } from '@lingua/ui/components/button'
import { Card } from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { SparklesIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { PracticaProfunda } from '@/components/gramatica/practica-profunda'
import {
  construirPreguntasProfundas,
  publicarPreguntasProfundas,
} from '@/lib/gramatica-profunda-preguntas'
import {
  obtenerEstadoGramaticaProfunda,
  obtenerReglaParaProfundizar,
  reglaDesbloqueadaPorNivel,
} from '@/lib/gramatica-profunda-servidor'
import { obtenerNivelAlcanzado } from '@/lib/panel'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Práctica profunda de gramática',
}

interface PropsPaginaProfundizar {
  params: Promise<{ slug: string }>
}

export default async function PaginaProfundizar({ params }: PropsPaginaProfundizar) {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  const { slug } = await params
  const [estado, nivelAlcanzado] = await Promise.all([
    obtenerEstadoGramaticaProfunda(sesion.user.id),
    obtenerNivelAlcanzado(sesion.user.id),
  ])

  if (!estado.activo) {
    redirect('/gramatica')
  }

  const regla = await obtenerReglaParaProfundizar(slug)

  if (!regla) {
    notFound()
  }

  if (!reglaDesbloqueadaPorNivel(regla.nivelCefr, nivelAlcanzado)) {
    redirect('/gramatica')
  }

  const preguntas = construirPreguntasProfundas(regla.regla)

  if (preguntas.length === 0) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background px-6 py-12">
        <Card className="w-full max-w-md rounded-xl border-border p-6 shadow-sm ring-0">
          <EstadoVacio
            titulo="Esta regla todavía no tiene práctica profunda"
            descripcion="Cuando la regla tenga ejemplos avanzados suficientes, podrás practicarla aquí."
            icono={<SparklesIcon aria-hidden="true" />}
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

  return (
    <PracticaProfunda
      slug={regla.slug}
      nombre={regla.nombre}
      formula={regla.formula}
      preguntas={publicarPreguntasProfundas(preguntas)}
    />
  )
}
