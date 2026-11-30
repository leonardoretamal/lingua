'use client'

import { BotonAudio } from '@lingua/ui/components/boton-audio'

interface PropsBotonAudioNumero {
  texto: string
  etiqueta: string
}

export function BotonAudioNumero({ texto, etiqueta }: PropsBotonAudioNumero) {
  return (
    <BotonAudio
      texto={texto}
      etiqueta={etiqueta}
      className="[&>button]:min-h-11 [&>button]:min-w-11"
    />
  )
}
