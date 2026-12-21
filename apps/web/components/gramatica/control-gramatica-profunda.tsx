'use client'

import { Button } from '@lingua/ui/components/button'
import { toast } from '@lingua/ui/components/toast'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'
import { esquemaRespuestaPreferenciasAmpliada } from '@/lib/preferencias-esquemas'
import { peticionJson } from '@/lib/peticion-json'

interface PropsControlGramaticaProfunda {
  modoProfundo: boolean
}

export function ControlGramaticaProfunda({ modoProfundo }: PropsControlGramaticaProfunda) {
  const router = useRouter()
  const [activo, setActivo] = useState(modoProfundo)
  const activoRef = useRef(modoProfundo)
  activoRef.current = activo

  useEffect(() => {
    setActivo(modoProfundo)
  }, [modoProfundo])

  const { ejecutar, cargando, error } = useAccionAsincrona(async () => {
    const nuevoEstado = !activoRef.current

    try {
      const datos = await peticionJson('/api/preferencias', {
        modoGramaticaProfunda: nuevoEstado,
      })
      const resultado = esquemaRespuestaPreferenciasAmpliada.safeParse(datos)

      if (!resultado.success) {
        throw new Error('Las preferencias no tuvieron el formato esperado')
      }

      setActivo(resultado.data.modoGramaticaProfunda)
      router.refresh()
      toast.add({
        title: resultado.data.modoGramaticaProfunda
          ? 'Gramática profunda activada'
          : 'Gramática profunda desactivada',
        type: 'success',
      })
    } catch (excepcion) {
      toast.add({
        title: 'No se pudo cambiar la gramática profunda',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
      throw excepcion
    }
  })

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-medium">Gramática profunda</span>
          <span className="text-xs text-muted-foreground">
            {activo
              ? 'Activada: ejemplos avanzados, comparaciones y práctica profunda.'
              : 'Desactivada: solo el contenido base de cada regla.'}
          </span>
        </div>
        <Button
          type="button"
          variant={activo ? 'default' : 'outline'}
          size="sm"
          className="min-h-11 rounded-full active:scale-[0.98]"
          disabled={cargando}
          aria-pressed={activo}
          onClick={() => void ejecutar()}
        >
          {cargando ? 'Guardando...' : activo ? 'Desactivar' : 'Activar'}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          No se pudo guardar el cambio. Intenta de nuevo.
        </p>
      ) : null}
    </div>
  )
}
