'use client'

import { Button } from '@lingua/ui/components/button'
import { toast } from '@lingua/ui/components/toast'
import { Share2Icon } from 'lucide-react'

import { useAccionAsincrona } from '@/hooks/use-accion-asincrona'

export function BotonCompartir() {
  const accion = useAccionAsincrona(async () => {
    try {
      const respuesta = await fetch('/api/og/progreso', { credentials: 'same-origin' })

      if (!respuesta.ok) {
        throw new Error('No se pudo generar la imagen')
      }

      const blob = await respuesta.blob()
      const archivo = new File([blob], 'lingua-progreso.png', { type: 'image/png' })

      if (navigator.share && navigator.canShare?.({ files: [archivo] })) {
        await navigator.share({
          files: [archivo],
          title: 'Mi progreso en Lingua',
          text: 'Estoy aprendiendo coreano con Lingua.',
        })
        return
      }

      const url = URL.createObjectURL(blob)
      const enlace = document.createElement('a')
      enlace.href = url
      enlace.download = 'lingua-progreso.png'
      enlace.click()
      URL.revokeObjectURL(url)
      toast.add({
        title: 'Imagen descargada',
        description: 'Compártela donde quieras.',
        type: 'success',
      })
    } catch (excepcion) {
      if (excepcion instanceof DOMException && excepcion.name === 'AbortError') {
        return
      }

      toast.add({
        title: 'No se pudo compartir tu progreso',
        description:
          excepcion instanceof Error ? excepcion.message : 'Intenta de nuevo en un momento.',
        type: 'error',
      })
    }
  })

  return (
    <Button
      variant="outline"
      className="min-h-11 rounded-full transition-all duration-200 hover:shadow-flotante active:scale-[0.98]"
      disabled={accion.cargando}
      onClick={() => void accion.ejecutar()}
    >
      <Share2Icon />
      {accion.cargando ? 'Generando...' : 'Compartir mi progreso'}
    </Button>
  )
}
