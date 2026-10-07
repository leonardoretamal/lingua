'use client'

import { Button } from '@lingua/ui/components/button'
import { EtiquetaMotorVoz } from '@lingua/ui/components/etiqueta-motor-voz'
import { toast } from '@lingua/ui/components/toast'
import { cn } from 'cn'
import { Volume2Icon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface PropsBotonAudio {
  texto: string
  etiqueta?: string
  className?: string
  mostrarMotor?: boolean
  autoReproducir?: boolean
}

export function BotonAudio({
  texto,
  etiqueta = 'Reproducir audio',
  className,
  mostrarMotor = false,
  autoReproducir = false,
}: PropsBotonAudio) {
  const [reproduciendo, setReproduciendo] = useState(false)
  const reproducirRef = useRef<(automatico?: boolean) => void>(() => undefined)

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [])

  function reproducir(automatico = false) {
    if (!('speechSynthesis' in window)) {
      if (!automatico) {
        toast.add({
          title: 'Audio no disponible',
          description: 'Tu navegador no permite reproducir audio.',
          type: 'error',
        })
      }
      return
    }

    window.speechSynthesis.cancel()
    const locucion = new SpeechSynthesisUtterance(texto)
    locucion.lang = 'ko-KR'
    locucion.onend = () => setReproduciendo(false)
    locucion.onerror = () => {
      setReproduciendo(false)

      if (!automatico) {
        toast.add({
          title: 'No se pudo reproducir el audio',
          description: 'Intenta de nuevo.',
          type: 'error',
        })
      }
    }

    setReproduciendo(true)
    window.speechSynthesis.speak(locucion)
  }

  reproducirRef.current = reproducir

  useEffect(() => {
    if (!autoReproducir) {
      return
    }

    const identificador = window.setTimeout(() => {
      reproducirRef.current(true)
    }, 400)

    return () => window.clearTimeout(identificador)
  }, [autoReproducir])

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={etiqueta}
        onClick={() => reproducir()}
        className="rounded-full shadow-flotante hover:shadow-glow"
      >
        <Volume2Icon className={cn(reproduciendo && 'animate-pulse text-primary')} />
      </Button>
      {mostrarMotor ? <EtiquetaMotorVoz /> : null}
    </div>
  )
}
