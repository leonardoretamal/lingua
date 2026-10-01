'use client'

import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { EstadoVacio } from '@lingua/ui/components/estado-vacio'
import { Revelar } from '@lingua/ui/components/revelar'
import { toast } from '@lingua/ui/components/toast'
import { cn } from '@lingua/ui/lib/utils'
import { CheckCircle2Icon, InfoIcon, NotebookPenIcon } from 'lucide-react'
import { useState } from 'react'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { formatearFechaDiario, listarEntradasDiario } from '@/lib/diario-cliente'
import type { EntradaDiario } from '@/lib/diario-esquemas'

const TARJETA =
  'rounded-2xl border border-border/70 bg-card/90 shadow-flotante ring-0 backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-elevada'

interface PropsListaEntradas {
  entradasIniciales: EntradaDiario[]
  siguienteCursorInicial: string | null
}

export function ListaEntradas({ entradasIniciales, siguienteCursorInicial }: PropsListaEntradas) {
  const [entradas, setEntradas] = useState(entradasIniciales)
  const [cursor, setCursor] = useState(siguienteCursorInicial)

  const cargarMas = useAccionAsincrona(async () => {
    if (!cursor) {
      return
    }

    try {
      const pagina = await listarEntradasDiario(cursor)
      setEntradas((actuales) => [...actuales, ...pagina.entradas])
      setCursor(pagina.siguienteCursor)
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo cargar más',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  if (entradas.length === 0) {
    return (
      <Card className={TARJETA}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <NotebookPenIcon className="size-4 text-chart-2" aria-hidden="true" />
            Tu diario
          </CardTitle>
          <CardDescription>Aquí quedará el historial de tus frases</CardDescription>
        </CardHeader>
        <CardContent>
          <EstadoVacio
            titulo="Todavía no escribes nada"
            descripcion="Tu primera frase de hoy aparecerá aquí."
            icono={<NotebookPenIcon aria-hidden="true" />}
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <section aria-label="Historial del diario" className="flex flex-col gap-4">
      {entradas.map((entrada, indice) => (
        <Revelar key={entrada.id} retraso={Math.min(indice * 0.05, 0.3)}>
          <article className={cn(TARJETA, 'flex flex-col gap-3 p-4')}>
            <p className="text-xs font-medium text-muted-foreground">
              {formatearFechaDiario(entrada.creadoEn)}
            </p>
            <div className="flex flex-col gap-1 rounded-xl border border-border/70 bg-muted/30 p-3">
              <span className="text-xs font-medium text-muted-foreground">Tu frase original</span>
              <p className="text-sm text-foreground">{entrada.contenido}</p>
            </div>
            {entrada.correccion ? (
              <div className="flex items-start gap-2 rounded-xl border border-success/40 bg-success/10 p-3">
                <CheckCircle2Icon
                  className="mt-0.5 size-4 shrink-0 text-success"
                  aria-hidden="true"
                />
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-success">Corrección</span>
                  <p className="text-sm font-medium">{entrada.correccion}</p>
                </div>
              </div>
            ) : null}
            {entrada.traduccion ? (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Lo que quisiste decir: </span>
                {entrada.traduccion}
              </p>
            ) : null}
            {entrada.retroalimentacion ? (
              <div className="flex items-start gap-2 rounded-xl border border-border/70 bg-muted/30 p-3">
                <InfoIcon className="mt-0.5 size-4 shrink-0 text-info" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">{entrada.retroalimentacion}</p>
              </div>
            ) : null}
            {entrada.puntaje !== null ? (
              <span className="w-fit rounded-full border border-border/70 bg-background px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                Puntaje: {entrada.puntaje}
              </span>
            ) : null}
          </article>
        </Revelar>
      ))}
      {cursor ? (
        <Button
          variant="outline"
          className="self-center rounded-xl active:scale-[0.98]"
          disabled={cargarMas.cargando}
          onClick={() => void cargarMas.ejecutar()}
        >
          {cargarMas.cargando ? 'Cargando...' : 'Cargar más'}
        </Button>
      ) : null}
    </section>
  )
}
