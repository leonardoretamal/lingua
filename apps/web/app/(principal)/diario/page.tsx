import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { Revelar } from '@lingua/ui/components/revelar'

import { EditorDiario } from '@/components/diario/editor-diario'
import { ListaEntradas } from '@/components/diario/lista-entradas'
import { listarEntradasDiario, obtenerEntradaDeHoy } from '@/lib/diario'
import { isFeatureEnabled } from '@/lib/feature-flags'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Diario',
}

export default async function PaginaDiario() {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  if (!(await isFeatureEnabled('diario'))) {
    redirect('/panel')
  }

  const [entradaDeHoy, lista] = await Promise.all([
    obtenerEntradaDeHoy(sesion.user.id),
    listarEntradasDiario(sesion.user.id, null),
  ])

  const historial = lista.entradas.filter((entrada) => entrada.id !== entradaDeHoy?.id)

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Revelar>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            Práctica diaria
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">Diario</h1>
          <p className="text-sm text-muted-foreground">
            Una frase al día sobre tu día, corregida por la IA.
          </p>
        </div>
      </Revelar>
      <Revelar retraso={0.06}>
        <EditorDiario entradaInicial={entradaDeHoy} />
      </Revelar>
      <Revelar retraso={0.12}>
        <ListaEntradas
          entradasIniciales={historial}
          siguienteCursorInicial={lista.siguienteCursor}
        />
      </Revelar>
    </div>
  )
}
