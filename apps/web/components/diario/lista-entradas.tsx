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
import { toast } from '@lingua/ui/components/toast'
import { NotebookPenIcon } from 'lucide-react'
import { useState } from 'react'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { formatearFechaDiario, listarEntradasDiario } from '@/lib/diario-cliente'
import type { EntradaDiario } from '@/lib/diario-esquemas'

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
      <Card>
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
      {entradas.map((entrada) => (
        <Card key={entrada.id}>
          <CardHeader>
            <CardDescription>{formatearFechaDiario(entrada.creadoEn)}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">{entrada.contenido}</p>
            {entrada.correccion ? (
              <p className="text-sm font-medium">{entrada.correccion}</p>
            ) : null}
            {entrada.traduccion ? (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Lo que quisiste decir: </span>
                {entrada.traduccion}
              </p>
            ) : null}
            {entrada.retroalimentacion ? (
              <p className="text-xs text-muted-foreground">{entrada.retroalimentacion}</p>
            ) : null}
            {entrada.puntaje !== null ? (
              <p className="text-xs text-muted-foreground">Puntaje: {entrada.puntaje}</p>
            ) : null}
          </CardContent>
        </Card>
      ))}
      {cursor ? (
        <Button
          variant="outline"
          className="self-center"
          disabled={cargarMas.cargando}
          onClick={() => void cargarMas.ejecutar()}
        >
          {cargarMas.cargando ? 'Cargando...' : 'Cargar más'}
        </Button>
      ) : null}
    </section>
  )
}
