import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { FondoMesh } from '@lingua/ui/components/fondo-mesh'
import { Grano } from '@lingua/ui/components/grano'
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
        <section className="relative overflow-hidden rounded-3xl border border-border/60 bg-linear-to-br from-primary/12 via-card to-accent/40 p-6 shadow-flotante sm:p-7">
          <FondoMesh className="z-0" />
          <Grano />
          <PatronCoreano className="pointer-events-none absolute -top-10 -right-10 z-0 size-48 text-primary opacity-[0.06]" />
          <div className="relative z-10 flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-[0.14em] text-primary uppercase">
              Práctica diaria
            </span>
            <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance">
              Diario
            </h1>
            <p className="max-w-xl text-sm text-muted-foreground">
              Una frase al día sobre tu día, corregida por la IA.
            </p>
          </div>
        </section>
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
