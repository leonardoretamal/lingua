'use client'

import { Button } from '@lingua/ui/components/button'
import { toast } from '@lingua/ui/components/toast'
import { cn } from 'cn'
import { Volume2Icon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface PropsBotonAudio {
  texto: string
  urlAudio?: string
  etiqueta?: string
  className?: string
}

export function BotonAudio({
  texto,
  urlAudio,
  etiqueta = 'Reproducir audio',
  className,
}: PropsBotonAudio) {
  const [reproduciendo, setReproduciendo] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    return () => {
      audioRef.current?.pause()
      window.speechSynthesis?.cancel()
    }
  }, [])

  async function reproducir() {
    try {
      audioRef.current?.pause()
      window.speechSynthesis?.cancel()

      if (urlAudio) {
        const audio = new Audio(urlAudio)
        audioRef.current = audio
        audio.onended = () => setReproduciendo(false)
        setReproduciendo(true)
        await audio.play()
        return
      }

      if (!('speechSynthesis' in window)) {
        toast.add({
          title: 'Audio no disponible',
          description: 'Tu navegador no permite reproducir audio.',
          type: 'error',
        })
        return
      }

      const locucion = new SpeechSynthesisUtterance(texto)
      locucion.lang = 'ko-KR'
      locucion.onend = () => setReproduciendo(false)
      locucion.onerror = () => {
        setReproduciendo(false)
        toast.add({
          title: 'No se pudo reproducir el audio',
          description: 'Intenta de nuevo.',
          type: 'error',
        })
      }
      setReproduciendo(true)
      window.speechSynthesis.speak(locucion)
    } catch {
      setReproduciendo(false)
      toast.add({
        title: 'No se pudo reproducir el audio',
        description: 'Intenta de nuevo.',
        type: 'error',
      })
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={etiqueta}
      onClick={() => void reproducir()}
      className={cn(className)}
    >
      <Volume2Icon className={cn(reproduciendo && 'animate-pulse text-primary')} />
    </Button>
  )
}
