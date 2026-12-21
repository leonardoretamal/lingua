'use client'

import { OPCIONES_META_DIARIA, XP_POR_MINUTO_META } from '@lingua/config'
import { Button } from '@lingua/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@lingua/ui/components/card'
import { Revelar } from '@lingua/ui/components/revelar'
import { toast } from '@lingua/ui/components/toast'
import { SparklesIcon, TargetIcon } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { guardarPreferencias } from '@/lib/progreso-cliente'

type MetaDiaria = (typeof OPCIONES_META_DIARIA)[number]

interface PropsPreferenciasEstudio {
  metaDiariaMinutos: number
  modoGramaticaProfunda: boolean
  banderaProfunda: boolean
}

export function PreferenciasEstudio({
  metaDiariaMinutos,
  modoGramaticaProfunda,
  banderaProfunda,
}: PropsPreferenciasEstudio) {
  const router = useRouter()
  const metaInicial = OPCIONES_META_DIARIA.find((opcion) => opcion === metaDiariaMinutos) ?? 5
  const [meta, setMeta] = useState<MetaDiaria>(metaInicial)
  const [profundo, setProfundo] = useState(modoGramaticaProfunda)
  const preferenciasRef = useRef({ meta: metaInicial, profundo: modoGramaticaProfunda })
  preferenciasRef.current = { meta, profundo }

  const { ejecutar, cargando } = useAccionAsincrona(async () => {
    try {
      const guardadas = await guardarPreferencias({
        metaDiariaMinutos: preferenciasRef.current.meta,
        modoGramaticaProfunda: preferenciasRef.current.profundo,
      })
      setMeta(guardadas.metaDiariaMinutos)
      setProfundo(guardadas.modoGramaticaProfunda)
      router.refresh()
      toast.add({ title: 'Preferencias guardadas', type: 'success' })
    } catch (excepcion) {
      toast.add({
        title: 'No se pudieron guardar las preferencias',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  function actualizar(cambios: { meta?: MetaDiaria; profundo?: boolean }) {
    preferenciasRef.current = {
      meta: cambios.meta ?? preferenciasRef.current.meta,
      profundo: cambios.profundo ?? preferenciasRef.current.profundo,
    }

    if (cambios.meta !== undefined) {
      setMeta(cambios.meta)
    }

    if (cambios.profundo !== undefined) {
      setProfundo(cambios.profundo)
    }

    void ejecutar()
  }

  return (
    <div className="flex flex-col gap-4">
      <Revelar>
        <Card variant="glass" className="ring-0">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TargetIcon className="size-4 text-primary" aria-hidden="true" />
              Meta diaria
            </CardTitle>
            <CardDescription>Cuánto quieres practicar cada día</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              {OPCIONES_META_DIARIA.map((opcion) => (
                <Button
                  key={opcion}
                  type="button"
                  variant={meta === opcion ? 'default' : 'outline'}
                  size="sm"
                  className="rounded-full active:scale-[0.98]"
                  disabled={cargando}
                  aria-pressed={meta === opcion}
                  onClick={() => actualizar({ meta: opcion })}
                >
                  {opcion} minutos
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Equivale a {meta * XP_POR_MINUTO_META} XP al día.
            </p>
          </CardContent>
        </Card>
      </Revelar>
      {banderaProfunda ? (
        <Revelar retraso={0.08}>
          <Card variant="glass" className="ring-0">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SparklesIcon className="size-4 text-periwinkle" aria-hidden="true" />
                Gramática profunda
              </CardTitle>
              <CardDescription>
                Más ejemplos, comparaciones con inglés y chino y el origen de cada regla
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <span className="text-sm text-muted-foreground">
                {profundo ? 'Activada' : 'Desactivada'}
              </span>
              <Button
                type="button"
                variant={profundo ? 'default' : 'outline'}
                size="sm"
                className="rounded-full active:scale-[0.98]"
                disabled={cargando}
                aria-pressed={profundo}
                onClick={() => actualizar({ profundo: !profundo })}
              >
                {profundo ? 'Desactivar' : 'Activar'}
              </Button>
            </CardContent>
          </Card>
        </Revelar>
      ) : null}
    </div>
  )
}
