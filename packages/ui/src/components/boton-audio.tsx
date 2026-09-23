'use client'

import type { MotorVoz } from '@lingua/types'
import { Button } from '@lingua/ui/components/button'
import { EtiquetaMotorVoz } from '@lingua/ui/components/etiqueta-motor-voz'
import { toast } from '@lingua/ui/components/toast'
import { cn } from 'cn'
import { Volume2Icon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface ResultadoAudio {
  url: string
  motor: MotorVoz
}

interface PropsBotonAudio {
  texto: string
  urlAudio?: string
  obtenerAudio?: (texto: string) => Promise<ResultadoAudio | null>
  etiqueta?: string
  className?: string
  mostrarMotor?: boolean
  autoReproducir?: boolean
}

export function BotonAudio({
  texto,
  urlAudio,
  obtenerAudio,
  etiqueta = 'Reproducir audio',
  className,
  mostrarMotor = false,
  autoReproducir = false,
}: PropsBotonAudio) {
  const [reproduciendo, setReproduciendo] = useState(false)
  const [motor, setMotor] = useState<MotorVoz | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const urlObjetoRef = useRef<string | null>(null)
  const solicitudRef = useRef(0)
  const reproducirRef = useRef<(automatico?: boolean) => Promise<void>>(async () => undefined)

  function liberarUrlObjeto() {
    if (urlObjetoRef.current) {
      URL.revokeObjectURL(urlObjetoRef.current)
      urlObjetoRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      audioRef.current?.pause()
      window.speechSynthesis?.cancel()
      liberarUrlObjeto()
    }
  }, [])

  async function reproducir(automatico = false) {
    const solicitud = solicitudRef.current + 1
    solicitudRef.current = solicitud

    function vigente() {
      return solicitud === solicitudRef.current
    }

    try {
      audioRef.current?.pause()
      window.speechSynthesis?.cancel()
      liberarUrlObjeto()

      if (urlAudio) {
        const audio = new Audio(urlAudio)
        audioRef.current = audio
        audio.onended = () => setReproduciendo(false)
        setReproduciendo(true)
        await audio.play()
        return
      }

      if (obtenerAudio) {
        const resultado = await obtenerAudio(texto)

        if (!vigente()) {
          if (resultado) {
            URL.revokeObjectURL(resultado.url)
          }
          return
        }

        if (resultado) {
          urlObjetoRef.current = resultado.url
          setMotor(resultado.motor)
          const audio = new Audio(resultado.url)
          audioRef.current = audio
          audio.onended = () => {
            setReproduciendo(false)
            liberarUrlObjeto()
          }
          setReproduciendo(true)
          window.speechSynthesis?.cancel()
          await audio.play()
          return
        }
      }

      if (!vigente()) {
        return
      }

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

      setMotor('navegador')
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
      audioRef.current?.pause()
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(locucion)
    } catch {
      setReproduciendo(false)

      if (!automatico) {
        toast.add({
          title: 'No se pudo reproducir el audio',
          description: 'Intenta de nuevo.',
          type: 'error',
        })
      }
    }
  }

  reproducirRef.current = reproducir

  useEffect(() => {
    if (!autoReproducir) {
      return
    }

    const identificador = window.setTimeout(() => {
      void reproducirRef.current(true)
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
        onClick={() => void reproducir()}
      >
        <Volume2Icon className={cn(reproduciendo && 'animate-pulse text-primary')} />
      </Button>
      {mostrarMotor && motor ? <EtiquetaMotorVoz motor={motor} /> : null}
    </div>
  )
}
