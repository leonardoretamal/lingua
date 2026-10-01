import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { PatronCoreano } from '@lingua/ui/components/patron-coreano'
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
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-linear-to-br from-primary/10 via-card to-accent/10 p-6 shadow-flotante">
          <PatronCoreano className="pointer-events-none absolute -top-8 -right-8 size-44 opacity-[0.08]" />
          <div className="relative flex flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-wide text-primary">
              Práctica diaria
            </span>
            <h1 className="text-2xl font-semibold tracking-tight">Diario</h1>
            <p className="text-sm text-muted-foreground">
              Una frase al día sobre tu día, corregida por la IA.
            </p>
          </div>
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
