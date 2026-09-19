import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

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
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Diario</h1>
        <p className="text-sm text-muted-foreground">
          Una frase al día sobre tu día, corregida por la IA.
        </p>
      </div>
      <EditorDiario entradaInicial={entradaDeHoy} />
      <ListaEntradas entradasIniciales={historial} siguienteCursorInicial={lista.siguienteCursor} />
    </div>
  )
}
