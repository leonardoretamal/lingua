import { Button } from '@lingua/ui/components/button'
import { Card } from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { Revelar } from '@lingua/ui/components/revelar'
import { PhoneIcon } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { LlamadaLibre } from '@/components/llamada/llamada-libre'
import { isFeatureEnabled } from '@/lib/feature-flags'
import { obtenerContextoLlamada } from '@/lib/llamada'
import { obtenerSesion } from '@/lib/sesion'

export const metadata: Metadata = {
  title: 'Llamada libre',
}

export default async function PaginaLlamada() {
  const sesion = await obtenerSesion()

  if (!sesion) {
    redirect('/iniciar-sesion')
  }

  if (!(await isFeatureEnabled('modo-llamada'))) {
    redirect('/panel')
  }

  const contexto = await obtenerContextoLlamada(sesion.user.id)

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Revelar>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold tracking-wide text-primary uppercase">
            Modo llamada
          </span>
          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Llama y conversa
          </h1>
          <p className="text-sm text-muted-foreground">
            Habla por voz con la IA sobre la unidad en la que vas. No da XP: es práctica libre.
          </p>
        </div>
      </Revelar>
      {contexto ? (
        <>
          <Revelar retraso={0.06}>
            <Card className="rounded-xl border-border p-4 shadow-sm ring-0">
              <div className="flex flex-col gap-2 text-sm">
                <div className="flex flex-col gap-1">
                  <p className="font-medium">
                    {contexto.cursoTitulo} · {contexto.nivelCefr}
                  </p>
                  <p className="text-muted-foreground">
                    {contexto.unidadTitulo} · {contexto.leccionTitulo}
                  </p>
                </div>
                <p className="break-words">
                  <span className="font-medium">De qué hablar: </span>
                  {contexto.temas.join(', ')}
                </p>
                <p className="text-xs text-muted-foreground">
                  La IA usará solo lo que ya viste en este nivel y en los anteriores, sin contenido
                  futuro.
                </p>
              </div>
            </Card>
          </Revelar>
          <Revelar retraso={0.12}>
            <LlamadaLibre contexto={contexto} />
          </Revelar>
        </>
      ) : (
        <Revelar retraso={0.06}>
          <Card className="flex flex-col items-center gap-4 rounded-xl border-border p-5 text-center shadow-sm ring-0">
            <EstadoVacio
              titulo="Todavía no hay contexto"
              descripcion="La llamada se activa al avanzar en el curso, fuera del nivel Introducción."
              icono={<PhoneIcon aria-hidden="true" />}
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
        </Revelar>
      )}
    </div>
  )
}
